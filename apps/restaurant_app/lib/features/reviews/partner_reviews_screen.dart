import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/partner_widgets.dart';
import '../../providers/partner_providers.dart';

class PartnerReviewsScreen extends ConsumerStatefulWidget {
  const PartnerReviewsScreen({super.key});

  @override
  ConsumerState<PartnerReviewsScreen> createState() =>
      _PartnerReviewsScreenState();
}

class _PartnerReviewsScreenState extends ConsumerState<PartnerReviewsScreen> {
  String? _selectedRestaurantId;
  List<Map<String, dynamic>> _reviews = [];
  Map<String, dynamic>? _insights;
  bool _loading = false;
  String? _error;

  Future<void> _loadFor(String restaurantId) async {
    setState(() {
      _selectedRestaurantId = restaurantId;
      _loading = true;
      _error = null;
    });
    try {
      final api = ref.read(partnerApiProvider);
      final reviewsRaw =
          await api.get('/reviews/restaurant/$restaurantId') as List<dynamic>;
      final insightsRaw =
          await api.get('/intelligence/restaurants/$restaurantId/insights')
              as Map<String, dynamic>;
      _reviews = reviewsRaw.cast<Map<String, dynamic>>();
      _insights = insightsRaw;
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _replyDialog(String reviewId) async {
    final ctrl = TextEditingController();
    final sent = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Reply to Customer Review'),
        content: TextField(
          controller: ctrl,
          maxLines: 3,
          decoration: const InputDecoration(
            hintText: 'Write a polite response (cannot delete reviews)',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () async {
              try {
                await ref.read(partnerApiProvider).post(
                  '/reviews/$reviewId/reply',
                  data: {'reply': ctrl.text.trim()},
                );
                if (ctx.mounted) Navigator.pop(ctx, true);
              } on PartnerApiException catch (e) {
                if (ctx.mounted) {
                  ScaffoldMessenger.of(ctx)
                      .showSnackBar(SnackBar(content: Text(e.message)));
                }
              }
            },
            child: const Text('Post Reply'),
          ),
        ],
      ),
    );
    if (sent == true && _selectedRestaurantId != null) {
      _loadFor(_selectedRestaurantId!);
    }
  }

  @override
  Widget build(BuildContext context) {
    final restaurantsAsync = ref.watch(partnerRestaurantsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Reviews & Insights')),
      body: restaurantsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => SimpleErrorView(message: e.toString()),
        data: (restaurants) {
          if (restaurants.isEmpty) {
            return const Center(
              child: Text('Add a restaurant first to see reviews and insights.'),
            );
          }

          final activeId = _selectedRestaurantId ?? restaurants.first.id;
          if (_selectedRestaurantId == null && !_loading && _insights == null) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) _loadFor(activeId);
            });
          }

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              DropdownButtonFormField<String>(
                value: activeId,
                decoration: const InputDecoration(labelText: 'Select Restaurant'),
                items: restaurants
                    .map((r) => DropdownMenuItem(value: r.id, child: Text(r.name)))
                    .toList(),
                onChanged: (v) {
                  if (v != null) _loadFor(v);
                },
              ),
              const SizedBox(height: 14),
              if (_loading) const Center(child: CircularProgressIndicator()),
              if (_error != null) SimpleErrorView(message: _error!),
              if (!_loading && _insights != null) ...[
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Live Performance Insights',
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Delivered Orders: ${_insights!['totalDeliveredOrders'] ?? 0} • Repeat Customers: ${_insights!['repeatCustomers'] ?? 0}',
                        ),
                        const SizedBox(height: 8),
                        for (final item
                            in (_insights!['bestSellers'] as List? ?? []))
                          Text(
                            '• Top item: ${item['name']} (${item['quantitySold']} sold)',
                            style: const TextStyle(fontSize: 13),
                          ),
                        const SizedBox(height: 6),
                        for (final rec
                            in (_insights!['recommendations'] as List? ?? []))
                          Text(
                            'Tip: $rec',
                            style: const TextStyle(
                              fontSize: 12,
                              color: PartnerColors.primary,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                const Text(
                  'Customer Reviews',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                ),
                const SizedBox(height: 8),
                if (_reviews.isEmpty)
                  const Card(
                    child: Padding(
                      padding: EdgeInsets.all(16),
                      child: Text('No customer reviews yet.'),
                    ),
                  )
                else
                  for (final rev in _reviews)
                    Card(
                      margin: const EdgeInsets.only(bottom: 10),
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                const Icon(Icons.star_rounded,
                                    color: Colors.amber, size: 18),
                                const SizedBox(width: 4),
                                Text(
                                  '${rev['restaurantRating'] ?? '-'}/5',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800),
                                ),
                              ],
                            ),
                            if ((rev['comment'] as String?)?.isNotEmpty == true)
                              Padding(
                                padding: const EdgeInsets.only(top: 4),
                                child: Text('${rev['comment']}'),
                              ),
                            if ((rev['partnerReply'] as String?)?.isNotEmpty ==
                                true)
                              Padding(
                                padding: const EdgeInsets.only(top: 6),
                                child: Text(
                                  'Your reply: ${rev['partnerReply']}',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: PartnerColors.primary,
                                  ),
                                ),
                              )
                            else
                              Align(
                                alignment: Alignment.centerRight,
                                child: TextButton(
                                  onPressed: () =>
                                      _replyDialog(rev['id'] as String),
                                  child: const Text('Reply'),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
              ],
            ],
          );
        },
      ),
    );
  }
}
