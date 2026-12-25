import 'package:biteroute_customer_app/core/network/api_client.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('ApiException parses backend error envelope cleanly', () {
    final req = RequestOptions(path: '/auth/login');
    final err = DioException(
      requestOptions: req,
      response: Response(
        requestOptions: req,
        statusCode: 401,
        data: {
          'success': false,
          'error': {
            'code': 'UNAUTHORIZED',
            'message': 'Invalid credentials.',
          },
        },
      ),
      type: DioExceptionType.badResponse,
    );

    final parsed = ApiException.fromDioError(err);
    expect(parsed.statusCode, 401);
    expect(parsed.code, 'UNAUTHORIZED');
    expect(parsed.message, 'Invalid credentials.');
  });

  test('ApiException returns friendly message on connection error', () {
    final err = DioException(
      requestOptions: RequestOptions(path: '/restaurants'),
      type: DioExceptionType.connectionError,
    );

    final parsed = ApiException.fromDioError(err);
    expect(parsed.code, 'NETWORK_ERROR');
    expect(parsed.message, contains('backend API is running'));
  });
}
