import '../errors/api_exception.dart';

export '../errors/api_exception.dart';

String apiError(Object? error) => error is CafeApiException
    ? error.message
    : 'Something went wrong. Try again.';
