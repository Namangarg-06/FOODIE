import 'package:flutter/material.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../core/api_client.dart';

class OrderTrackingScreen extends StatefulWidget {
  final String orderId;
  const OrderTrackingScreen({super.key, required this.orderId});

  @override
  State<OrderTrackingScreen> createState() => _OrderTrackingScreenState();
}

class _OrderTrackingScreenState extends State<OrderTrackingScreen> {
  Map<String, dynamic>? _order;
  io.Socket? _socket;
  String? _riderCoords;

  @override
  void initState() {
    super.initState();
    _load();
    _connectSocket();
  }

  Future<void> _load() async {
    final res = await ApiClient.instance.dio.get('/orders/${widget.orderId}');
    if (mounted) setState(() => _order = res.data['data']);
  }

  Future<void> _connectSocket() async {
    final token = await ApiClient.instance.getAccessToken();
    _socket = io.io(ApiClient.socketUrl, io.OptionBuilder().setTransports(['websocket']).setAuth({'token': token}).build());
    _socket!.onConnect((_) => _socket!.emit('order:join', widget.orderId));
    _socket!.on('order:status', (_) => _load());
    _socket!.on('rider:location', (data) {
      if (mounted) setState(() => _riderCoords = 'Live GPS: ${data['lat']}, ${data['lng']}');
    });
  }

  @override
  void dispose() {
    _socket?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_order != null ? 'Order #${_order!['orderNumber']}' : 'Live Tracking')),
      body: _order == null
          ? const Center(child: CircularProgressIndicator(color: Color(0xFFFC8019)))
          : ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Container(
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(color: const Color(0xFFFFF7ED), borderRadius: BorderRadius.circular(18)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Status: ${_order!['status']}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFFEA580C))),
                      const SizedBox(height: 6),
                      Text('Share Delivery OTP with rider: ${_order!['deliveryOtp']}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
                      if (_riderCoords != null) Text(_riderCoords!, style: const TextStyle(fontSize: 12, color: Colors.black54)),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                Text('Restaurant: ${_order!['restaurant']?['name']}', style: const TextStyle(fontWeight: FontWeight.bold)),
                Text('Total: ₹${_order!['totalAmount']} (${_order!['paymentMethod']})'),
              ],
            ),
    );
  }
}
