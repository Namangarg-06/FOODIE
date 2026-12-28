import 'package:flutter/material.dart';
import '../core/api_client.dart';

class LoginScreen extends StatefulWidget {
  final VoidCallback onAuthenticated;
  const LoginScreen({super.key, required this.onAuthenticated});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _phoneCtrl = TextEditingController(text: '+919999000004');
  final _otpCtrl = TextEditingController();
  final _nameCtrl = TextEditingController();
  bool _otpSent = false;
  bool _busy = false;
  String? _statusMsg;

  Future<void> _sendOtp() async {
    setState(() { _busy = true; _statusMsg = null; });
    try {
      final res = await ApiClient.instance.dio.post('/auth/otp/send', data: {'phone': _phoneCtrl.text.trim()});
      final sandboxOtp = res.data['sandboxOtp'];
      setState(() {
        _otpSent = true;
        _statusMsg = sandboxOtp != null ? 'Sandbox OTP: $sandboxOtp' : 'OTP sent to your mobile number.';
      });
    } catch (e) {
      setState(() => _statusMsg = 'Could not send OTP: $e');
    } finally {
      setState(() => _busy = false);
    }
  }

  Future<void> _verifyOtp() async {
    setState(() { _busy = true; _statusMsg = null; });
    try {
      final res = await ApiClient.instance.dio.post('/auth/otp/verify', data: {
        'phone': _phoneCtrl.text.trim(),
        'code': _otpCtrl.text.trim(),
        if (_nameCtrl.text.trim().isNotEmpty) 'name': _nameCtrl.text.trim(),
      });
      final data = res.data['data'];
      await ApiClient.instance.saveTokens(data['accessToken'], data['refreshToken']);
      widget.onAuthenticated();
    } catch (e) {
      setState(() => _statusMsg = 'Invalid OTP. Please retry.');
    } finally {
      setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 64,
                height: 64,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: const Color(0xFFFC8019), borderRadius: BorderRadius.circular(18)),
                child: const Text('DF', style: TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w900)),
              ),
              const SizedBox(height: 16),
              const Text('DINE FAST', style: TextStyle(fontSize: 30, fontWeight: FontWeight.w900, color: Color(0xFF0F172A))),
              const Text('Food at Your Doorstep. • Indore', style: TextStyle(fontSize: 13, color: Colors.black54)),
              const SizedBox(height: 28),
              TextField(
                controller: _phoneCtrl,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(labelText: 'Mobile Number', border: OutlineInputBorder()),
              ),
              if (_otpSent) ...[
                const SizedBox(height: 12),
                TextField(
                  controller: _nameCtrl,
                  decoration: const InputDecoration(labelText: 'Your Name (if new user)', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _otpCtrl,
                  keyboardType: TextInputType.number,
                  maxLength: 4,
                  decoration: const InputDecoration(labelText: '4-Digit OTP', border: OutlineInputBorder()),
                ),
              ],
              if (_statusMsg != null) ...[
                const SizedBox(height: 8),
                Text(_statusMsg!, style: const TextStyle(color: Color(0xFFEA580C), fontWeight: FontWeight.w600)),
              ],
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: _busy ? null : (_otpSent ? _verifyOtp : _sendOtp),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFFFC8019),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 15),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                child: Text(_busy ? 'Please wait...' : (_otpSent ? 'Verify & Continue' : 'Get OTP'), style: const TextStyle(fontWeight: FontWeight.bold)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
