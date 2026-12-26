import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/partner_widgets.dart';
import '../../data/models/models.dart';
import '../../providers/partner_providers.dart';

class PartnerOrdersScreen extends ConsumerWidget {
  const PartnerOrdersScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final ordersAsync = ref.watch(partnerOrdersProvider);

    return DefaultTabController(
      length: 3,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Order Management'),
          actions: [
            IconButton(
              icon: const Icon(Icons.refresh_rounded),
              onPressed: () => ref.invalidate(partnerOrdersProvider),
            ),
          ],
          bottom: TabBar(
            tabs: [
              Tab(
                text:
                    'New (${ordersAsync.valueOrNull?.where((o) => o.status == 'PLACED').length ?? 0})',
              ),
              const Tab(text: 'In Kitchen'),
              const Tab(text: 'Done'),
            ],
          ),
        ),
        body: ordersAsync.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => SimpleErrorView(
            message: e.toString(),
            onRetry: () => ref.invalidate(partnerOrdersProvider),
          ),
          data: (orders) {
            final incoming = orders.where((o) => o.status == 'PLACED').toList();
            final kitchen = orders
                .where((o) => const [
                      'ACCEPTED',
                      'PREPARING',
                      'READY_FOR_PICKUP'
                    ].contains(o.status))
                .toList();
            final done = orders
                .where((o) => const [
                      'PICKED_UP',
                      'OUT_FOR_DELIVERY',
                      'DELIVERED',
                      'CANCELLED',
                      'REJECTED',
                      'FAILED_DELIVERY',
                      'REFUNDED',
                    ].contains(o.status))
                .toList();

            return TabBarView(
              children: [
                _OrdersList(orders: incoming),
                _OrdersList(orders: kitchen),
                _OrdersList(orders: done),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _OrdersList extends ConsumerWidget {
  const _OrdersList({required this.orders});
  final List<PartnerOrderModel> orders;

  Future<void> _accept(BuildContext context, WidgetRef ref, String id) async {
    final ctrl = TextEditingController(text: '25');
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Accept Order'),
        content: TextField(
          controller: ctrl,
          keyboardType: TextInputType.number,
          decoration: const InputDecoration(labelText: 'Prep time (minutes)'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Accept')),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await ref.read(partnerApiProvider).patch(
        '/partner/orders/$id/accept',
        data: {'estimatedPrepMins': int.tryParse(ctrl.text) ?? 25},
      );
      ref.invalidate(partnerOrdersProvider);
    } on PartnerApiException catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  Future<void> _reject(BuildContext context, WidgetRef ref, String id) async {
    final ctrl = TextEditingController(text: 'Item out of stock');
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Reject Order'),
        content: TextField(
          controller: ctrl,
          decoration: const InputDecoration(labelText: 'Rejection reason'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Reject')),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await ref.read(partnerApiProvider).patch(
        '/partner/orders/$id/reject',
        data: {'reason': ctrl.text.trim()},
      );
      ref.invalidate(partnerOrdersProvider);
    } on PartnerApiException catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  Future<void> _advance(
    BuildContext context,
    WidgetRef ref,
    String id,
    String next,
  ) async {
    try {
      await ref.read(partnerApiProvider).patch(
        '/partner/orders/$id/status',
        data: {'status': next},
      );
      ref.invalidate(partnerOrdersProvider);
    } on PartnerApiException catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (orders.isEmpty) {
      return const Center(child: Text('No orders in this section.'));
    }

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: orders.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, i) {
        final o = orders[i];
        return Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        o.orderNumber,
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                    ApprovalStatusChip(status: o.status),
                  ],
                ),
                const SizedBox(height: 6),
                Text('Customer: ${o.customerName}'),
                Text(o.itemSummary, style: const TextStyle(color: PartnerColors.muted)),
                const SizedBox(height: 6),
                Text(
                  '₹${o.totalAmount.toStringAsFixed(2)}',
                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                ),
                const SizedBox(height: 10),
                if (o.status == 'PLACED')
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => _reject(context, ref, o.id),
                          child: const Text('Reject'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: ElevatedButton(
                          onPressed: () => _accept(context, ref, o.id),
                          child: const Text('Accept'),
                        ),
                      ),
                    ],
                  ),
                if (o.status == 'ACCEPTED')
                  ElevatedButton(
                    onPressed: () => _advance(context, ref, o.id, 'PREPARING'),
                    child: const Text('Mark Preparing'),
                  ),
                if (o.status == 'PREPARING')
                  ElevatedButton(
                    onPressed: () =>
                        _advance(context, ref, o.id, 'READY_FOR_PICKUP'),
                    child: const Text('Mark Ready for Pickup'),
                  ),
                if (o.status == 'READY_FOR_PICKUP')
                  ElevatedButton(
                    onPressed: () => _advance(context, ref, o.id, 'PICKED_UP'),
                    child: const Text('Handed Over to Rider'),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}
