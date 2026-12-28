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
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFFFC8019), primary: const Color(0xFFFC8019)),
        scaffoldBackgroundColor: Colors.white,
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
      setState(() {
        _loggedIn = t != null && t.isNotEmpty;
        _loading = false;
      });
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    return _loggedIn ? const DashboardScreen() : RiderLoginScreen(onSuccess: () => setState(() => _loggedIn = true));
  }
}
