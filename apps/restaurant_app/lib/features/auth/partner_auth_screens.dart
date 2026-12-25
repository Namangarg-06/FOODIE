import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/partner_widgets.dart';
import '../../providers/partner_providers.dart';

class PartnerWelcomeScreen extends StatelessWidget {
  const PartnerWelcomeScreen({super.key});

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
                  Icon(Icons.storefront_rounded,
                      color: PartnerColors.primary, size: 32),
                  SizedBox(width: 8),
                  Text(
                    'BiteRoute Partner',
                    style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
                  ),
                ],
              ),
              const Spacer(),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(26),
                decoration: BoxDecoration(
                  color: PartnerColors.primary,
                  borderRadius: BorderRadius.circular(24),
                ),
                child: const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(Icons.analytics_rounded,
                        color: PartnerColors.accent, size: 42),
                    SizedBox(height: 16),
                    Text(
                      'Grow your kitchen, cafe, cloud kitchen, mess or tiffin business.',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 22,
                        fontWeight: FontWeight.w800,
                        height: 1.25,
                      ),
                    ),
                    SizedBox(height: 8),
                    Text(
                      'Manage orders, menus, daily tiffin schedules, offers, and payouts in one place.',
                      style: TextStyle(color: Colors.white70),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              ElevatedButton(
                onPressed: () => context.push('/signup'),
                child: const Text('Register Your Business'),
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size.fromHeight(48),
                  side: const BorderSide(color: PartnerColors.primary),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12)),
                ),
                onPressed: () => context.push('/login'),
                child: const Text('Partner Sign In'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class PartnerLoginScreen extends ConsumerStatefulWidget {
  const PartnerLoginScreen({super.key});

  @override
  ConsumerState<PartnerLoginScreen> createState() => _PartnerLoginScreenState();
}

class _PartnerLoginScreenState extends ConsumerState<PartnerLoginScreen> {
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
      final api = ref.read(partnerApiProvider);
      final data = await api.post('/auth/login', data: {
        'identifier': _idCtrl.text.trim(),
        'password': _passCtrl.text,
      }) as Map<String, dynamic>;

      final user = data['user'] as Map<String, dynamic>;
      if (user['role'] != 'RESTAURANT_PARTNER') {
        setState(() => _error = 'This account is not a Restaurant Partner account.');
        return;
      }

      final tokens = data['tokens'] as Map<String, dynamic>;
      await ref.read(partnerTokensProvider).saveTokens(
            tokens['accessToken'] as String,
            tokens['refreshToken'] as String,
          );
      ref.read(partnerAuthProvider.notifier).state = true;
      if (mounted) context.go('/dashboard');
    } on PartnerApiException catch (e) {
      setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Partner Sign In')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              if (_error != null)
                Container(
                  width: double.infinity,
                  margin: const EdgeInsets.only(bottom: 14),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: PartnerColors.danger.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(_error!,
                      style: const TextStyle(color: PartnerColors.danger)),
                ),
              TextFormField(
                controller: _idCtrl,
                decoration: const InputDecoration(labelText: 'Email or phone'),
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
              const SizedBox(height: 22),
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

class PartnerSignupScreen extends ConsumerStatefulWidget {
  const PartnerSignupScreen({super.key});

  @override
  ConsumerState<PartnerSignupScreen> createState() =>
      _PartnerSignupScreenState();
}

class _PartnerSignupScreenState extends ConsumerState<PartnerSignupScreen> {
  final _nameCtrl = TextEditingController();
  final _businessCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _fssaiCtrl = TextEditingController();
  final _gstCtrl = TextEditingController();
  final _panCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  String _businessCategory = 'RESTAURANT';
  bool _loading = false;
  String? _error;

  static const _categories = [
    'RESTAURANT',
    'CAFE',
    'HOTEL',
    'CLOUD_KITCHEN',
    'HOME_KITCHEN',
    'MESS',
    'TIFFIN_SERVICE',
  ];

  @override
  void dispose() {
    _nameCtrl.dispose();
    _businessCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _fssaiCtrl.dispose();
    _gstCtrl.dispose();
    _panCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final data = await ref.read(partnerApiProvider).post(
        '/auth/partner/register',
        data: {
          'fullName': _nameCtrl.text.trim(),
          'businessName': _businessCtrl.text.trim(),
          if (_emailCtrl.text.trim().isNotEmpty) 'email': _emailCtrl.text.trim(),
          if (_phoneCtrl.text.trim().isNotEmpty) 'phone': _phoneCtrl.text.trim(),
          if (_fssaiCtrl.text.trim().isNotEmpty) 'fssaiNumber': _fssaiCtrl.text.trim(),
          if (_gstCtrl.text.trim().isNotEmpty) 'gstNumber': _gstCtrl.text.trim(),
          if (_panCtrl.text.trim().isNotEmpty) 'ownerPanNumber': _panCtrl.text.trim(),
          'password': _passCtrl.text,
        },
      ) as Map<String, dynamic>;

      final tokens = data['tokens'] as Map<String, dynamic>;
      await ref.read(partnerTokensProvider).saveTokens(
            tokens['accessToken'] as String,
            tokens['refreshToken'] as String,
          );
      ref.read(partnerAuthProvider.notifier).state = true;
      if (mounted) context.go('/application-status');
    } on PartnerApiException catch (e) {
      setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Partner Registration')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(_error!,
                  style: const TextStyle(color: PartnerColors.danger)),
            ),
          TextField(
            controller: _nameCtrl,
            decoration: const InputDecoration(labelText: 'Owner Full Name'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _businessCtrl,
            decoration: const InputDecoration(labelText: 'Business Name'),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            value: _businessCategory,
            decoration: const InputDecoration(labelText: 'Business Category'),
            items: _categories
                .map((c) => DropdownMenuItem(
                      value: c,
                      child: Text(c.replaceAll('_', ' ')),
                    ))
                .toList(),
            onChanged: (v) => setState(() => _businessCategory = v ?? 'RESTAURANT'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _emailCtrl,
            decoration: const InputDecoration(labelText: 'Email Address'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _phoneCtrl,
            decoration: const InputDecoration(labelText: 'Phone (+91...)'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _fssaiCtrl,
            decoration: const InputDecoration(labelText: 'FSSAI Number (optional)'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _gstCtrl,
            decoration: const InputDecoration(labelText: 'GST Number (optional)'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _panCtrl,
            decoration: const InputDecoration(labelText: 'Owner PAN (optional)'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _passCtrl,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Password (min 8 chars)'),
          ),
          const SizedBox(height: 16),
          const Text(
            'New businesses remain PENDING until verified and approved by a BiteRoute admin.',
            style: TextStyle(fontSize: 12, color: PartnerColors.muted),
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

class ApplicationStatusScreen extends ConsumerWidget {
  const ApplicationStatusScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profileAsync = ref.watch(partnerProfileProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Application Status')),
      body: profileAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => SimpleErrorView(
          message: e.toString(),
          onRetry: () => ref.invalidate(partnerProfileProvider),
        ),
        data: (profile) => Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        profile.businessName,
                        style: const TextStyle(
                            fontSize: 20, fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 10),
                      ApprovalStatusChip(status: profile.approvalStatus),
                      const SizedBox(height: 12),
                      Text(
                        profile.approvalStatus == 'APPROVED'
                            ? 'Your business is approved! You can accept live orders.'
                            : 'Your account is currently awaiting admin review. Upload your FSSAI/GST/PAN documents from Profile → Documents.',
                        style: const TextStyle(color: PartnerColors.muted),
                      ),
                      if (profile.rejectionReason != null) ...[
                        const SizedBox(height: 10),
                        Text(
                          'Reason: ${profile.rejectionReason}',
                          style: const TextStyle(color: PartnerColors.danger),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () => context.go('/dashboard'),
                child: const Text('Open Partner Dashboard'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
