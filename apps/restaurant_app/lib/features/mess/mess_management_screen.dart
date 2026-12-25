import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/partner_widgets.dart';
import '../../providers/partner_providers.dart';

class MessManagementScreen extends ConsumerWidget {
  const MessManagementScreen({super.key});

  Future<void> _showCreateProvider(BuildContext context, WidgetRef ref) async {
    final nameCtrl = TextEditingController();
    final cityCtrl = TextEditingController();
    final addrCtrl = TextEditingController();
    final capCtrl = TextEditingController(text: '50');

    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Register Mess / Tiffin Service'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Service Name')),
              const SizedBox(height: 8),
              TextField(controller: addrCtrl, decoration: const InputDecoration(labelText: 'Kitchen Address')),
              const SizedBox(height: 8),
              TextField(controller: cityCtrl, decoration: const InputDecoration(labelText: 'City')),
              const SizedBox(height: 8),
              TextField(
                controller: capCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Subscription Capacity'),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              try {
                await ref.read(partnerApiProvider).post(
                  '/partner/mess-providers',
                  data: {
                    'name': nameCtrl.text.trim(),
                    'addressLine': addrCtrl.text.trim(),
                    'city': cityCtrl.text.trim(),
                    'state': 'Karnataka',
                    'postalCode': '560001',
                    'latitude': 12.9716,
                    'longitude': 77.5946,
                    'subscriptionCapacity': int.tryParse(capCtrl.text) ?? 50,
                  },
                );
                ref.invalidate(partnerMessProvider);
                if (ctx.mounted) Navigator.pop(ctx);
              } on PartnerApiException catch (e) {
                if (ctx.mounted) {
                  ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(content: Text(e.message)));
                }
              }
            },
            child: const Text('Create (Pending)'),
          ),
        ],
      ),
    );
  }

  Future<void> _showPublishDailyMenu(
    BuildContext context,
    WidgetRef ref,
    String providerId,
  ) async {
    final dateCtrl = TextEditingController(
      text: DateTime.now().add(const Duration(days: 1)).toIso8601String().split('T').first,
    );
    final titleCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String slot = 'LUNCH';

    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Publish Daily Menu'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: dateCtrl, decoration: const InputDecoration(labelText: 'Date (YYYY-MM-DD)')),
              const SizedBox(height: 8),
              DropdownButtonFormField<String>(
                value: slot,
                items: const ['BREAKFAST', 'LUNCH', 'DINNER']
                    .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                    .toList(),
                onChanged: (v) => slot = v ?? 'LUNCH',
              ),
              const SizedBox(height: 8),
              TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Menu Title')),
              const SizedBox(height: 8),
              TextField(controller: descCtrl, decoration: const InputDecoration(labelText: 'Items Included')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              await ref.read(partnerApiProvider).post(
                '/partner/mess-providers/$providerId/daily-menus',
                data: {
                  'menuDate': dateCtrl.text.trim(),
                  'mealSlot': slot,
                  'title': titleCtrl.text.trim(),
                  'itemsDescription': descCtrl.text.trim(),
                  'foodType': 'VEG',
                  'isPublished': true,
                },
              );
              if (ctx.mounted) {
                Navigator.pop(ctx);
                ScaffoldMessenger.of(ctx).showSnackBar(
                  const SnackBar(content: Text('Daily menu published!')),
                );
              }
            },
            child: const Text('Publish'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final messAsync = ref.watch(partnerMessProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Mess & Tiffin Management'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add_rounded),
            onPressed: () => _showCreateProvider(context, ref),
          ),
        ],
      ),
      body: messAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => SimpleErrorView(message: e.toString()),
        data: (providers) {
          if (providers.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text('Add your mess, tiffin, or home kitchen to offer weekly & monthly plans.'),
                    const SizedBox(height: 14),
                    ElevatedButton(
                      onPressed: () => _showCreateProvider(context, ref),
                      child: const Text('Add Mess / Tiffin Service'),
                    ),
                  ],
                ),
              ),
            );
          }

          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: providers.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (_, i) {
              final p = providers[i];
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              p.name,
                              style: const TextStyle(
                                  fontWeight: FontWeight.w800, fontSize: 16),
                            ),
                          ),
                          ApprovalStatusChip(status: p.approvalStatus),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '${p.city} • Capacity: ${p.subscriptionCapacity} subscribers',
                      ),
                      Text(
                        'Meal plans: ${p.mealPlans.length} • Subscription plans: ${p.subscriptionPlans.length}',
                      ),
                      const SizedBox(height: 10),
                      ElevatedButton.icon(
                        onPressed: () => _showPublishDailyMenu(context, ref, p.id),
                        icon: const Icon(Icons.menu_book_rounded),
                        label: const Text('Publish Daily Menu'),
                      ),
                    ],
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
