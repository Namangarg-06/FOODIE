import 'package:flutter/material.dart';
import '../core/api_client.dart';

class EarningsScreen extends StatefulWidget {
  const EarningsScreen({super.key});
  @override
  State<EarningsScreen> createState() => _EarningsScreenState();
}

class _EarningsScreenState extends State<EarningsScreen> {
  Map<String, dynamic>? _data;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await RiderApiClient.instance.dio.get('/delivery/earnings');
      if (mounted) setState(() => _data = res.data['data']);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final history = (_data?['history'] as List?) ?? [];
    return Scaffold(
      appBar: AppBar(title: const Text('Earnings & Trip History', style: TextStyle(fontWeight: FontWeight.bold))),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFFFACC15)))
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: const Color(0xFF18181B),
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Total Earned', style: TextStyle(color: Colors.white70, fontSize: 12)),
                      Text(
                        '₹${_data?['totalEarned'] ?? 0}',
                        style: const TextStyle(color: Color(0xFFFACC15), fontSize: 32, fontWeight: FontWeight.w900),
                      ),
                      Text(
                        '${_data?['totalTrips'] ?? 0} completed deliveries',
                        style: const TextStyle(color: Colors.white70, fontSize: 12),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                const Text('Completed Deliveries', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900)),
                const SizedBox(height: 8),
                if (history.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(24),
                    child: Center(child: Text('No completed deliveries yet.')),
                  )
                else
                  ...history.map(
                    (h) => Card(
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                        side: const BorderSide(color: Color(0xFFE4E4E7)),
                      ),
                      child: ListTile(
                        title: Text(
                          '#${h['order']?['orderNumber'] ?? ''}',
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                        subtitle: Text(
                          'Payment: ${h['order']?['paymentMethod'] ?? ''} • Order ₹${h['order']?['totalAmount'] ?? 0}',
                        ),
                        trailing: Text(
                          '+₹${h['payout']}',
                          style: const TextStyle(color: Color(0xFF18181B), fontWeight: FontWeight.w900),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
    );
  }
}
