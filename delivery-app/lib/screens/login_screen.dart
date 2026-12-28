import 'package:flutter/material.dart';
import '../core/api_client.dart';

class RiderLoginScreen extends StatefulWidget {
  final VoidCallback onSuccess;
  const RiderLoginScreen({super.key, required this.onSuccess});

  @override
  State<RiderLoginScreen> createState() => _RiderLoginScreenState();
}

class _RiderLoginScreenState extends State<RiderLoginScreen> {
  final _emailCtrl = TextEditingController(text: 'rider@dinefast.in');
  final _passCtrl = TextEditingController(text: 'Rider@123');
  bool _busy = false;
  String? _err;

  Future<void> _login() async {
    setState(() { _busy = true; _err = null; });
    try {
      final res = await RiderApiClient.instance.dio.post('/auth/login', data: {
        'email': _emailCtrl.text.trim(),
        'password': _passCtrl.text,
      });
      final data = res.data['data'];
      await RiderApiClient.instance.saveTokens(data['accessToken'], data['refreshToken']);
      widget.onSuccess();
    } catch (e) {
      setState(() => _err = 'Login failed. Use rider@dinefast.in / Rider@123');
    } finally {
      setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('DINE FAST RIDER', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Color(0xFFFC8019))),
            const Text('Indore Delivery Partner Fleet', style: TextStyle(color: Colors.black54)),
            const SizedBox(height: 24),
            TextField(controller: _emailCtrl, decoration: const InputDecoration(labelText: 'Email', border: OutlineInputBorder())),
            const SizedBox(height: 12),
            TextField(controller: _passCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder())),
            if (_err != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_err!, style: const TextStyle(color: Colors.red))),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _busy ? null : _login,
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFC8019), foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 14)),
              child: Text(_busy ? 'Signing in...' : 'Sign In'),
            ),
          ],
        ),
      ),
    );
  }
}
