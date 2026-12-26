import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/partner_widgets.dart';
import '../../providers/partner_providers.dart';

class PartnerDashboardScreen extends ConsumerWidget {
  const PartnerDashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashAsync = ref.watch(partnerDashboardProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Partner Dashboard'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(partnerDashboardProvider),
          ),
        ],
      ),
      body: dashAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => SimpleErrorView(
          message: e.toString(),
          onRetry: () => ref.invalidate(partnerDashboardProvider),
        ),
        data: (d) => ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Card(
              color: PartnerColors.primary,
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Row(
                  children: [
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Business Approval Status',
                            style: TextStyle(color: Colors.white70, fontSize: 12),
                          ),
                          SizedBox(height: 4),
                          Text(
                            'Keep KYC documents updated for smooth payouts',
                            style: TextStyle(color: Colors.white, fontSize: 13),
                          ),
                        ],
                      ),
                    ),
                    ApprovalStatusChip(status: d.approvalStatus),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),
            LayoutBuilder(
              builder: (context, constraints) {
                final cols = constraints.maxWidth >= 900
                    ? 4
                    : constraints.maxWidth >= 600
                        ? 3
                        : 2;
                return GridView.count(
                  crossAxisCount: cols,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  crossAxisSpacing: 10,
                  mainAxisSpacing: 10,
                  childAspectRatio: 1.35,
                  children: [
                StatCard(
                  label: "Today's Orders",
                  value: '${d.todayOrders}',
                  icon: Icons.today_rounded,
                ),
                StatCard(
                  label: 'Pending Orders',
                  value: '${d.pendingOrders}',
                  icon: Icons.pending_actions_rounded,
                ),
                StatCard(
                  label: 'Completed',
                  value: '${d.completedOrders}',
                  icon: Icons.check_circle_outline_rounded,
                ),
                StatCard(
                  label: 'Cancelled',
                  value: '${d.cancelledOrders}',
                  icon: Icons.cancel_outlined,
                ),
                StatCard(
                  label: 'Estimated Sales',
                  value: '₹${d.estimatedGrossSales.toStringAsFixed(0)}',
                  icon: Icons.trending_up_rounded,
                  subtitle: 'Estimate only',
                ),
                StatCard(
                  label: 'Confirmed Payouts',
                  value: '₹${d.confirmedPayoutTotal.toStringAsFixed(0)}',
                  icon: Icons.account_balance_wallet_outlined,
                  subtitle: 'Settled only',
                ),
                StatCard(
                  label: 'Avg Order Value',
                  value: '₹${d.averageOrderValue.toStringAsFixed(0)}',
                  icon: Icons.receipt_long_rounded,
                ),
                StatCard(
                  label: 'Rating',
                  value: d.avgRating > 0 ? d.avgRating.toStringAsFixed(1) : 'New',
                  icon: Icons.star_rounded,
                ),
                  ],
                );
              },
            ),
            const SizedBox(height: 18),
            const Text(
              'Quick Management',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                _QuickBtn(
                  icon: Icons.receipt_long_rounded,
                  label: 'Orders',
                  onTap: () => context.push('/orders'),
                ),
                _QuickBtn(
                  icon: Icons.restaurant_menu_rounded,
                  label: 'Menu & Outlets',
                  onTap: () => context.push('/menu'),
                ),
                _QuickBtn(
                  icon: Icons.bento_rounded,
                  label: 'Mess & Tiffin',
                  onTap: () => context.push('/mess'),
                ),
                _QuickBtn(
                  icon: Icons.bar_chart_rounded,
                  label: 'Reports & Payouts',
                  onTap: () => context.push('/reports'),
                ),
                _QuickBtn(
                  icon: Icons.reviews_outlined,
                  label: 'Reviews & Insights',
                  onTap: () => context.push('/reviews'),
                ),
                _QuickBtn(
                  icon: Icons.person_outline_rounded,
                  label: 'Profile & KYC',
                  onTap: () => context.push('/profile'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _QuickBtn extends StatelessWidget {
  const _QuickBtn({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 165,
      child: Card(
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                Icon(icon, color: PartnerColors.primary),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    label,
                    style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
