import 'package:flutter/material.dart';
import '../core/api_client.dart';
import 'order_tracking_screen.dart';

class CartCheckoutScreen extends StatefulWidget {
  const CartCheckoutScreen({super.key});

  @override
  State<CartCheckoutScreen> createState() => _CartCheckoutScreenState();
}

class _CartCheckoutScreenState extends State<CartCheckoutScreen> {
  Map<String, dynamic>? _cart;
  Map<String, dynamic>? _pricing;
  List<dynamic> _addresses = [];
  String? _selectedAddressId;
  String _paymentMethod = 'COD';
  final _couponCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  bool _loading = true;
  bool _placing = false;
  String? _msg;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final [cartRes, addrRes] = await Future.wait([
        ApiClient.instance.dio.get('/cart'),
        ApiClient.instance.dio.get('/addresses'),
      ]);
      final cData = cartRes.data['data'];
      final addrs = addrRes.data['data'] as List;
      setState(() {
        _cart = cData['cart'];
        _pricing = cData['pricing'];
        _addresses = addrs;
        if (addrs.isNotEmpty && _selectedAddressId == null) _selectedAddressId = addrs.first['id'];
      });
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _applyCoupon() async {
    try {
      await ApiClient.instance.dio.post('/cart/coupon', data: {'code': _couponCtrl.text.trim().toUpperCase()});
      setState(() => _msg = 'Coupon applied!');
      await _load();
    } catch (e) {
      setState(() => _msg = 'Invalid or ineligible coupon.');
    }
  }

  Future<void> _placeOrder() async {
    if (_selectedAddressId == null) {
      setState(() => _msg = 'Please add/select a delivery address first.');
      return;
    }
    setState(() { _placing = true; _msg = null; });
    try {
      final res = await ApiClient.instance.dio.post('/orders', data: {
        'addressId': _selectedAddressId,
        'paymentMethod': _paymentMethod,
        'cookingInstructions': _notesCtrl.text.trim(),
      });
      final order = res.data['data'];
      if (_paymentMethod != 'COD') {
        await ApiClient.instance.dio.post('/payments/razorpay/create-order', data: {'orderId': order['id']});
      }
      if (!mounted) return;
      Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => OrderTrackingScreen(orderId: order['id'])));
    } catch (e) {
      setState(() => _msg = 'Order failed: $e');
    } finally {
      setState(() => _placing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Cart & Checkout', style: TextStyle(fontWeight: FontWeight.bold))),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFFFC8019)))
          : _cart == null || (_cart!['items'] as List).isEmpty
              ? const Center(child: Text('Your cart is empty.'))
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Text('From ${_cart!['restaurant']?['name'] ?? ''}', style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16)),
                    const SizedBox(height: 10),
                    ...(_cart!['items'] as List).map((ci) => ListTile(
                          title: Text(ci['menuItem']['name'], style: const TextStyle(fontWeight: FontWeight.w700)),
                          subtitle: Text('Qty: ${ci['quantity']}'),
                          trailing: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              IconButton(
                                icon: const Icon(Icons.remove_circle_outline),
                                onPressed: () async {
                                  await ApiClient.instance.dio.patch('/cart/items/${ci['id']}', data: {'quantity': ci['quantity'] - 1});
                                  await _load();
                                },
                              ),
                              IconButton(
                                icon: const Icon(Icons.add_circle_outline),
                                onPressed: () async {
                                  await ApiClient.instance.dio.patch('/cart/items/${ci['id']}', data: {'quantity': ci['quantity'] + 1});
                                  await _load();
                                },
                              ),
                            ],
                          ),
                        )),
                    const Divider(),
                    Row(
                      children: [
                        Expanded(child: TextField(controller: _couponCtrl, decoration: const InputDecoration(labelText: 'Coupon Code (DINE50 / FREEDEL)', border: OutlineInputBorder()))),
                        const SizedBox(width: 8),
                        ElevatedButton(onPressed: _applyCoupon, child: const Text('Apply')),
                      ],
                    ),
                    const SizedBox(height: 12),
                    TextField(controller: _notesCtrl, decoration: const InputDecoration(labelText: 'Cooking Instructions', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<String>(
                      value: _selectedAddressId,
                      decoration: const InputDecoration(labelText: 'Delivery Address', border: OutlineInputBorder()),
                      items: _addresses.map((a) => DropdownMenuItem<String>(value: a['id'], child: Text('${a['label']} — ${a['area']}'))).toList(),
                      onChanged: (v) => setState(() => _selectedAddressId = v),
                    ),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<String>(
                      value: _paymentMethod,
                      decoration: const InputDecoration(labelText: 'Payment Method', border: OutlineInputBorder()),
                      items: const [
                        DropdownMenuItem(value: 'COD', child: Text('Cash on Delivery')),
                        DropdownMenuItem(value: 'RAZORPAY', child: Text('Razorpay (UPI / Card / NetBanking)')),
                      ],
                      onChanged: (v) => setState(() => _paymentMethod = v ?? 'COD'),
                    ),
                    const SizedBox(height: 16),
                    if (_pricing != null) ...[
                      Text('Item Subtotal: ₹${_pricing!['itemSubtotal']}'),
                      Text('Coupon Discount: -₹${_pricing!['couponDiscount']}'),
                      Text('Delivery Fee: ₹${_pricing!['deliveryFee']}'),
                      Text('Platform Fee: ₹${_pricing!['platformFee']}'),
                      Text('GST: ₹${_pricing!['taxAmount']}'),
                      const SizedBox(height: 6),
                      Text('Total Payable: ₹${_pricing!['totalAmount']}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
                    ],
                    if (_msg != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_msg!, style: const TextStyle(color: Color(0xFFEA580C), fontWeight: FontWeight.bold))),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: _placing ? null : _placeOrder,
                      style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFC8019), foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 15)),
                      child: Text(_placing ? 'Placing Order...' : 'Place Order', style: const TextStyle(fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
    );
  }
}
