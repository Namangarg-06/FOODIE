import 'package:flutter/material.dart';
import 'core/api_client.dart';
import 'screens/login_screen.dart';
import 'screens/dashboard_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const DineFastDeliveryApp());
}

class DineFastDeliveryApp extends StatelessWidget {
  const DineFastDeliveryApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'DINE FAST Rider',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFFFACC15),
          primary: const Color(0xFFFACC15),
          secondary: const Color(0xFF18181B),
        ),
        scaffoldBackgroundColor: const Color(0xFFF4F4F5),
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFF18181B),
          foregroundColor: Color(0xFFFACC15),
          elevation: 0,
        ),
      ),
      home: const _RiderGate(),
    );
  }
}

class _RiderGate extends StatefulWidget {
  const _RiderGate();
  @override
  State<_RiderGate> createState() => _RiderGateState();
}

class _RiderGateState extends State<_RiderGate> {
  bool _loading = true;
  bool _loggedIn = false;

  @override
  void initState() {
    super.initState();
    RiderApiClient.instance.getAccessToken().then((t) {
      if (mounted) {
        setState(() {
          _loggedIn = t != null && t.isNotEmpty;
          _loading = false;
        });
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(
        backgroundColor: Color(0xFF18181B),
        body: Center(child: CircularProgressIndicator(color: Color(0xFFFACC15))),
      );
    }
    return _loggedIn
        ? DashboardScreen(
            onLogout: () => setState(() => _loggedIn = false),
          )
        : RiderLoginScreen(
            onSuccess: () => setState(() => _loggedIn = true),
          );
  }
}
