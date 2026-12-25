import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/rider_providers.dart';

class RiderEarningsScreen extends ConsumerStatefulWidget {
  const RiderEarningsScreen({super.key});

  @override
  ConsumerState<RiderEarningsScreen> createState() =>
      _RiderEarningsScreenState();
}

class _RiderEarningsScreenState extends ConsumerState<RiderEarningsScreen> {
  String _range = 'weekly';

  @override
  Widget build(BuildContext context) {
    final earnAsync = ref.watch(riderEarningsProvider(_range));

    return Scaffold(
      appBar: AppBar(title: const Text('Earnings & Payouts')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          SegmentedButton<String>(
            segments: const [
              ButtonSegment(value: 'daily', label: Text('Daily')),
              ButtonSegment(value: 'weekly', label: Text('Weekly')),
              ButtonSegment(value: 'monthly', label: Text('Monthly')),
            ],
            selected: {_range},
            onSelectionChanged: (s) => setState(() => _range = s.first),
          ),
          const SizedBox(height: 14),
          earnAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Text(e.toString()),
            data: (e) => Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'ESTIMATED EARNINGS — NOT CONFIRMED PAYOUT',
                          style: TextStyle(
                            color: RiderColors.warning,
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text('Deliveries Completed: ${e.completedCount}'),
                        Text('Base Earnings: ₹${e.baseEarnings.toStringAsFixed(2)}'),
                        Text('Tips: ₹${e.tipsTotal.toStringAsFixed(2)}'),
                        Text('Incentives: ₹${e.incentivesTotal.toStringAsFixed(2)}'),
                        const Divider(height: 16),
                        Text(
                          'Estimated Total: ₹${e.estimatedTotal.toStringAsFixed(2)}',
                          style: const TextStyle(
                              fontSize: 18, fontWeight: FontWeight.w800),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                Card(
                  color: RiderColors.soft,
                  child: ListTile(
                    title: const Text('Confirmed Payouts Paid'),
                    trailing: Text(
                      '₹${e.confirmedPayoutTotal.toStringAsFixed(2)}',
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        color: RiderColors.primary,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                const Text('Settlement History',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                if (e.settlements.isEmpty)
                  const Card(
                    child: Padding(
                      padding: EdgeInsets.all(16),
                      child: Text('No confirmed settlements recorded yet.'),
                    ),
                  )
                else
                  for (final s in e.settlements)
                    Card(
                      child: ListTile(
                        title: Text('₹${s['netPayoutAmount']}'),
                        subtitle: Text(
                            '${s['periodStart'].toString().split('T').first} → ${s['periodEnd'].toString().split('T').first}'),
                        trailing: Text(s['status'].toString()),
                      ),
                    ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
