import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/rider_providers.dart';

class RiderProfileScreen extends ConsumerWidget {
  const RiderProfileScreen({super.key});

  Future<void> _changePassword(BuildContext context, WidgetRef ref) async {
    final currentCtrl = TextEditingController();
    final newCtrl = TextEditingController();
    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Change Password'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: currentCtrl,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Current Password'),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: newCtrl,
              obscureText: true,
              decoration:
                  const InputDecoration(labelText: 'New Password (min 8 chars)'),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              if (newCtrl.text.length < 8) {
                ScaffoldMessenger.of(ctx).showSnackBar(
                  const SnackBar(
                      content: Text('Password must be at least 8 characters.')),
                );
                return;
              }
              try {
                await ref.read(riderApiProvider).post(
                  '/users/change-password',
                  data: {
                    'currentPassword': currentCtrl.text,
                    'newPassword': newCtrl.text,
                  },
                );
                if (ctx.mounted) {
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Password updated securely.')),
                  );
                }
              } on RiderApiException catch (e) {
                if (ctx.mounted) {
                  ScaffoldMessenger.of(ctx)
                      .showSnackBar(SnackBar(content: Text(e.message)));
                }
              }
            },
            child: const Text('Update'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profileAsync = ref.watch(riderProfileProvider);
    final isDark = ref.watch(riderThemeModeProvider) == ThemeMode.dark;

    return Scaffold(
      appBar: AppBar(title: const Text('Rider Profile & Settings')),
      body: profileAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text(e.toString())),
        data: (p) {
          final user = p['user'] as Map<String, dynamic>? ?? {};
          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Card(
                child: ListTile(
                  title: Text((user['fullName'] ?? 'Rider').toString(),
                      style: const TextStyle(fontWeight: FontWeight.w800)),
                  subtitle: Text(
                    '${p['vehicleType']} • ${p['vehicleNumber'] ?? 'No plate'}\nApproval: ${p['approvalStatus']}',
                  ),
                  isThreeLine: true,
                ),
              ),
              const SizedBox(height: 12),
              Card(
                child: Column(
                  children: [
                    ListTile(
                      leading: const Icon(Icons.account_balance_outlined),
                      title: const Text('Bank Account'),
                      subtitle: Text(
                        (p['bankAccountNumber'] ?? 'Not added yet').toString(),
                      ),
                    ),
                    const Divider(height: 1),
                    SwitchListTile(
                      secondary: const Icon(Icons.location_on_outlined),
                      title: const Text('Location Sharing Consent'),
                      value: (p['locationConsentGranted'] ?? false) as bool,
                      onChanged: (v) async {
                        try {
                          await ref.read(riderApiProvider).patch(
                            '/delivery/location-consent',
                            data: {'locationConsentGranted': v},
                          );
                          ref.invalidate(riderProfileProvider);
                          ref.invalidate(riderDashboardProvider);
                        } on RiderApiException catch (e) {
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(content: Text(e.message)),
                            );
                          }
                        }
                      },
                    ),
                    const Divider(height: 1),
                    ListTile(
                      leading: const Icon(Icons.notifications_outlined),
                      title: const Text('Notifications'),
                      trailing: const Icon(Icons.chevron_right_rounded),
                      onTap: () => context.push('/notifications'),
                    ),
                    const Divider(height: 1),
                    ListTile(
                      leading: const Icon(Icons.support_agent_outlined),
                      title: const Text('Help & Support'),
                      trailing: const Icon(Icons.chevron_right_rounded),
                      onTap: () => context.push('/support'),
                    ),
                    const Divider(height: 1),
                    ListTile(
                      leading: const Icon(Icons.lock_outline_rounded),
                      title: const Text('Change Password'),
                      trailing: const Icon(Icons.chevron_right_rounded),
                      onTap: () => _changePassword(context, ref),
                    ),
                    const Divider(height: 1),
                    SwitchListTile(
                      secondary: const Icon(Icons.dark_mode_outlined),
                      title: const Text('Dark Mode'),
                      value: isDark,
                      onChanged: (v) => ref
                          .read(riderThemeModeProvider.notifier)
                          .state = v ? ThemeMode.dark : ThemeMode.light,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: RiderColors.danger,
                  side: const BorderSide(color: RiderColors.danger),
                  minimumSize: const Size.fromHeight(50),
                ),
                onPressed: () async {
                  final rt = await ref.read(riderTokensProvider).getRefresh();
                  try {
                    await ref.read(riderApiProvider).post('/auth/logout', data: {
                      if (rt != null) 'refreshToken': rt,
                    });
                  } catch (_) {}
                  await ref.read(riderTokensProvider).clear();
                  if (context.mounted) context.go('/');
                },
                icon: const Icon(Icons.logout_rounded),
                label: const Text('Logout'),
              ),
            ],
          );
        },
      ),
    );
  }
}
