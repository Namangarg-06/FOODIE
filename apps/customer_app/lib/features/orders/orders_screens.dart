import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/biteroute_widgets.dart';
import '../../data/models/models.dart';
import '../../providers/app_providers.dart';

class OrdersListScreen extends ConsumerWidget {
  const OrdersListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (!ref.watch(authProvider).isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('My Orders')),
        body: EmptyStateView(
          icon: Icons.receipt_long_outlined,
          title: 'Sign in to track your orders',
          subtitle: 'View active deliveries, history, and reorder past meals.',
          actionLabel: 'Sign In',
          onAction: () => context.push('/login'),
        ),
      );
    }

    final ordersAsync = ref.watch(ordersProvider);
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('My Orders'),
          bottom: const TabBar(
            tabs: [
              Tab(text: 'Active'),
              Tab(text: 'History'),
            ],
          ),
        ),
        body: ordersAsync.when(
          loading: () => const LoadingStateView(message: 'Loading orders...'),
          error: (e, _) => ErrorStateView(
            message: e.toString(),
            onRetry: () => ref.invalidate(ordersProvider),
          ),
          data: (orders) {
            final active = orders.where((o) => o.isActive).toList();
            final history = orders.where((o) => !o.isActive).toList();
            return TabBarView(
              children: [
                _OrderListTab(
                  orders: active,
                  emptyTitle: 'No active orders',
                  emptySubtitle: 'When you place an order, live status will appear here.',
                ),
                _OrderListTab(
                  orders: history,
                  emptyTitle: 'No past orders yet',
                  emptySubtitle: 'Completed and cancelled orders show up here.',
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _OrderListTab extends ConsumerWidget {
  const _OrderListTab({
    required this.orders,
    required this.emptyTitle,
    required this.emptySubtitle,
  });

  final List<OrderModel> orders;
  final String emptyTitle;
  final String emptySubtitle;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (orders.isEmpty) {
      return EmptyStateView(
        icon: Icons.receipt_long_outlined,
        title: emptyTitle,
        subtitle: emptySubtitle,
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: orders.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, i) {
        final order = orders[i];
        return Card(
          child: InkWell(
            onTap: () => context.push('/orders/${order.id}'),
            borderRadius: BorderRadius.circular(18),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          order.restaurantName,
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 16,
                          ),
                        ),
                      ),
                      Chip(
                        label: Text(
                          order.status.replaceAll('_', ' '),
                          style: const TextStyle(fontSize: 11),
                        ),
                      ),
                    ],
                  ),
                  Text(
                    order.orderNumber,
                    style: const TextStyle(
                      fontSize: 12,
                      color: BiteRouteColors.lightTextMuted,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(order.itemNames.join(', ')),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        '₹${order.totalAmount.toStringAsFixed(2)}',
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 15,
                        ),
                      ),
                      TextButton(
                        onPressed: () async {
                          try {
                            await ref.read(orderRepoProvider).reorder(order.id);
                            await ref.read(cartProvider.notifier).refresh();
                            if (context.mounted) context.push('/cart');
                          } on ApiException catch (e) {
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text(e.message)),
                              );
                            }
                          }
                        },
                        child: const Text('Reorder'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class OrderDetailScreen extends ConsumerStatefulWidget {
  const OrderDetailScreen({
    super.key,
    required this.orderId,
    this.showConfirmed = false,
  });

  final String orderId;
  final bool showConfirmed;

  @override
  ConsumerState<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

const List<String> _orderTimelineSteps = [
  'PENDING_PAYMENT',
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

class _OrderDetailScreenState extends ConsumerState<OrderDetailScreen> {
  OrderModel? _order;
  Map<String, dynamic>? _trackInfo;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      _order = await ref.read(orderRepoProvider).getOrder(widget.orderId);
      try {
        _trackInfo = await ref.read(orderRepoProvider).trackOrder(widget.orderId);
      } catch (_) {
        _trackInfo = null;
      }
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _showReviewDialog() async {
    int restRating = 5;
    int delRating = 5;
    final commentCtrl = TextEditingController();

    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('Rate Your Order'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Restaurant Rating: $restRating / 5'),
              Slider(
                value: restRating.toDouble(),
                min: 1,
                max: 5,
                divisions: 4,
                onChanged: (v) => setDialogState(() => restRating = v.round()),
              ),
              Text('Delivery Rating: $delRating / 5'),
              Slider(
                value: delRating.toDouble(),
                min: 1,
                max: 5,
                divisions: 4,
                onChanged: (v) => setDialogState(() => delRating = v.round()),
              ),
              TextField(
                controller: commentCtrl,
                maxLines: 3,
                decoration: const InputDecoration(
                  hintText: 'Share honest feedback (optional)',
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () async {
                try {
                  await ref.read(orderRepoProvider).submitReview(
                        orderId: widget.orderId,
                        restaurantRating: restRating,
                        deliveryRating: delRating,
                        comment: commentCtrl.text,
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
    if (submitted == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Thank you! Your review was submitted.')),
      );
    }
  }

  Future<void> _cancel() async {
    try {
      await ref
          .read(orderRepoProvider)
          .cancelOrder(widget.orderId, reason: 'Cancelled by customer in app');
      ref.invalidate(ordersProvider);
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Order cancelled.')),
        );
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Order Details')),
      body: _loading
          ? const LoadingStateView(message: 'Loading order...')
          : _error != null || _order == null
              ? ErrorStateView(
                  message: _error ?? 'Order not found.',
                  onRetry: _load,
                )
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    if (widget.showConfirmed)
                      Container(
                        margin: const EdgeInsets.only(bottom: 16),
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: BiteRouteColors.primarySoft,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: const Row(
                          children: [
                            Icon(Icons.check_circle_rounded,
                                color: BiteRouteColors.primary),
                            SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                'Order record created! Payment is PENDING until Razorpay checkout is enabled.',
                                style: TextStyle(fontWeight: FontWeight.w600),
                              ),
                            ),
                          ],
                        ),
                      ),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _order!.restaurantName,
                              style: Theme.of(context)
                                  .textTheme
                                  .titleLarge
                                  ?.copyWith(fontWeight: FontWeight.w800),
                            ),
                            const SizedBox(height: 4),
                            Text('Order #${_order!.orderNumber}'),
                            const SizedBox(height: 8),
                            Chip(
                              label: Text(_order!.status.replaceAll('_', ' ')),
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
                            Row(
                              children: [
                                const Text(
                                  'Order Status Timeline',
                                  style: TextStyle(fontWeight: FontWeight.w800),
                                ),
                                const Spacer(),
                                TextButton.icon(
                                  onPressed: _load,
                                  icon: const Icon(Icons.refresh_rounded, size: 16),
                                  label: const Text('Refresh'),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            for (var i = 0; i < _orderTimelineSteps.length; i++)
                              Builder(builder: (_) {
                                final step = _orderTimelineSteps[i];
                                final currentIdx =
                                    _orderTimelineSteps.indexOf(_order!.status);
                                final reached = currentIdx >= i;
                                return Padding(
                                  padding: const EdgeInsets.symmetric(vertical: 3),
                                  child: Row(
                                    children: [
                                      Icon(
                                        reached
                                            ? Icons.check_circle_rounded
                                            : Icons.radio_button_unchecked_rounded,
                                        size: 18,
                                        color: reached
                                            ? BiteRouteColors.primary
                                            : BiteRouteColors.lightTextMuted,
                                      ),
                                      const SizedBox(width: 8),
                                      Text(
                                        step.replaceAll('_', ' '),
                                        style: TextStyle(
                                          fontSize: 13,
                                          fontWeight: step == _order!.status
                                              ? FontWeight.w800
                                              : FontWeight.w400,
                                        ),
                                      ),
                                    ],
                                  ),
                                );
                              }),
                            if (_order!.deliveryOtp != null &&
                                _order!.isActive) ...[
                              const Divider(height: 20),
                              Text(
                                'Delivery Verification OTP: ${_order!.deliveryOtp}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: BiteRouteColors.primary,
                                ),
                              ),
                              const Text(
                                'Share this OTP with your delivery partner ONLY at handover.',
                                style: TextStyle(fontSize: 11),
                              ),
                            ],
                            if (_trackInfo?['rider'] != null) ...[
                              const Divider(height: 20),
                              Text(
                                'Rider: ${(_trackInfo!['rider'] as Map)['name'] ?? 'Assigned'}',
                                style: const TextStyle(fontWeight: FontWeight.w700),
                              ),
                              if ((_trackInfo!['rider'] as Map)['lastLocationAt'] !=
                                  null)
                                Text(
                                  'Last GPS update: ${(_trackInfo!['rider'] as Map)['lastLocationAt']}',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    color: BiteRouteColors.lightTextMuted,
                                  ),
                                )
                              else
                                const Text(
                                  'Live GPS awaiting rider update.',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: BiteRouteColors.lightTextMuted,
                                  ),
                                ),
                            ],
                            const SizedBox(height: 6),
                            const Text(
                              'Real-time status synced from backend. Embedded Google Maps marker view activates once google_maps_flutter & API keys are configured.',
                              style: TextStyle(
                                color: BiteRouteColors.lightTextMuted,
                                fontSize: 11,
                              ),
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
                            const Text('Items',
                                style: TextStyle(fontWeight: FontWeight.w800)),
                            const SizedBox(height: 8),
                            for (final line in _order!.itemNames) Text(line),
                            const Divider(height: 20),
                            Text(
                              'Total: ₹${_order!.totalAmount.toStringAsFixed(2)}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 16,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 20),
                    if (_order!.status == 'DELIVERED')
                      ElevatedButton.icon(
                        onPressed: _showReviewDialog,
                        icon: const Icon(Icons.star_rounded),
                        label: const Text('Rate & Review Order'),
                      ),
                    if (_order!.isCancellable)
                      OutlinedButton(
                        onPressed: _cancel,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: BiteRouteColors.danger,
                          side: const BorderSide(color: BiteRouteColors.danger),
                        ),
                        child: const Text('Cancel Order'),
                      ),
                  ],
                ),
    );
  }
}
