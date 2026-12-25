import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/rider_providers.dart';

class RiderProfileScreen extends ConsumerWidget {
  const RiderProfileScreen({super.key});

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
                        await ref.read(riderApiProvider).patch(
                          '/delivery/location-consent',
                          data: {'locationConsentGranted': v},
                        );
                        ref.invalidate(riderProfileProvider);
                        ref.invalidate(riderDashboardProvider);
                      },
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
