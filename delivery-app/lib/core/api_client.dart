import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class RiderApiClient {
  RiderApiClient._();
  static final RiderApiClient instance = RiderApiClient._();

  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://10.0.2.2:5000/api/v1',
  );
  static const String socketUrl = String.fromEnvironment(
    'SOCKET_URL',
    defaultValue: 'http://10.0.2.2:5000',
  );

  final _storage = const FlutterSecureStorage();
  late final Dio dio = Dio(BaseOptions(baseUrl: baseUrl, connectTimeout: const Duration(seconds: 10)))
    ..interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await _storage.read(key: 'df_rider_access');
          if (token != null) options.headers['Authorization'] = 'Bearer $token';
          handler.next(options);
        },
      ),
    );

  Future<void> saveTokens(String access, String refresh) async {
    await _storage.write(key: 'df_rider_access', value: access);
    await _storage.write(key: 'df_rider_refresh', value: refresh);
  }

  Future<String?> getAccessToken() => _storage.read(key: 'df_rider_access');

  Future<void> clearTokens() async {
    await _storage.delete(key: 'df_rider_access');
    await _storage.delete(key: 'df_rider_refresh');
  }
}
