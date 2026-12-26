import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/biteroute_widgets.dart';
import '../../providers/app_providers.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authProvider);
    final isDark = ref.watch(themeModeProvider) == ThemeMode.dark;

    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Profile')),
        body: EmptyStateView(
          icon: Icons.person_outline_rounded,
          title: 'Sign in to BiteRoute',
          subtitle: 'Manage addresses, orders, coupons, and notifications.',
          actionLabel: 'Sign In',
          onAction: () => context.push('/login'),
        ),
      );
    }

    final user = auth.user!;

    return Scaffold(
      appBar: AppBar(title: const Text('My Profile')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              contentPadding: const EdgeInsets.all(16),
              leading: CircleAvatar(
                radius: 26,
                backgroundColor: BiteRouteColors.primary,
                child: Text(
                  user.fullName.isNotEmpty ? user.fullName[0].toUpperCase() : 'B',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              title: Text(
                user.fullName,
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
              ),
              subtitle: Text(user.email ?? user.phone ?? ''),
              trailing: IconButton(
                onPressed: () => _showEditProfileDialog(context, ref),
                icon: const Icon(Icons.edit_outlined),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.location_on_outlined),
                  title: const Text('Saved Addresses'),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => context.push('/addresses'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.receipt_long_outlined),
                  title: const Text('My Orders'),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => context.push('/orders'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.bento_outlined),
                  title: const Text('My Subscriptions'),
                  subtitle: const Text('Coming in the Subscriptions milestone'),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => context.push('/tiffins'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.favorite_outline_rounded),
                  title: const Text('Favourite Restaurants'),
                  trailing: Text('${ref.watch(favouritesProvider).length}'),
                  onTap: () => context.go('/home'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.local_offer_outlined),
                  title: const Text('Coupons & Offers'),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => context.push('/coupons'),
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
                  leading: const Icon(Icons.help_outline_rounded),
                  title: const Text('Help & Support'),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => context.push('/support'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: SwitchListTile(
              secondary: const Icon(Icons.dark_mode_outlined),
              title: const Text('Dark Mode'),
              value: isDark,
              onChanged: (v) => ref.read(themeModeProvider.notifier).state =
                  v ? ThemeMode.dark : ThemeMode.light,
            ),
          ),
          const SizedBox(height: 16),
          OutlinedButton.icon(
            onPressed: () async {
              await ref.read(authProvider.notifier).logout();
              if (context.mounted) context.go('/login');
            },
            style: OutlinedButton.styleFrom(
              foregroundColor: BiteRouteColors.danger,
              side: const BorderSide(color: BiteRouteColors.danger),
            ),
            icon: const Icon(Icons.logout_rounded),
            label: const Text('Logout'),
          ),
        ],
      ),
    );
  }

  Future<void> _showEditProfileDialog(BuildContext context, WidgetRef ref) async {
    final nameCtrl =
        TextEditingController(text: ref.read(authProvider).user?.fullName ?? '');
    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Edit Profile'),
        content: TextField(
          controller: nameCtrl,
          decoration: const InputDecoration(labelText: 'Full Name'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () async {
              try {
                final updated = await ref
                    .read(profileRepoProvider)
                    .updateProfile(fullName: nameCtrl.text.trim());
                ref.read(authProvider.notifier).updateUser(updated);
                if (ctx.mounted) Navigator.of(ctx).pop();
              } on ApiException catch (e) {
                if (ctx.mounted) {
                  ScaffoldMessenger.of(ctx)
                      .showSnackBar(SnackBar(content: Text(e.message)));
                }
              }
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }
}

class AddressesScreen extends ConsumerWidget {
  const AddressesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (!ref.watch(authProvider).isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Saved Addresses')),
        body: EmptyStateView(
          icon: Icons.location_off_outlined,
          title: 'Sign in required',
          subtitle: 'Sign in to save and manage delivery addresses.',
          actionLabel: 'Sign In',
          onAction: () => context.push('/login'),
        ),
      );
    }

    final addressesAsync = ref.watch(addressesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Saved Addresses')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showAddAddressSheet(context, ref),
        backgroundColor: BiteRouteColors.primary,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_location_alt_rounded),
        label: const Text('Add Address'),
      ),
      body: addressesAsync.when(
        loading: () => const LoadingStateView(message: 'Loading addresses...'),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(addressesProvider),
        ),
        data: (addresses) {
          if (addresses.isEmpty) {
            return const EmptyStateView(
              icon: Icons.location_on_outlined,
              title: 'No saved addresses yet',
              subtitle: 'Tap "Add Address" to save your Home or Work address.',
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: addresses.length,
            separatorBuilder: (_, __) => const SizedBox(height: 10),
            itemBuilder: (context, i) {
              final a = addresses[i];
              return Card(
                child: ListTile(
                  leading: Icon(
                    a.isDefault
                        ? Icons.home_rounded
                        : Icons.location_on_outlined,
                    color: BiteRouteColors.primary,
                  ),
                  title: Text(a.label,
                      style: const TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: Text('${a.addressLine1}, ${a.city} - ${a.postalCode}'),
                  trailing: IconButton(
                    icon: const Icon(Icons.delete_outline,
                        color: BiteRouteColors.danger),
                    onPressed: () async {
                      await ref.read(profileRepoProvider).deleteAddress(a.id);
                      ref.invalidate(addressesProvider);
                    },
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }

  Future<void> _showAddAddressSheet(BuildContext context, WidgetRef ref) async {
    final labelCtrl = TextEditingController(text: 'Home');
    final line1Ctrl = TextEditingController();
    final cityCtrl = TextEditingController();
    final stateCtrl = TextEditingController();
    final pinCtrl = TextEditingController();

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(
            20, 20, 20, MediaQuery.of(ctx).viewInsets.bottom + 20),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Add Delivery Address',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 12),
              TextField(
                controller: labelCtrl,
                decoration: const InputDecoration(labelText: 'Label (Home/Work)'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: line1Ctrl,
                decoration: const InputDecoration(labelText: 'Street / Flat / Building'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: cityCtrl,
                decoration: const InputDecoration(labelText: 'City'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: stateCtrl,
                decoration: const InputDecoration(labelText: 'State'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: pinCtrl,
                decoration: const InputDecoration(labelText: 'Postal Code'),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () async {
                  try {
                    await ref.read(profileRepoProvider).addAddress(
                          label: labelCtrl.text.trim(),
                          addressLine1: line1Ctrl.text.trim(),
                          city: cityCtrl.text.trim(),
                          state: stateCtrl.text.trim(),
                          postalCode: pinCtrl.text.trim(),
                          latitude: 12.9716,
                          longitude: 77.5946,
                          isDefault: true,
                        );
                    ref.invalidate(addressesProvider);
                    if (ctx.mounted) Navigator.of(ctx).pop();
                  } on ApiException catch (e) {
                    if (ctx.mounted) {
                      ScaffoldMessenger.of(ctx)
                          .showSnackBar(SnackBar(content: Text(e.message)));
                    }
                  }
                },
                child: const Text('Save Address'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class CouponsScreen extends ConsumerWidget {
  const CouponsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final couponsAsync = ref.watch(couponsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Coupons & Offers')),
      body: couponsAsync.when(
        loading: () => const LoadingStateView(message: 'Loading offers...'),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(couponsProvider),
        ),
        data: (coupons) {
          if (coupons.isEmpty) {
            return const EmptyStateView(
              icon: Icons.local_offer_outlined,
              title: 'No active offers right now',
              subtitle: 'Check back soon for BiteRoute discounts.',
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: coupons.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (_, i) {
              final c = coupons[i];
              return Card(
                child: ListTile(
                  leading: const Icon(Icons.local_offer_rounded,
                      color: BiteRouteColors.accent),
                  title: Text(c.code,
                      style: const TextStyle(fontWeight: FontWeight.w800)),
                  subtitle: Text(
                    '${c.title} • Min order ₹${c.minOrderAmount.toStringAsFixed(0)}',
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notifsAsync = ref.watch(notificationsProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          TextButton(
            onPressed: () async {
              try {
                await ref.read(profileRepoProvider).markAllNotificationsRead();
                ref.invalidate(notificationsProvider);
              } on ApiException catch (e) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context)
                      .showSnackBar(SnackBar(content: Text(e.message)));
                }
              }
            },
            child: const Text('Mark all read'),
          ),
        ],
      ),
      body: notifsAsync.when(
        loading: () => const LoadingStateView(),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(notificationsProvider),
        ),
        data: (items) {
          if (items.isEmpty) {
            return const EmptyStateView(
              icon: Icons.notifications_none_rounded,
              title: 'All caught up',
              subtitle: 'Order updates and offers will appear here.',
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: items.length,
            separatorBuilder: (_, __) => const Divider(),
            itemBuilder: (_, i) {
              final n = items[i];
              return ListTile(
                title: Text(n.title,
                    style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text(n.body),
                onTap: () async {
                  await ref.read(profileRepoProvider).markNotificationRead(n.id);
                  ref.invalidate(notificationsProvider);
                },
              );
            },
          );
        },
      ),
    );
  }
}

class SupportScreen extends ConsumerStatefulWidget {
  const SupportScreen({super.key});

  @override
  ConsumerState<SupportScreen> createState() => _SupportScreenState();
}

class _SupportScreenState extends ConsumerState<SupportScreen> {
  List<Map<String, dynamic>> _tickets = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (!ref.read(authProvider).isAuthenticated) {
      setState(() => _loading = false);
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      _tickets = await ref.read(profileRepoProvider).listMyTickets();
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _showCreateTicketDialog() async {
    final subjectCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String category = 'ORDER_ISSUE';

    final created = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('New Support Ticket'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  value: category,
                  items: const [
                    DropdownMenuItem(value: 'ORDER_ISSUE', child: Text('Order Issue')),
                    DropdownMenuItem(value: 'PAYMENT_ISSUE', child: Text('Payment Issue')),
                    DropdownMenuItem(value: 'REFUND_ISSUE', child: Text('Refund Issue')),
                    DropdownMenuItem(value: 'SUBSCRIPTION_ISSUE', child: Text('Subscription')),
                    DropdownMenuItem(value: 'OTHER', child: Text('Other')),
                  ],
                  onChanged: (v) => setDialogState(() => category = v ?? 'ORDER_ISSUE'),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: subjectCtrl,
                  decoration: const InputDecoration(labelText: 'Subject'),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: descCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(labelText: 'Describe the issue'),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () async {
                try {
                  await ref.read(profileRepoProvider).createSupportTicket(
                        category: category,
                        subject: subjectCtrl.text.trim(),
                        description: descCtrl.text.trim(),
                      );
                  if (ctx.mounted) Navigator.of(ctx).pop(true);
                } on ApiException catch (e) {
                  if (ctx.mounted) {
                    ScaffoldMessenger.of(ctx)
                        .showSnackBar(SnackBar(content: Text(e.message)));
                  }
                }
              },
              child: const Text('Submit'),
            ),
          ],
        ),
      ),
    );
    if (created == true) _load();
  }

  @override
  Widget build(BuildContext context) {
    final isAuth = ref.watch(authProvider).isAuthenticated;
    return Scaffold(
      appBar: AppBar(title: const Text('Help & Support')),
      floatingActionButton: isAuth
          ? FloatingActionButton.extended(
              onPressed: _showCreateTicketDialog,
              backgroundColor: BiteRouteColors.primary,
              foregroundColor: Colors.white,
              icon: const Icon(Icons.add_comment_outlined),
              label: const Text('New Ticket'),
            )
          : null,
      body: !isAuth
          ? EmptyStateView(
              icon: Icons.support_agent_rounded,
              title: 'Sign in for support',
              subtitle: 'Sign in to create and track support tickets.',
              actionLabel: 'Sign In',
              onAction: () => context.push('/login'),
            )
          : _loading
              ? const LoadingStateView(message: 'Loading tickets...')
              : _error != null
                  ? ErrorStateView(message: _error!, onRetry: _load)
                  : _tickets.isEmpty
                      ? const EmptyStateView(
                          icon: Icons.support_agent_rounded,
                          title: 'No support tickets',
                          subtitle: 'Tap "New Ticket" if you need help with an order.',
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.all(16),
                          itemCount: _tickets.length,
                          separatorBuilder: (_, __) => const SizedBox(height: 10),
                          itemBuilder: (_, i) {
                            final t = _tickets[i];
                            return Card(
                              child: ListTile(
                                title: Text('${t['subject'] ?? 'Ticket'}'),
                                subtitle: Text(
                                  '#${t['ticketNumber'] ?? ''} • ${t['category'] ?? ''}',
                                ),
                                trailing: Chip(
                                  label: Text(
                                    '${t['status'] ?? 'OPEN'}'.replaceAll('_', ' '),
                                    style: const TextStyle(fontSize: 10),
                                  ),
                                ),
                              ),
                            );
                          },
                        ),
    );
  }
}
