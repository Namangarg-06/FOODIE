import 'dart:async';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'package:url_launcher/url_launcher.dart';
import '../core/api_client.dart';
import 'earnings_screen.dart';

class DashboardScreen extends StatefulWidget {
  final VoidCallback? onLogout;
  const DashboardScreen({super.key, this.onLogout});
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
  StreamSubscription<Position>? _gpsSub;
  bool _trackingLive = false;
  bool _busy = false;
  String? _msg;
  String? _lastCoords;

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    await _connectSocket();
    await _load();
  }

  Future<void> _connectSocket() async {
    final token = await RiderApiClient.instance.getAccessToken();
    if (token == null || token.isEmpty) return;
    _socket = io.io(
      RiderApiClient.socketUrl,
      io.OptionBuilder()
          .setTransports(['websocket'])
          .setAuth({'token': token})
          .enableAutoConnect()
          .build(),
    );
  }

  Future<void> _load() async {
    try {
      final [p, a, o, e] = await Future.wait([
        RiderApiClient.instance.dio.get('/delivery/me'),
        RiderApiClient.instance.dio.get('/delivery/active'),
        RiderApiClient.instance.dio.get('/delivery/offers'),
        RiderApiClient.instance.dio.get('/delivery/earnings'),
      ]);
      if (!mounted) return;
      setState(() {
        _profile = p.data['data'];
        _active = a.data['data'];
        _offers = o.data['data'] ?? [];
        _earnings = e.data['data'];
      });
      // Automatically stop GPS stream if no active order remains
      if (_active == null && _trackingLive) {
        await _stopLiveGps();
      }
    } catch (err) {
      if (mounted) {
        setState(() => _msg = 'Could not reach server. Retrying soon or tap refresh.');
      }
    }
  }

  Future<void> _toggleOnline() async {
    final next = !(_profile?['isOnline'] == true);
    await RiderApiClient.instance.dio.patch('/delivery/me', data: {'isOnline': next});
    await _load();
  }

  Future<void> _toggleLiveGps(String orderId) async {
    if (_trackingLive) {
      await _stopLiveGps();
      return;
    }
    final enabled = await Geolocator.isLocationServiceEnabled();
    if (!enabled) {
      setState(() => _msg = 'Turn ON phone GPS / Location Services first.');
      return;
    }
    LocationPermission perm = await Geolocator.checkPermission();
    if (perm == LocationPermission.denied) {
      perm = await Geolocator.requestPermission();
    }
    if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) {
      setState(() => _msg = 'Location permission denied. Allow GPS in phone Settings.');
      return;
    }

    // Immediate first fix so customer map updates right away
    final first = await Geolocator.getCurrentPosition(desiredAccuracy: LocationAccuracy.high);
    _emitCoords(orderId, first);

    _gpsSub = Geolocator.getPositionStream(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 10,
      ),
    ).listen((pos) {
      _emitCoords(orderId, pos);
    });

    if (mounted) {
      setState(() {
        _trackingLive = true;
        _msg = 'Live GPS streaming ON — customer can track you live!';
      });
    }
  }

  void _emitCoords(String orderId, Position pos) {
    _socket?.emit('rider:location', {
      'orderId': orderId,
      'lat': pos.latitude,
      'lng': pos.longitude,
    });
    if (mounted) {
      setState(() {
        _lastCoords = '${pos.latitude.toStringAsFixed(5)}, ${pos.longitude.toStringAsFixed(5)}';
      });
    }
  }

  Future<void> _stopLiveGps() async {
    await _gpsSub?.cancel();
    _gpsSub = null;
    if (mounted) {
      setState(() {
        _trackingLive = false;
        _msg = 'Live GPS stopped.';
      });
    }
  }

  Future<void> _openMaps(dynamic lat, dynamic lng, String fallbackQuery) async {
    final uri = (lat != null && lng != null)
        ? Uri.parse('https://www.google.com/maps/dir/?api=1&destination=$lat,$lng')
        : Uri.parse('https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(fallbackQuery)}');
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  Future<void> _submitOtp() async {
    if (_active == null) return;
    final code = _otpCtrl.text.trim();
    if (code.length != 4) {
      setState(() => _msg = 'Enter valid 4-digit OTP.');
      return;
    }
    setState(() {
      _busy = true;
      _msg = null;
    });
    try {
      final isPickup = _active!['status'] == 'ASSIGNED';
      final path = isPickup
          ? '/delivery/orders/${_active!['order']['id']}/pickup'
          : '/delivery/orders/${_active!['order']['id']}/deliver';
      await RiderApiClient.instance.dio.post(path, data: {'otp': code});
      _otpCtrl.clear();
      if (!isPickup) {
        await _stopLiveGps();
      }
      await _load();
      if (mounted) {
        setState(() => _msg = isPickup ? 'Pickup verified! Out for delivery.' : 'Order delivered successfully!');
      }
    } catch (_) {
      if (mounted) setState(() => _msg = 'Invalid OTP. Please verify and try again.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _logout() async {
    await _stopLiveGps();
    await RiderApiClient.instance.clearTokens();
    widget.onLogout?.call();
  }

  @override
  void dispose() {
    _gpsSub?.cancel();
    _otpCtrl.dispose();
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
          Switch(
            value: online,
            activeColor: const Color(0xFFFACC15),
            onChanged: (_) => _toggleOnline(),
          ),
          IconButton(
            icon: const Icon(Icons.account_balance_wallet_outlined),
            tooltip: 'Earnings & History',
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const EarningsScreen())),
          ),
          IconButton(icon: const Icon(Icons.refresh), onPressed: _load),
          IconButton(icon: const Icon(Icons.logout), onPressed: _logout),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFF18181B),
                borderRadius: BorderRadius.circular(18),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    online ? '● ONLINE' : '○ OFFLINE',
                    style: TextStyle(
                      color: online ? const Color(0xFF4ADE80) : Colors.white70,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  Text(
                    '₹${_earnings?['totalEarned'] ?? 0} • ${_earnings?['totalTrips'] ?? 0} trips',
                    style: const TextStyle(color: Color(0xFFFACC15), fontWeight: FontWeight.w900),
                  ),
                ],
              ),
            ),
            if (_msg != null)
              Container(
                margin: const EdgeInsets.only(top: 10),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF9C3),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFFACC15)),
                ),
                child: Text(_msg!, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
              ),
            const SizedBox(height: 16),
            if (_active != null) ...[
              _buildActiveOrderCard(),
            ] else ...[
              Text('Ready Offers (${_offers.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
              const SizedBox(height: 8),
              if (_offers.isEmpty)
                Container(
                  padding: const EdgeInsets.all(28),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: const Color(0xFFE4E4E7)),
                  ),
                  child: const Column(
                    children: [
                      Icon(Icons.two_wheeler, size: 40, color: Colors.black38),
                      SizedBox(height: 8),
                      Text('No ready-for-pickup offers right now.', style: TextStyle(fontWeight: FontWeight.bold)),
                      SizedBox(height: 4),
                      Text('Pull down to refresh anytime.', style: TextStyle(color: Colors.black54, fontSize: 12)),
                    ],
                  ),
                )
              else
                ..._offers.map(
                  (o) => Card(
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                      side: const BorderSide(color: Color(0xFFE4E4E7)),
                    ),
                    child: ListTile(
                      title: Text(
                        '#${o['orderNumber']} — ${o['restaurant']['name']}',
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                      subtitle: Text('Payout ₹${o['riderEarning']} • ${o['restaurant']['area']}'),
                      trailing: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFFFACC15),
                          foregroundColor: const Color(0xFF18181B),
                        ),
                        onPressed: () async {
                          await RiderApiClient.instance.dio.post('/delivery/offers/${o['id']}/accept');
                          await _load();
                          if (_active != null) {
                            await _toggleLiveGps(_active!['order']['id']);
                          }
                        },
                        child: const Text('Accept', style: TextStyle(fontWeight: FontWeight.w900)),
                      ),
                    ),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildActiveOrderCard() {
    final order = _active!['order'];
    final isPickup = _active!['status'] == 'ASSIGNED';
    final rest = order['restaurant'];
    final addr = order['address'];

    return Card(
      color: Colors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: const BorderSide(color: Color(0xFFFACC15), width: 2),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Order #${order['orderNumber']}',
                  style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: _trackingLive ? const Color(0xFFDCFCE7) : const Color(0xFFF4F4F5),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    _trackingLive ? '● LIVE GPS ON' : 'GPS PAUSED',
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      color: _trackingLive ? const Color(0xFF166534) : Colors.black54,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              isPickup ? 'Step 1: Go to Restaurant & Pickup' : 'Step 2: Deliver to Customer',
              style: const TextStyle(fontWeight: FontWeight.w800, color: Color(0xFF18181B)),
            ),
            Text('Pickup: ${rest['name']} (${rest['area']})'),
            if (addr != null) Text('Drop: ${addr['addressLine'] ?? ''}, ${addr['area'] ?? ''}'),
            Text('Payment: ${order['paymentMethod']} • ₹${order['totalAmount']}'),
            if (_lastCoords != null)
              Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Text(
                  'Last GPS shared: $_lastCoords',
                  style: const TextStyle(fontSize: 11, color: Colors.black54, fontFamily: 'monospace'),
                ),
              ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => isPickup
                        ? _openMaps(rest['lat'], rest['lng'], '${rest['name']} ${rest['area']}')
                        : _openMaps(addr?['lat'], addr?['lng'], '${addr?['addressLine'] ?? ''} ${addr?['area'] ?? ''}'),
                    icon: const Icon(Icons.navigation_outlined, size: 18),
                    label: Text(isPickup ? 'Maps (Pickup)' : 'Maps (Drop)'),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _trackingLive ? const Color(0xFF18181B) : const Color(0xFF16A34A),
                      foregroundColor: Colors.white,
                    ),
                    onPressed: () => _toggleLiveGps(order['id']),
                    icon: Icon(_trackingLive ? Icons.gps_off : Icons.gps_fixed, size: 18),
                    label: Text(_trackingLive ? 'Stop GPS' : 'Start Live GPS'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _otpCtrl,
              keyboardType: TextInputType.number,
              maxLength: 4,
              decoration: InputDecoration(
                labelText: isPickup ? '4-Digit Pickup OTP' : '4-Digit Delivery OTP',
                border: const OutlineInputBorder(),
              ),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFFFACC15),
                foregroundColor: const Color(0xFF18181B),
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              onPressed: _busy ? null : _submitOtp,
              child: Text(
                isPickup ? 'Verify Pickup OTP' : 'Verify Delivery OTP',
                style: const TextStyle(fontWeight: FontWeight.w900),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
