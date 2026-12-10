import 'dart:async';
import 'dart:typed_data';

import 'printer_config.dart';
import 'printer_connection.dart';
import 'printer_errors.dart';
import 'printer_types.dart';

class PrintJob {
  PrintJob({
    required this.jobKey,
    required this.printer,
    required this.payload,
    this.isReprint = false,
  });

  final String jobKey;
  final PrinterConfig printer;
  final Uint8List payload;
  final bool isReprint;

  PrintJobStatus status = PrintJobStatus.queued;
  String? errorCode;
  String? errorMessage;
}

class PrintQueue {
  PrintQueue({required this.connectionFactory});

  final PrinterConnectionFactory connectionFactory;
  final Map<String, Future<void>> _printerChains = {};
  final Set<String> _completedOrActiveKeys = {};
  final Set<String> _cancelledKeys = {};

  bool hasActiveOrCompleted(String jobKey) =>
      _completedOrActiveKeys.contains(jobKey);

  void cancel(String jobKey) {
    _cancelledKeys.add(jobKey);
  }

  Future<PrintJob> enqueue(PrintJob job) {
    if (!job.isReprint && _completedOrActiveKeys.contains(job.jobKey)) {
      throw const PrinterException(
        'PRINT_JOB_DUPLICATE',
        'Duplicate print job blocked. Use an explicit reprint if needed.',
      );
    }
    _completedOrActiveKeys.add(job.jobKey);
    final previous = _printerChains[job.printer.id] ?? Future<void>.value();
    final completer = Completer<PrintJob>();
    final next = previous.whenComplete(() async {
      try {
        await _execute(job);
        completer.complete(job);
      } catch (error, stackTrace) {
        completer.completeError(error, stackTrace);
      }
    });
    _printerChains[job.printer.id] = next.catchError((_) {});
    return completer.future;
  }

  Future<void> _execute(PrintJob job) async {
    if (_cancelledKeys.remove(job.jobKey)) {
      job.status = PrintJobStatus.failed;
      job.errorCode = 'PRINT_JOB_CANCELLED';
      job.errorMessage = 'Print job was cancelled before sending.';
      throw PrinterException(job.errorCode!, job.errorMessage!);
    }
    final connection = connectionFactory(job.printer);
    try {
      job.status = PrintJobStatus.connecting;
      await connection.connect();
      job.status = PrintJobStatus.sending;
      await connection.write(job.payload);
      job.status = PrintJobStatus.sentToPrinter;
    } on PrinterException catch (error) {
      job.status = error.code == 'PRINT_DELIVERY_UNCERTAIN'
          ? PrintJobStatus.requiresReview
          : PrintJobStatus.failed;
      job.errorCode = error.code;
      job.errorMessage = error.message;
      rethrow;
    } catch (error) {
      job.status = PrintJobStatus.failed;
      job.errorCode = 'PRINT_JOB_FAILED';
      job.errorMessage = error.toString();
      throw PrinterException(job.errorCode!, job.errorMessage!);
    } finally {
      await connection.close();
    }
  }
}
