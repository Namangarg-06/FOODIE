import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../config/app_config.dart';

class RiderTokenStorage {
  RiderTokenStorage([FlutterSecureStorage? storage])
      : _storage = storage ?? const FlutterSecureStorage();

  static const _accessKey = 'br_rider_access';
  static const _refreshKey = 'br_rider_refresh';
  final FlutterSecureStorage _storage;

  Future<void> save(String access, String refresh) async {
    await _storage.write(key: _accessKey, value: access);
    await _storage.write(key: _refreshKey, value: refresh);
  }

  Future<String?> getAccess() => _storage.read(key: _accessKey);
  Future<String?> getRefresh() => _storage.read(key: _refreshKey);

  Future<void> clear() async {
    await _storage.delete(key: _accessKey);
    await _storage.delete(key: _refreshKey);
  }
}

class RiderApiException implements Exception {
  RiderApiException(this.message, {this.statusCode});
  final String message;
  final int? statusCode;

  factory RiderApiException.fromDio(DioException e) {
    final data = e.response?.data;
    if (data is Map<String, dynamic> && data['error'] is Map<String, dynamic>) {
      return RiderApiException(
        (data['error']['message'] ?? 'Request failed').toString(),
        statusCode: e.response?.statusCode,
      );
    }
    if (e.type == DioExceptionType.connectionError) {
      return RiderApiException(
        'Cannot reach BiteRoute API. Check that the backend is running.',
      );
    }
    return RiderApiException('Network error. Please try again.');
  }

  @override
  String toString() => message;
}

class RiderApiClient {
  RiderApiClient(this._tokens) {
    _dio = Dio(
      BaseOptions(
        baseUrl: RiderConfig.apiBaseUrl,
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 15),
      ),
    );
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (opts, handler) async {
          final token = await _tokens.getAccess();
          if (token != null && token.isNotEmpty) {
            opts.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(opts);
        },
      ),
    );
  }

  final RiderTokenStorage _tokens;
  late final Dio _dio;

  dynamic _unwrap(Response r) {
    final b = r.data;
    if (b is Map<String, dynamic> && b.containsKey('data')) return b['data'];
    return b;
  }

  Future<dynamic> get(String path, {Map<String, dynamic>? query}) async {
    try {
      return _unwrap(await _dio.get(path, queryParameters: query));
    } on DioException catch (e) {
      throw RiderApiException.fromDio(e);
    }
  }

  Future<dynamic> post(String path, {dynamic data}) async {
    try {
      return _unwrap(await _dio.post(path, data: data));
    } on DioException catch (e) {
      throw RiderApiException.fromDio(e);
    }
  }

  Future<dynamic> patch(String path, {dynamic data}) async {
    try {
      return _unwrap(await _dio.patch(path, data: data));
    } on DioException catch (e) {
      throw RiderApiException.fromDio(e);
    }
  }
}
