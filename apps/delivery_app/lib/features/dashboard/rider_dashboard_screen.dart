import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/rider_providers.dart';

class RiderDashboardScreen extends ConsumerWidget {
  const RiderDashboardScreen({super.key});

  Future<void> _toggleOnline(
    BuildContext context,
    WidgetRef ref,
    bool nextOnline,
    RiderDashboardModel dash,
  ) async {
    try {
      if (nextOnline && !dash.locationConsentGranted) {
        final agreed = await showDialog<bool>(
          context: context,
          builder: (ctx) => AlertDialog(
            title: const Text('Location Sharing Consent'),
            content: const Text(
              'BiteRoute collects your GPS location ONLY while you are online or on an active delivery so customers can track their order. Do you consent?',
            ),
            actions: [
              TextButton(
                  onPressed: () => Navigator.pop(ctx, false),
                  child: const Text('Not Now')),
              ElevatedButton(
                  onPressed: () => Navigator.pop(ctx, true),
                  child: const Text('I Consent')),
            ],
          ),
        );
        if (agreed != true) return;
        await ref.read(riderApiProvider).patch(
          '/delivery/location-consent',
          data: {'locationConsentGranted': true},
        );
      }

      await ref.read(riderApiProvider).patch(
        '/delivery/availability',
        data: {'isOnline': nextOnline},
      );
      ref.invalidate(riderDashboardProvider);
      ref.invalidate(riderOffersProvider);
    } on RiderApiException catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashAsync = ref.watch(riderDashboardProvider);
    final offersAsync = ref.watch(riderOffersProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('BiteRoute Rider'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () {
              ref.invalidate(riderDashboardProvider);
              ref.invalidate(riderOffersProvider);
            },
          ),
          IconButton(
            icon: const Icon(Icons.notifications_outlined),
            onPressed: () => context.push('/notifications'),
          ),
          IconButton(
            icon: const Icon(Icons.person_outline_rounded),
            onPressed: () => context.push('/profile'),
          ),
        ],
      ),
      body: dashAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text(e.toString())),
        data: (d) => ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (d.approvalStatus != 'APPROVED')
              Card(
                color: RiderColors.warning.withOpacity(0.14),
                child: ListTile(
                  leading: const Icon(Icons.verified_user_outlined,
                      color: RiderColors.warning),
                  title: Text('Account Status: ${d.approvalStatus}'),
                  subtitle: const Text(
                    'Upload your Driving Licence & ID in Profile. Live orders unlock after admin approval.',
                  ),
                  onTap: () => context.push('/profile'),
                ),
              ),
            const SizedBox(height: 8),
            Card(
              color: d.isOnline ? RiderColors.primary : null,
              child: SwitchListTile(
                contentPadding:
                    const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
                title: Text(
                  d.isOnline ? 'YOU ARE ONLINE' : 'YOU ARE OFFLINE',
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 18,
                    color: d.isOnline ? Colors.white : null,
                  ),
                ),
                subtitle: Text(
                  d.isOnline
                      ? 'Ready to accept nearby deliveries'
                      : 'Toggle on when you are ready to ride',
                  style: TextStyle(color: d.isOnline ? Colors.white70 : null),
                ),
                value: d.isOnline,
                onChanged: (v) => _toggleOnline(context, ref, v, d),
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Today Delivered',
                              style: TextStyle(fontSize: 12)),
                          Text('${d.todayCompletedCount}',
                              style: const TextStyle(
                                  fontSize: 22, fontWeight: FontWeight.w800)),
                        ],
                      ),
                    ),
                  ),
                ),
                Expanded(
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Today Est. Earnings',
                              style: TextStyle(fontSize: 12)),
                          Text('₹${d.todayEstimatedEarnings.toStringAsFixed(0)}',
                              style: const TextStyle(
                                  fontSize: 22, fontWeight: FontWeight.w800)),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            if (d.activeDelivery != null)
              Card(
                color: RiderColors.soft,
                child: ListTile(
                  leading: const Icon(Icons.navigation_rounded,
                      color: RiderColors.primary, size: 32),
                  title: const Text('Active Delivery in Progress',
                      style: TextStyle(fontWeight: FontWeight.w800)),
                  subtitle: Text(
                      'Status: ${d.activeDelivery!['status']}'),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => context.push('/active'),
                ),
              ),
            const SizedBox(height: 16),
            Row(
              children: [
                const Text('Available Requests',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                const Spacer(),
                TextButton(
                    onPressed: () => context.push('/earnings'),
                    child: const Text('Earnings')),
                TextButton(
                    onPressed: () => context.push('/history'),
                    child: const Text('History')),
              ],
            ),
            if (!d.isOnline)
              const Card(
                child: Padding(
                  padding: EdgeInsets.all(16),
                  child: Text('Go online to view incoming delivery requests.'),
                ),
              )
            else
              offersAsync.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (e, _) => Text(e.toString()),
                data: (offers) {
                  if (offers.isEmpty) {
                    return const Card(
                      child: Padding(
                        padding: EdgeInsets.all(16),
                        child: Text('No delivery requests right now.'),
                      ),
                    );
                  }
                  return Column(
                    children: offers.map((offer) {
                      final order = offer['order'] as Map<String, dynamic>;
                      final rest = order['restaurant'] as Map<String, dynamic>;
                      return Card(
                        margin: const EdgeInsets.only(bottom: 10),
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(rest['name'].toString(),
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 16)),
                              Text('Order #${order['orderNumber']}'),
                              Text(
                                  'Est. Earning: ₹${offer['riderEarning']} • Distance: ${offer['distanceKm'] ?? '--'} km'),
                              const SizedBox(height: 10),
                              Row(
                                children: [
                                  Expanded(
                                    child: OutlinedButton(
                                      onPressed: () async {
                                        await ref.read(riderApiProvider).post(
                                            '/delivery/offers/${offer['id']}/reject');
                                        ref.invalidate(riderOffersProvider);
                                      },
                                      child: const Text('Reject'),
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: ElevatedButton(
                                      onPressed: () async {
                                        try {
                                          await ref.read(riderApiProvider).post(
                                              '/delivery/offers/${offer['id']}/accept');
                                          ref.invalidate(riderDashboardProvider);
                                          ref.invalidate(riderOffersProvider);
                                          if (context.mounted) {
                                            context.push('/active');
                                          }
                                        } on RiderApiException catch (e) {
                                          if (context.mounted) {
                                            ScaffoldMessenger.of(context)
                                                .showSnackBar(SnackBar(
                                                    content: Text(e.message)));
                                          }
                                        }
                                      },
                                      child: const Text('Accept'),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  );
                },
              ),
          ],
        ),
      ),
    );
  }
}
