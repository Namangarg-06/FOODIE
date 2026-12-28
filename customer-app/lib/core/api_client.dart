import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class ApiClient {
  ApiClient._();
  static final ApiClient instance = ApiClient._();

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
          final token = await _storage.read(key: 'df_cust_access');
          if (token != null) options.headers['Authorization'] = 'Bearer $token';
          handler.next(options);
        },
        onError: (err, handler) async {
          if (err.response?.statusCode == 401) {
            final refresh = await _storage.read(key: 'df_cust_refresh');
            if (refresh != null) {
              try {
                final r = await Dio().post('$baseUrl/auth/refresh', data: {'refreshToken': refresh});
                final data = r.data['data'];
                await saveTokens(data['accessToken'], data['refreshToken']);
                err.requestOptions.headers['Authorization'] = 'Bearer ${data['accessToken']}';
                return handler.resolve(await dio.fetch(err.requestOptions));
              } catch (_) {
                await clearTokens();
              }
            }
          }
          handler.next(err);
        },
      ),
    );

  Future<void> saveTokens(String access, String refresh) async {
    await _storage.write(key: 'df_cust_access', value: access);
    await _storage.write(key: 'df_cust_refresh', value: refresh);
  }

  Future<String?> getAccessToken() => _storage.read(key: 'df_cust_access');

  Future<void> clearTokens() async {
    await _storage.delete(key: 'df_cust_access');
    await _storage.delete(key: 'df_cust_refresh');
  }
}
