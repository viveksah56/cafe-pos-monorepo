import 'api_exception.dart';

final class CafeNetworkException extends CafeApiException {
  const CafeNetworkException.unavailable()
    : super('Could not reach the Cafe Pos service.', code: 'NETWORK_ERROR');

  const CafeNetworkException.timeout()
    : super('The service took too long to respond.', code: 'REQUEST_TIMEOUT');
}
