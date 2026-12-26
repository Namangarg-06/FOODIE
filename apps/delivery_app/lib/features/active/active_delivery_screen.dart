import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/rider_providers.dart';

class ActiveDeliveryScreen extends ConsumerStatefulWidget {
  const ActiveDeliveryScreen({super.key});

  @override
  ConsumerState<ActiveDeliveryScreen> createState() =>
      _ActiveDeliveryScreenState();
}

class _ActiveDeliveryScreenState extends ConsumerState<ActiveDeliveryScreen> {
  final _pickupOtpCtrl = TextEditingController();
  final _deliveryOtpCtrl = TextEditingController();
  bool _sendingLoc = false;

  @override
  void dispose() {
    _pickupOtpCtrl.dispose();
    _deliveryOtpCtrl.dispose();
    super.dispose();
  }

  Future<void> _openGoogleMaps(double lat, double lng) async {
    if (lat == 0 && lng == 0) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Valid GPS coordinates are not available for this address.'),
          ),
        );
      }
      return;
    }
    final uri = Uri.parse(
      'https://www.google.com/maps/dir/?api=1&destination=$lat,$lng&travelmode=driving',
    );
    final launched =
        await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not open Google Maps on this device.')),
      );
    }
  }

  Future<void> _sendLocationPing(String assignmentId) async {
    setState(() => _sendingLoc = true);
    try {
      LocationPermission perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) {
        perm = await Geolocator.requestPermission();
      }
      if (perm == LocationPermission.denied ||
          perm == LocationPermission.deniedForever) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Location permission is required.')),
          );
        }
        return;
      }

      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
        ),
      );
      await ref.read(riderApiProvider).post('/delivery/location', data: {
        'assignmentId': assignmentId,
        'latitude': pos.latitude,
        'longitude': pos.longitude,
        'heading': pos.heading,
        'speedKmh': pos.speed >= 0 ? pos.speed * 3.6 : 0,
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Live GPS location updated.')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _sendingLoc = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final dashAsync = ref.watch(riderDashboardProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Active Delivery')),
      body: dashAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text(e.toString())),
        data: (d) {
          final active = d.activeDelivery;
          if (active == null) {
            return Center(
              child: ElevatedButton(
                onPressed: () => context.go('/dashboard'),
                child: const Text('No active delivery — Back to Dashboard'),
              ),
            );
          }

          final id = active['id'] as String;
          final status = active['status'].toString();
          final order = active['order'] as Map<String, dynamic>;
          final rest = order['restaurant'] as Map<String, dynamic>;
          final branch = order['branch'] as Map<String, dynamic>?;
          final addr = order['deliveryAddressSnapshot'] as Map<String, dynamic>;

          final pickupLat = double.tryParse('${branch?['latitude']}') ?? 0;
          final pickupLng = double.tryParse('${branch?['longitude']}') ?? 0;
          final dropLat = double.tryParse('${addr['latitude']}') ?? 0;
          final dropLng = double.tryParse('${addr['longitude']}') ?? 0;

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Card(
                child: ListTile(
                  title: Text('Order #${order['orderNumber']}',
                      style: const TextStyle(fontWeight: FontWeight.w800)),
                  subtitle: Text('Current Step: $status'),
                  trailing: IconButton(
                    icon: _sendingLoc
                        ? const CircularProgressIndicator()
                        : const Icon(Icons.my_location_rounded,
                            color: RiderColors.primary),
                    onPressed: _sendingLoc ? null : () => _sendLocationPing(id),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('1. PICKUP',
                          style: TextStyle(
                              fontWeight: FontWeight.w800,
                              color: RiderColors.primary)),
                      Text(rest['name'].toString(),
                          style: const TextStyle(
                              fontSize: 16, fontWeight: FontWeight.w700)),
                      Text('${branch?['addressLine'] ?? ''}'),
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        onPressed: () => _openGoogleMaps(pickupLat, pickupLng),
                        icon: const Icon(Icons.directions_rounded),
                        label: const Text('Navigate to Restaurant (Google Maps)'),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('2. CUSTOMER DROP-OFF',
                          style: TextStyle(
                              fontWeight: FontWeight.w800,
                              color: RiderColors.primary)),
                      Text('${addr['addressLine1']}, ${addr['city']}'),
                      if (order['customerNotes'] != null)
                        Text('Instructions: ${order['customerNotes']}'),
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        onPressed: () => _openGoogleMaps(dropLat, dropLng),
                        icon: const Icon(Icons.map_rounded),
                        label: const Text('Navigate to Customer (Google Maps)'),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              if (status == 'ASSIGNED')
                ElevatedButton(
                  onPressed: () async {
                    await ref
                        .read(riderApiProvider)
                        .patch('/delivery/assignments/$id/arrived');
                    ref.invalidate(riderDashboardProvider);
                  },
                  child: const Text('Mark Arrived at Restaurant'),
                ),
              if (status == 'ARRIVED_AT_RESTAURANT') ...[
                TextField(
                  controller: _pickupOtpCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Pickup Code (if required by restaurant)',
                  ),
                ),
                const SizedBox(height: 10),
                ElevatedButton(
                  onPressed: () async {
                    try {
                      await ref.read(riderApiProvider).patch(
                        '/delivery/assignments/$id/pickup',
                        data: {
                          if (_pickupOtpCtrl.text.trim().isNotEmpty)
                            'pickupOtp': _pickupOtpCtrl.text.trim(),
                        },
                      );
                      ref.invalidate(riderDashboardProvider);
                    } on RiderApiException catch (e) {
                      if (context.mounted) {
                        ScaffoldMessenger.of(context)
                            .showSnackBar(SnackBar(content: Text(e.message)));
                      }
                    }
                  },
                  child: const Text('Confirm Food Pickup'),
                ),
              ],
              if (status == 'PICKED_UP' || status == 'ARRIVED_AT_CUSTOMER') ...[
                TextField(
                  controller: _deliveryOtpCtrl,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  decoration: const InputDecoration(
                    labelText: 'Customer Delivery OTP (REQUIRED)',
                  ),
                ),
                const SizedBox(height: 10),
                ElevatedButton(
                  onPressed: () async {
                    try {
                      await ref.read(riderApiProvider).patch(
                        '/delivery/assignments/$id/complete',
                        data: {'deliveryOtp': _deliveryOtpCtrl.text.trim()},
                      );
                      ref.invalidate(riderDashboardProvider);
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                              content: Text('Delivery completed with OTP!')),
                        );
                        context.go('/dashboard');
                      }
                    } on RiderApiException catch (e) {
                      if (context.mounted) {
                        ScaffoldMessenger.of(context)
                            .showSnackBar(SnackBar(content: Text(e.message)));
                      }
                    }
                  },
                  child: const Text('Verify OTP & Complete Delivery'),
                ),
              ],
              const SizedBox(height: 12),
              TextButton(
                onPressed: () async {
                  final ctrl = TextEditingController();
                  final ok = await showDialog<bool>(
                    context: context,
                    builder: (ctx) => AlertDialog(
                      title: const Text('Report Failed Delivery'),
                      content: TextField(
                        controller: ctrl,
                        decoration:
                            const InputDecoration(labelText: 'Reason (required)'),
                      ),
                      actions: [
                        TextButton(
                            onPressed: () => Navigator.pop(ctx, false),
                            child: const Text('Cancel')),
                        ElevatedButton(
                            onPressed: () => Navigator.pop(ctx, true),
                            child: const Text('Report')),
                      ],
                    ),
                  );
                  if (ok != true) return;
                  await ref.read(riderApiProvider).patch(
                    '/delivery/assignments/$id/fail',
                    data: {'reason': ctrl.text.trim()},
                  );
                  ref.invalidate(riderDashboardProvider);
                  if (context.mounted) context.go('/dashboard');
                },
                child: const Text(
                  'Report Failed Delivery',
                  style: TextStyle(color: RiderColors.danger),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
