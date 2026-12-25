import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/biteroute_widgets.dart';
import '../../data/models/models.dart';
import '../../providers/app_providers.dart';

class MessDiscoveryScreen extends ConsumerWidget {
  const MessDiscoveryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final messAsync = ref.watch(messProvidersProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Mess & Tiffin Services')),
      body: messAsync.when(
        loading: () =>
            const LoadingStateView(message: 'Loading tiffin providers...'),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(messProvidersProvider),
        ),
        data: (providers) {
          if (providers.isEmpty) {
            return const EmptyStateView(
              icon: Icons.bento_outlined,
              title: 'No tiffin providers yet',
              subtitle:
                  'Approved mess, tiffin, and home-kitchen services will appear here.',
            );
          }

          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: providers.length + 1,
            separatorBuilder: (_, __) => const SizedBox(height: 14),
            itemBuilder: (context, i) {
              if (i == 0) {
                return Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: BiteRouteColors.accentSoft,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.info_outline_rounded,
                          color: BiteRouteColors.primary),
                      SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          'Discovery preview: browse daily, weekly & monthly plans and daily menus. Subscription checkout & pause/skip controls arrive in the next milestone.',
                          style: TextStyle(fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                );
              }
              final p = providers[i - 1];
              return _MessProviderCard(provider: p);
            },
          );
        },
      ),
    );
  }
}

class _MessProviderCard extends ConsumerWidget {
  const _MessProviderCard({required this.provider});
  final MessProviderModel provider;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const CircleAvatar(
                  backgroundColor: BiteRouteColors.primarySoft,
                  child: Icon(Icons.bento_rounded, color: BiteRouteColors.primary),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        provider.name,
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 16,
                        ),
                      ),
                      Text(
                        '${provider.city} • Delivers within ${provider.deliveryRadiusKm.toStringAsFixed(1)} km',
                        style: const TextStyle(
                          fontSize: 12,
                          color: BiteRouteColors.lightTextMuted,
                        ),
                      ),
                    ],
                  ),
                ),
                RatingBadge(rating: provider.avgRating),
              ],
            ),
            if (provider.description != null) ...[
              const SizedBox(height: 10),
              Text(provider.description!),
            ],
            if (provider.plans.isNotEmpty) ...[
              const SizedBox(height: 12),
              const Text(
                'Available Meal Plans',
                style: TextStyle(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 6),
              for (final plan in provider.plans)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  dense: true,
                  leading: const Icon(
                    Icons.calendar_today_rounded,
                    size: 18,
                    color: BiteRouteColors.primary,
                  ),
                  title: Text(plan.name,
                      style: const TextStyle(fontWeight: FontWeight.w600)),
                  subtitle: Text(
                    '${plan.durationType} • ${plan.durationDays} days • Up to ${plan.maxSkipMeals} skips',
                  ),
                  trailing: Text(
                    '₹${plan.price.toStringAsFixed(0)}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      color: BiteRouteColors.primary,
                      fontSize: 15,
                    ),
                  ),
                ),
            ],
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: () async {
                  final menus = await ref
                      .read(subscriptionRepoProvider)
                      .listDailyMenus(provider.id);
                  if (!context.mounted) return;
                  showModalBottomSheet(
                    context: context,
                    builder: (_) => _DailyMenusSheet(
                      providerName: provider.name,
                      menus: menus,
                    ),
                  );
                },
                child: const Text('View Daily Menus'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DailyMenusSheet extends StatelessWidget {
  const _DailyMenusSheet({required this.providerName, required this.menus});
  final String providerName;
  final List<DailyMenuPreviewModel> menus;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: menus.isEmpty
            ? const EmptyStateView(
                icon: Icons.menu_book_outlined,
                title: 'No daily menus published yet',
                subtitle: 'Check back soon for upcoming meal schedules.',
              )
            : ListView(
                shrinkWrap: true,
                children: [
                  Text(
                    '$providerName — Daily Menus',
                    style: Theme.of(context)
                        .textTheme
                        .titleMedium
                        ?.copyWith(fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 12),
                  for (final m in menus)
                    ListTile(
                      leading: VegIndicator(foodType: m.foodType),
                      title: Text('${m.menuDate} • ${m.mealSlot}: ${m.title}'),
                      subtitle: Text(m.itemsDescription),
                    ),
                ],
              ),
      ),
    );
  }
}
