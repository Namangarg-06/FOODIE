import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/partner_widgets.dart';
import '../../providers/partner_providers.dart';

class ReportsScreen extends ConsumerStatefulWidget {
  const ReportsScreen({super.key});

  @override
  ConsumerState<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends ConsumerState<ReportsScreen> {
  String _range = 'weekly';

  @override
  Widget build(BuildContext context) {
    final reportAsync = ref.watch(salesReportProvider(_range));
    final payoutsAsync = ref.watch(partnerPayoutsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Sales Reports & Payouts')),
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
          reportAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => SimpleErrorView(message: e.toString()),
            data: (report) => Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.info_outline_rounded,
                            color: PartnerColors.warning, size: 18),
                        SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            'ESTIMATED EARNINGS — NOT CONFIRMED PAYOUT',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: PartnerColors.warning,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text('Gross Sales: ₹${report.grossSales.toStringAsFixed(2)}'),
                    Text(
                      'Estimated Commission: -₹${report.estimatedCommission.toStringAsFixed(2)}',
                    ),
                    const Divider(height: 18),
                    Text(
                      'Estimated Net: ₹${report.estimatedNetAfterCommission.toStringAsFixed(2)}',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 17,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      report.note,
                      style: const TextStyle(fontSize: 12, color: PartnerColors.muted),
                    ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 20),
          const Text(
            'Confirmed Payout Settlements',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 8),
          payoutsAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => SimpleErrorView(message: e.toString()),
            data: (settlements) {
              if (settlements.isEmpty) {
                return const Card(
                  child: Padding(
                    padding: EdgeInsets.all(18),
                    child: Text(
                      'No confirmed payouts have been settled yet. Only verified bank transfers appear here.',
                      style: TextStyle(color: PartnerColors.muted),
                    ),
                  ),
                );
              }
              return Column(
                children: settlements
                    .map(
                      (s) => Card(
                        margin: const EdgeInsets.only(bottom: 10),
                        child: ListTile(
                          title: Text(
                            '₹${s.netPayoutAmount.toStringAsFixed(2)}',
                            style: const TextStyle(fontWeight: FontWeight.w800),
                          ),
                          subtitle: Text('${s.periodStart} to ${s.periodEnd}'),
                          trailing: ApprovalStatusChip(status: s.status),
                        ),
                      ),
                    )
                    .toList(),
              );
            },
          ),
        ],
      ),
    );
  }
}
