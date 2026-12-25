import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/rider_providers.dart';

class RiderWelcomeScreen extends StatelessWidget {
  const RiderWelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Row(
                children: [
                  Icon(Icons.delivery_dining_rounded,
                      color: RiderColors.primary, size: 34),
                  SizedBox(width: 8),
                  Text('BiteRoute Rider',
                      style:
                          TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                ],
              ),
              const Spacer(),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(26),
                decoration: BoxDecoration(
                  color: RiderColors.primary,
                  borderRadius: BorderRadius.circular(24),
                ),
                child: const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(Icons.route_rounded,
                        color: RiderColors.accent, size: 42),
                    SizedBox(height: 16),
                    Text(
                      'Deliver smart.\nEarn transparently.',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 28,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    SizedBox(height: 8),
                    Text(
                      'Clear pickup & drop-off steps, OTP-verified handovers, and separate tracking for estimated vs settled payouts.',
                      style: TextStyle(color: Colors.white70),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              ElevatedButton(
                onPressed: () => context.push('/signup'),
                child: const Text('Join as Delivery Partner'),
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size.fromHeight(50),
                  side: const BorderSide(color: RiderColors.primary),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14)),
                ),
                onPressed: () => context.push('/login'),
                child: const Text('Rider Sign In'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class RiderLoginScreen extends ConsumerStatefulWidget {
  const RiderLoginScreen({super.key});

  @override
  ConsumerState<RiderLoginScreen> createState() => _RiderLoginScreenState();
}

class _RiderLoginScreenState extends ConsumerState<RiderLoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _idCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _idCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final data = await ref.read(riderApiProvider).post('/auth/login', data: {
        'identifier': _idCtrl.text.trim(),
        'password': _passCtrl.text,
      }) as Map<String, dynamic>;

      final user = data['user'] as Map<String, dynamic>;
      if (user['role'] != 'DELIVERY_PARTNER') {
        setState(() => _error = 'This account is not a Delivery Partner account.');
        return;
      }

      final tokens = data['tokens'] as Map<String, dynamic>;
      await ref.read(riderTokensProvider).save(
            tokens['accessToken'] as String,
            tokens['refreshToken'] as String,
          );
      if (mounted) context.go('/dashboard');
    } on RiderApiException catch (e) {
      setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Rider Sign In')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              if (_error != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Text(_error!,
                      style: const TextStyle(color: RiderColors.danger)),
                ),
              TextFormField(
                controller: _idCtrl,
                decoration: const InputDecoration(labelText: 'Phone or email'),
                validator: (v) =>
                    (v == null || v.trim().isEmpty) ? 'Required' : null,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _passCtrl,
                obscureText: true,
                decoration: const InputDecoration(labelText: 'Password'),
                validator: (v) => (v == null || v.isEmpty) ? 'Required' : null,
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: _loading ? null : _submit,
                child: Text(_loading ? 'Signing in...' : 'Sign In'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class RiderSignupScreen extends ConsumerStatefulWidget {
  const RiderSignupScreen({super.key});

  @override
  ConsumerState<RiderSignupScreen> createState() => _RiderSignupScreenState();
}

class _RiderSignupScreenState extends ConsumerState<RiderSignupScreen> {
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _vehNumCtrl = TextEditingController();
  final _licCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  String _vehicleType = 'SCOOTER';
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _emailCtrl.dispose();
    _vehNumCtrl.dispose();
    _licCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final data = await ref.read(riderApiProvider).post(
        '/auth/delivery/register',
        data: {
          'fullName': _nameCtrl.text.trim(),
          if (_phoneCtrl.text.trim().isNotEmpty) 'phone': _phoneCtrl.text.trim(),
          if (_emailCtrl.text.trim().isNotEmpty) 'email': _emailCtrl.text.trim(),
          'vehicleType': _vehicleType,
          if (_vehNumCtrl.text.trim().isNotEmpty)
            'vehicleNumber': _vehNumCtrl.text.trim(),
          if (_licCtrl.text.trim().isNotEmpty)
            'licenseNumber': _licCtrl.text.trim(),
          'password': _passCtrl.text,
        },
      ) as Map<String, dynamic>;

      final tokens = data['tokens'] as Map<String, dynamic>;
      await ref.read(riderTokensProvider).save(
            tokens['accessToken'] as String,
            tokens['refreshToken'] as String,
          );
      if (mounted) context.go('/dashboard');
    } on RiderApiException catch (e) {
      setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Delivery Partner Registration')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(_error!,
                  style: const TextStyle(color: RiderColors.danger)),
            ),
          TextField(
            controller: _nameCtrl,
            decoration: const InputDecoration(labelText: 'Full Name'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _phoneCtrl,
            decoration: const InputDecoration(labelText: 'Mobile Number (+91...)'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _emailCtrl,
            decoration: const InputDecoration(labelText: 'Email Address'),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            value: _vehicleType,
            decoration: const InputDecoration(labelText: 'Vehicle Type'),
            items: const ['BICYCLE', 'SCOOTER', 'MOTORCYCLE', 'EV']
                .map((v) => DropdownMenuItem(value: v, child: Text(v)))
                .toList(),
            onChanged: (v) => setState(() => _vehicleType = v ?? 'SCOOTER'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _vehNumCtrl,
            decoration: const InputDecoration(labelText: 'Vehicle Number'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _licCtrl,
            decoration: const InputDecoration(labelText: 'Driving Licence Number'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _passCtrl,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Password (min 8 chars)'),
          ),
          const SizedBox(height: 12),
          const Text(
            'Your account starts as PENDING. Admin approval is required before going online or accepting live deliveries.',
            style: TextStyle(fontSize: 12, color: Colors.grey),
          ),
          const SizedBox(height: 16),
          ElevatedButton(
            onPressed: _loading ? null : _submit,
            child: Text(_loading ? 'Submitting...' : 'Submit Application'),
          ),
        ],
      ),
    );
  }
}
