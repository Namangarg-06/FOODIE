import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:uuid/uuid.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/biteroute_widgets.dart';
import '../../providers/app_providers.dart';

class CartScreen extends ConsumerStatefulWidget {
  const CartScreen({super.key});

  @override
  ConsumerState<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends ConsumerState<CartScreen> {
  final _couponCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  String? _selectedAddressId;
  String _paymentMethod = 'RAZORPAY';
  String? _checkoutIdempotencyKey;
  bool _placingOrder = false;

  @override
  void dispose() {
    _couponCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _applyCoupon() async {
    final code = _couponCtrl.text.trim();
    if (code.isEmpty) return;
    try {
      await ref.read(cartProvider.notifier).applyCoupon(code);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Coupon "$code" applied!')),
        );
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  Future<void> _placeOrder() async {
    if (!ref.read(authProvider).isAuthenticated) {
      context.push('/login');
      return;
    }

    final addresses = ref.read(addressesProvider).valueOrNull ?? [];
    final defaultAddr = addresses.where((a) => a.isDefault);
    final addressId = _selectedAddressId ??
        (defaultAddr.isNotEmpty
            ? defaultAddr.first.id
            : (addresses.isNotEmpty ? addresses.first.id : null));

    if (addressId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please add a delivery address first.')),
      );
      context.push('/addresses');
      return;
    }

    setState(() => _placingOrder = true);
    _checkoutIdempotencyKey ??= const Uuid().v4();
    try {
      final order = await ref.read(orderRepoProvider).placeOrder(
            addressId: addressId,
            customerNotes: _notesCtrl.text.trim(),
            idempotencyKey: _checkoutIdempotencyKey,
          );
      _checkoutIdempotencyKey = null;

      if (_paymentMethod == 'COD') {
        try {
          await ref.read(orderRepoProvider).selectCodPayment(order.id);
        } on ApiException catch (e) {
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text('Order created (PENDING_PAYMENT). COD: ${e.message}')),
            );
          }
        }
      }

      await ref.read(cartProvider.notifier).refresh();
      ref.invalidate(ordersProvider);
      if (mounted) {
        context.go('/orders/${order.id}?confirmed=true');
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => _placingOrder = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isAuth = ref.watch(authProvider).isAuthenticated;
    if (!isAuth) {
      return Scaffold(
        appBar: AppBar(title: const Text('Your Cart')),
        body: EmptyStateView(
          icon: Icons.shopping_bag_outlined,
          title: 'Sign in to view your cart',
          subtitle: 'Save items, apply coupons, and place orders securely.',
          actionLabel: 'Sign In',
          onAction: () => context.push('/login'),
        ),
      );
    }

    final cartAsync = ref.watch(cartProvider);
    final addressesAsync = ref.watch(addressesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Cart & Checkout')),
      body: cartAsync.when(
        loading: () => const LoadingStateView(message: 'Loading your cart...'),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.read(cartProvider.notifier).refresh(),
        ),
        data: (cart) {
          if (cart.items.isEmpty) {
            return EmptyStateView(
              icon: Icons.shopping_bag_outlined,
              title: 'Your cart is empty',
              subtitle: 'Explore kitchens near you and add your favourite dishes.',
              actionLabel: 'Browse Restaurants',
              onAction: () => context.go('/home'),
            );
          }

          final addresses = addressesAsync.valueOrNull ?? [];
          final defaultMatches = addresses.where((a) => a.isDefault);
          final activeAddrId = _selectedAddressId ??
              (defaultMatches.isNotEmpty
                  ? defaultMatches.first.id
                  : (addresses.isNotEmpty ? addresses.first.id : null));

          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
            children: [
              if (cart.restaurantName != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Text(
                    cart.restaurantName!,
                    style: Theme.of(context)
                        .textTheme
                        .titleMedium
                        ?.copyWith(fontWeight: FontWeight.w800),
                  ),
                ),

              // Items
              for (final item in cart.items)
                Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Row(
                      children: [
                        VegIndicator(foodType: item.foodType),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                item.name,
                                style: const TextStyle(fontWeight: FontWeight.w700),
                              ),
                              if (item.selectedOptionNames.isNotEmpty)
                                Text(
                                  item.selectedOptionNames.join(', '),
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: BiteRouteColors.lightTextMuted,
                                  ),
                                ),
                              Text(
                                '₹${item.lineTotal.toStringAsFixed(2)}',
                                style: const TextStyle(fontWeight: FontWeight.w600),
                              ),
                            ],
                          ),
                        ),
                        Row(
                          children: [
                            IconButton(
                              onPressed: () => ref
                                  .read(cartProvider.notifier)
                                  .updateQty(item.id, item.quantity - 1),
                              icon: const Icon(Icons.remove_circle_outline),
                            ),
                            Text(
                              '${item.quantity}',
                              style: const TextStyle(fontWeight: FontWeight.w800),
                            ),
                            IconButton(
                              onPressed: () => ref
                                  .read(cartProvider.notifier)
                                  .updateQty(item.id, item.quantity + 1),
                              icon: const Icon(
                                Icons.add_circle_outline,
                                color: BiteRouteColors.primary,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),

              const SizedBox(height: 12),

              // Coupon Card
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: cart.couponCode != null
                      ? Row(
                          children: [
                            const Icon(Icons.local_offer_rounded,
                                color: BiteRouteColors.primary),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                'Applied: ${cart.couponCode}',
                                style: const TextStyle(fontWeight: FontWeight.w700),
                              ),
                            ),
                            TextButton(
                              onPressed: () =>
                                  ref.read(cartProvider.notifier).removeCoupon(),
                              child: const Text('Remove'),
                            ),
                          ],
                        )
                      : Row(
                          children: [
                            Expanded(
                              child: TextField(
                                controller: _couponCtrl,
                                textCapitalization: TextCapitalization.characters,
                                decoration: const InputDecoration(
                                  hintText: 'Enter coupon code',
                                  isDense: true,
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            SizedBox(
                              width: 96,
                              child: ElevatedButton(
                                onPressed: _applyCoupon,
                                style: ElevatedButton.styleFrom(
                                  minimumSize: const Size(96, 46),
                                ),
                                child: const Text('Apply'),
                              ),
                            ),
                          ],
                        ),
                ),
              ),

              const SizedBox(height: 12),

              // Address Selection
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Text(
                            'Delivery Address',
                            style: TextStyle(fontWeight: FontWeight.w800),
                          ),
                          const Spacer(),
                          TextButton(
                            onPressed: () => context.push('/addresses'),
                            child: const Text('Manage'),
                          ),
                        ],
                      ),
                      if (addresses.isEmpty)
                        const Text(
                          'No saved addresses yet. Add one to place your order.',
                          style: TextStyle(color: BiteRouteColors.lightTextMuted),
                        )
                      else
                        DropdownButtonFormField<String>(
                          value: activeAddrId,
                          isExpanded: true,
                          items: addresses
                              .map(
                                (a) => DropdownMenuItem(
                                  value: a.id,
                                  child: Text(
                                    '${a.label} — ${a.shortAddress}',
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              )
                              .toList(),
                          onChanged: (v) => setState(() => _selectedAddressId = v),
                        ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 12),

              // Bill Breakdown
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Bill Summary',
                        style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                      ),
                      const SizedBox(height: 10),
                      _BillRow(label: 'Item Subtotal', amount: cart.subtotal),
                      if (cart.discountAmount > 0)
                        _BillRow(
                          label: 'Coupon Discount',
                          amount: -cart.discountAmount,
                          isDiscount: true,
                        ),
                      _BillRow(label: 'Taxes (5% GST)', amount: cart.taxAmount),
                      _BillRow(label: 'Delivery Fee', amount: cart.deliveryFee),
                      _BillRow(label: 'Platform Fee', amount: cart.platformFee),
                      const Divider(height: 20),
                      _BillRow(
                        label: 'Total Payable',
                        amount: cart.totalAmount,
                        isBold: true,
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 12),

              // Delivery Instructions & Payment Method
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Delivery Instructions',
                        style: TextStyle(fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 8),
                      TextField(
                        controller: _notesCtrl,
                        maxLength: 200,
                        decoration: const InputDecoration(
                          hintText: 'e.g., Ring bell, leave at gate...',
                          isDense: true,
                        ),
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Payment Method',
                        style: TextStyle(fontWeight: FontWeight.w800),
                      ),
                      RadioListTile<String>(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        value: 'RAZORPAY',
                        groupValue: _paymentMethod,
                        title: const Text('Online Payment (Razorpay)'),
                        subtitle: const Text(
                          'Creates PENDING_PAYMENT order until Razorpay SDK keys are configured.',
                          style: TextStyle(fontSize: 11),
                        ),
                        onChanged: (v) => setState(() => _paymentMethod = v ?? 'RAZORPAY'),
                      ),
                      RadioListTile<String>(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        value: 'COD',
                        groupValue: _paymentMethod,
                        title: const Text('Cash on Delivery (COD)'),
                        subtitle: const Text(
                          'Validated by backend cod_config rules.',
                          style: TextStyle(fontSize: 11),
                        ),
                        onChanged: (v) => setState(() => _paymentMethod = v ?? 'COD'),
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 12),
              ElevatedButton(
                onPressed: _placingOrder ? null : _placeOrder,
                child: Text(
                  _placingOrder
                      ? 'Creating Order...'
                      : 'Place Order • ₹${cart.totalAmount.toStringAsFixed(2)}',
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _BillRow extends StatelessWidget {
  const _BillRow({
    required this.label,
    required this.amount,
    this.isBold = false,
    this.isDiscount = false,
  });

  final String label;
  final double amount;
  final bool isBold;
  final bool isDiscount;

  @override
  Widget build(BuildContext context) {
    final style = TextStyle(
      fontWeight: isBold ? FontWeight.w800 : FontWeight.w500,
      fontSize: isBold ? 16 : 14,
      color: isDiscount ? BiteRouteColors.vegGreen : null,
    );
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: style),
          Text(
            '${amount < 0 ? '-' : ''}₹${amount.abs().toStringAsFixed(2)}',
            style: style,
          ),
        ],
      ),
    );
  }
}
