import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../config/app_config.dart';

class PartnerTokenStorage {
  PartnerTokenStorage([FlutterSecureStorage? storage])
      : _storage = storage ?? const FlutterSecureStorage();

  static const _accessKey = 'br_partner_access';
  static const _refreshKey = 'br_partner_refresh';
  final FlutterSecureStorage _storage;

  Future<void> saveTokens(String access, String refresh) async {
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

class PartnerApiException implements Exception {
  PartnerApiException(this.message, {this.statusCode});
  final String message;
  final int? statusCode;

  factory PartnerApiException.fromDio(DioException e) {
    final data = e.response?.data;
    if (data is Map<String, dynamic> && data['error'] is Map<String, dynamic>) {
      return PartnerApiException(
        (data['error']['message'] ?? 'Request failed').toString(),
        statusCode: e.response?.statusCode,
      );
    }
    if (e.type == DioExceptionType.connectionError) {
      return PartnerApiException(
        'Cannot reach BiteRoute API. Ensure NestJS server is running.',
      );
    }
    return PartnerApiException('Unexpected network error. Please try again.');
  }

  @override
  String toString() => message;
}

class PartnerApiClient {
  PartnerApiClient(this._tokens) {
    _dio = Dio(
      BaseOptions(
        baseUrl: PartnerConfig.apiBaseUrl,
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
        onError: (err, handler) async {
          final isAuth = err.requestOptions.path.contains('/auth/');
          if (err.response?.statusCode == 401 && !isAuth && !_refreshing) {
            final ok = await _refresh();
            if (ok) {
              final token = await _tokens.getAccess();
              err.requestOptions.headers['Authorization'] = 'Bearer $token';
              return handler.resolve(await _dio.fetch(err.requestOptions));
            }
          }
          handler.next(err);
        },
      ),
    );
  }

  final PartnerTokenStorage _tokens;
  late final Dio _dio;
  bool _refreshing = false;

  Future<bool> _refresh() async {
    _refreshing = true;
    try {
      final rt = await _tokens.getRefresh();
      if (rt == null) return false;
      final res = await Dio(BaseOptions(baseUrl: PartnerConfig.apiBaseUrl)).post(
        '/auth/refresh',
        data: {'refreshToken': rt},
      );
      final data = res.data['data'] as Map<String, dynamic>;
      await _tokens.saveTokens(
        data['accessToken'] as String,
        data['refreshToken'] as String,
      );
      return true;
    } catch (_) {
      await _tokens.clear();
      return false;
    } finally {
      _refreshing = false;
    }
  }

  dynamic _unwrap(Response r) {
    final b = r.data;
    if (b is Map<String, dynamic> && b.containsKey('data')) return b['data'];
    return b;
  }

  Future<dynamic> get(String path, {Map<String, dynamic>? query}) async {
    try {
      return _unwrap(await _dio.get(path, queryParameters: query));
    } on DioException catch (e) {
      throw PartnerApiException.fromDio(e);
    }
  }

  Future<dynamic> post(String path, {dynamic data}) async {
    try {
      return _unwrap(await _dio.post(path, data: data));
    } on DioException catch (e) {
      throw PartnerApiException.fromDio(e);
    }
  }

  Future<dynamic> patch(String path, {dynamic data}) async {
    try {
      return _unwrap(await _dio.patch(path, data: data));
    } on DioException catch (e) {
      throw PartnerApiException.fromDio(e);
    }
  }

  Future<dynamic> delete(String path) async {
    try {
      return _unwrap(await _dio.delete(path));
    } on DioException catch (e) {
      throw PartnerApiException.fromDio(e);
    }
  }
}
