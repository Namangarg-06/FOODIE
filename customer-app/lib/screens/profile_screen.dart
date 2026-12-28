import 'package:flutter/material.dart';
import '../core/api_client.dart';
import 'order_tracking_screen.dart';
import 'cart_checkout_screen.dart';
import 'login_screen.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  Map<String, dynamic>? _user;
  List<dynamic> _orders = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final [u, o] = await Future.wait([ApiClient.instance.dio.get('/auth/me'), ApiClient.instance.dio.get('/orders')]);
    if (mounted) {
      setState(() {
        _user = u.data['data'];
        _orders = o.data['data'] ?? [];
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Account & Orders')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_user != null)
            Card(
              elevation: 0,
              color: const Color(0xFFFFF7ED),
              child: ListTile(
                title: Text(_user!['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w900)),
                subtitle: Text('Referral Code: ${_user!['referralCode']} • Points: ${_user!['rewardPoints']}'),
                trailing: TextButton(
                  onPressed: () async {
                    await ApiClient.instance.clearTokens();
                    if (!context.mounted) return;
                    Navigator.pushAndRemoveUntil(
                      context,
                      MaterialPageRoute(builder: (_) => LoginScreen(onAuthenticated: () {})),
                      (_) => false,
                    );
                  },
                  child: const Text('Logout'),
                ),
              ),
            ),
          const SizedBox(height: 16),
          const Text('Order History', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
          ..._orders.map((o) => Card(
                elevation: 0,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: const BorderSide(color: Color(0xFFE2E8F0))),
                child: ListTile(
                  title: Text('${o['restaurant']?['name']} • ₹${o['totalAmount']}', style: const TextStyle(fontWeight: FontWeight.bold)),
                  subtitle: Text('#${o['orderNumber']} • ${o['status']}'),
                  trailing: TextButton(
                    onPressed: () async {
                      await ApiClient.instance.dio.post('/orders/${o['id']}/reorder');
                      if (!context.mounted) return;
                      Navigator.push(context, MaterialPageRoute(builder: (_) => const CartCheckoutScreen()));
                    },
                    child: const Text('Reorder'),
                  ),
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => OrderTrackingScreen(orderId: o['id']))),
                ),
              )),
        ],
      ),
    );
  }
}
