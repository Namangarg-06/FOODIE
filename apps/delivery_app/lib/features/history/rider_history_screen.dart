import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/rider_providers.dart';

class RiderHistoryScreen extends ConsumerWidget {
  const RiderHistoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final histAsync = ref.watch(riderHistoryProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Delivery History')),
      body: histAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text(e.toString())),
        data: (rows) {
          if (rows.isEmpty) {
            return const Center(child: Text('No deliveries recorded yet.'));
          }
          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: rows.length,
            separatorBuilder: (_, __) => const SizedBox(height: 10),
            itemBuilder: (_, i) {
              final r = rows[i];
              final order = r['order'] as Map<String, dynamic>;
              final rest = order['restaurant'] as Map<String, dynamic>;
              return Card(
                child: ListTile(
                  title: Text('${rest['name']} • #${order['orderNumber']}',
                      style: const TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: Text(
                    'Status: ${r['status']}\nEarning: ₹${r['riderEarning']}',
                  ),
                  isThreeLine: true,
                ),
              );
            },
          );
        },
      ),
    );
  }
}
