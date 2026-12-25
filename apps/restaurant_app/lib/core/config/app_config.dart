class PartnerConfig {
  PartnerConfig._();

  static const String appName = 'BiteRoute Partner';

  /// Override on physical device:
  ///   flutter run --dart-define=API_BASE_URL=http://192.168.x.x:4000/v1
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:4000/v1',
  );
}
