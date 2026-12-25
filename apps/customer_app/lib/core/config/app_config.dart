/// Runtime configuration injected via `--dart-define`.
/// Never hardcode production secrets in Flutter source code.
class AppConfig {
  AppConfig._();

  static const String appName = 'BiteRoute';

  /// Default points to the Android emulator loopback -> host localhost:4000.
  /// Override when running on physical device or iOS simulator:
  ///   flutter run --dart-define=API_BASE_URL=http://192.168.1.5:4000/v1
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:4000/v1',
  );
}
