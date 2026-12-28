import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'package:url_launcher/url_launcher.dart';
import '../core/api_client.dart';
import 'earnings_screen.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});
  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  Map<String, dynamic>? _profile;
  Map<String, dynamic>? _active;
  List<dynamic> _offers = [];
  Map<String, dynamic>? _earnings;
  final _otpCtrl = TextEditingController();
  io.Socket? _socket;
  String? _msg;

  @override
  void initState() {
    super.initState();
    _load();
    _connectSocket();
  }

  Future<void> _connectSocket() async {
    final token = await RiderApiClient.instance.getAccessToken();
    _socket = io.io(RiderApiClient.socketUrl, io.OptionBuilder().setTransports(['websocket']).setAuth({'token': token}).build());
  }

  Future<void> _load() async {
    final [p, a, o, e] = await Future.wait([
      RiderApiClient.instance.dio.get('/delivery/me'),
      RiderApiClient.instance.dio.get('/delivery/active'),
      RiderApiClient.instance.dio.get('/delivery/offers'),
      RiderApiClient.instance.dio.get('/delivery/earnings'),
    ]);
    if (mounted) {
      setState(() {
        _profile = p.data['data'];
        _active = a.data['data'];
        _offers = o.data['data'] ?? [];
        _earnings = e.data['data'];
      });
    }
  }

  Future<void> _toggleOnline() async {
    final next = !(_profile?['isOnline'] == true);
    await RiderApiClient.instance.dio.patch('/delivery/me', data: {'isOnline': next});
    await _load();
  }

  Future<void> _sendLiveGps(String orderId) async {
    LocationPermission perm = await Geolocator.checkPermission();
    if (perm == LocationPermission.denied) perm = await Geolocator.requestPermission();
    if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) {
      setState(() => _msg = 'GPS permission denied.');
      return;
    }
    final pos = await Geolocator.getCurrentPosition();
    _socket?.emit('rider:location', {'orderId': orderId, 'lat': pos.latitude, 'lng': pos.longitude});
    setState(() => _msg = 'Live GPS sent: ${pos.latitude.toStringAsFixed(4)}, ${pos.longitude.toStringAsFixed(4)}');
  }

  Future<void> _openMaps(dynamic lat, dynamic lng) async {
    final uri = Uri.parse('https://www.google.com/maps/dir/?api=1&destination=$lat,$lng');
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  void dispose() {
    _socket?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final online = _profile?['isOnline'] == true;
    return Scaffold(
      appBar: AppBar(
        title: const Text('DINE FAST Rider', style: TextStyle(fontWeight: FontWeight.w900)),
        actions: [
          Switch(value: online, activeColor: const Color(0xFFFC8019), onChanged: (_) => _toggleOnline()),
          IconButton(
            icon: const Icon(Icons.account_balance_wallet_outlined),
            tooltip: 'Earnings & History',
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const EarningsScreen())),
          ),
          IconButton(icon: const Icon(Icons.refresh), onPressed: _load),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: const Color(0xFF0F172A), borderRadius: BorderRadius.circular(18)),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(online ? '● ONLINE' : '○ OFFLINE', style: TextStyle(color: online ? Colors.greenAccent : Colors.white70, fontWeight: FontWeight.bold)),
                Text('Earnings: ₹${_earnings?['totalEarned'] ?? 0} (${_earnings?['totalTrips'] ?? 0} trips)', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
              ],
            ),
          ),
          if (_msg != null) Padding(padding: const EdgeInsets.only(top: 10), child: Text(_msg!, style: const TextStyle(color: Color(0xFFEA580C), fontWeight: FontWeight.bold))),
          const SizedBox(height: 16),
          if (_active != null) ...[
            Card(
              color: const Color(0xFFFFF7ED),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text('Active Delivery #${_active!['order']['orderNumber']}', style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16)),
                    Text('Status: ${_active!['status']}'),
                    Text('Pickup: ${_active!['order']['restaurant']['name']}'),
                    Text('Payment: ${_active!['order']['paymentMethod']} • ₹${_active!['order']['totalAmount']}'),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () => _openMaps(_active!['order']['restaurant']['lat'], _active!['order']['restaurant']['lng']),
                            child: const Text('Navigate (Maps)'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () => _sendLiveGps(_active!['order']['id']),
                            child: const Text('Send GPS Ping'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    TextField(controller: _otpCtrl, keyboardType: TextInputType.number, maxLength: 4, decoration: InputDecoration(labelText: _active!['status'] == 'ASSIGNED' ? '4-Digit Pickup OTP' : '4-Digit Delivery OTP', border: const OutlineInputBorder())),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFC8019), foregroundColor: Colors.white),
                      onPressed: () async {
                        final path = _active!['status'] == 'ASSIGNED'
                            ? '/delivery/orders/${_active!['order']['id']}/pickup'
                            : '/delivery/orders/${_active!['order']['id']}/deliver';
                        await RiderApiClient.instance.dio.post(path, data: {'otp': _otpCtrl.text.trim()});
                        _otpCtrl.clear();
                        await _load();
                      },
                      child: Text(_active!['status'] == 'ASSIGNED' ? 'Verify Pickup OTP' : 'Verify Delivery OTP'),
                    ),
                  ],
                ),
              ),
            ),
          ] else ...[
            Text('Ready Offers (${_offers.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
            const SizedBox(height: 8),
            if (_offers.isEmpty)
              const Padding(padding: EdgeInsets.all(24), child: Center(child: Text('No ready-for-pickup offers yet.')))
            else
              ..._offers.map((o) => Card(
                    child: ListTile(
                      title: Text('#${o['orderNumber']} — ${o['restaurant']['name']}'),
                      subtitle: Text('Payout ₹${o['riderEarning']} • ${o['restaurant']['area']}'),
                      trailing: ElevatedButton(
                        style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFC8019), foregroundColor: Colors.white),
                        onPressed: () async {
                          await RiderApiClient.instance.dio.post('/delivery/offers/${o['id']}/accept');
                          await _load();
                        },
                        child: const Text('Accept'),
                      ),
                    ),
                  )),
          ],
        ],
      ),
    );
  }
}
