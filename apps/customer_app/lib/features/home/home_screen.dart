import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/biteroute_widgets.dart';
import '../../data/models/models.dart';
import '../../providers/app_providers.dart';

class HomeShell extends ConsumerStatefulWidget {
  const HomeShell({super.key, this.initialIndex = 0});
  final int initialIndex;

  @override
  ConsumerState<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends ConsumerState<HomeShell> {
  late int _index = widget.initialIndex;

  @override
  Widget build(BuildContext context) {
    final cartCount =
        ref.watch(cartProvider).valueOrNull?.totalItemCount ?? 0;

    return Scaffold(
      body: IndexedStack(
        index: _index,
        children: const [
          HomeTab(),
          _EmbeddedRouteTab(route: '/search'),
          _EmbeddedRouteTab(route: '/tiffins'),
          _EmbeddedRouteTab(route: '/orders'),
          _EmbeddedRouteTab(route: '/profile'),
        ],
      ),
      floatingActionButton: cartCount > 0
          ? FloatingActionButton.extended(
              onPressed: () => context.push('/cart'),
              backgroundColor: BiteRouteColors.primary,
              foregroundColor: Colors.white,
              icon: const Icon(Icons.shopping_bag_rounded),
              label: Text('Cart ($cartCount)'),
            )
          : null,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) {
          if (i == 0) {
            setState(() => _index = 0);
          } else if (i == 1) {
            context.push('/search');
          } else if (i == 2) {
            context.push('/tiffins');
          } else if (i == 3) {
            context.push('/orders');
          } else if (i == 4) {
            context.push('/profile');
          }
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home_rounded),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.search_rounded),
            label: 'Search',
          ),
          NavigationDestination(
            icon: Icon(Icons.bento_outlined),
            selectedIcon: Icon(Icons.bento_rounded),
            label: 'Tiffins',
          ),
          NavigationDestination(
            icon: Icon(Icons.receipt_long_outlined),
            selectedIcon: Icon(Icons.receipt_long_rounded),
            label: 'Orders',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline_rounded),
            selectedIcon: Icon(Icons.person_rounded),
            label: 'Profile',
          ),
        ],
      ),
    );
  }
}

class _EmbeddedRouteTab extends StatelessWidget {
  const _EmbeddedRouteTab({required this.route});
  final String route;

  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}

class HomeTab extends ConsumerWidget {
  const HomeTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final restaurantsAsync = ref.watch(restaurantsProvider);
    final categoriesAsync = ref.watch(categoriesProvider);
    final messAsync = ref.watch(messProvidersProvider);
    final ordersAsync = ref.watch(ordersProvider);
    final addressesAsync = ref.watch(addressesProvider);

    final addresses = addressesAsync.valueOrNull ?? [];
    final defaultMatches = addresses.where((a) => a.isDefault);
    final activeAddress = defaultMatches.isNotEmpty
        ? defaultMatches.first
        : (addresses.isNotEmpty ? addresses.first : null);

    return SafeArea(
      child: RefreshIndicator(
        color: BiteRouteColors.primary,
        onRefresh: () async {
          ref.invalidate(restaurantsProvider);
          ref.invalidate(categoriesProvider);
          ref.invalidate(messProvidersProvider);
          ref.invalidate(ordersProvider);
        },
        child: CustomScrollView(
          slivers: [
            // Location header + Cart icon
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                child: Row(
                  children: [
                    const Icon(
                      Icons.location_on_rounded,
                      color: BiteRouteColors.primary,
                      size: 24,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: InkWell(
                        onTap: () => context.push('/addresses'),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              activeAddress?.label ?? 'Set Delivery Location',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 15,
                              ),
                            ),
                            Text(
                              activeAddress?.shortAddress ??
                                  'Tap to select or add an address',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                color: BiteRouteColors.lightTextMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    IconButton(
                      onPressed: () => context.push('/cart'),
                      icon: const Icon(Icons.shopping_bag_outlined),
                    ),
                  ],
                ),
              ),
            ),

            // Search bar trigger
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: InkWell(
                  onTap: () => context.push('/search'),
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 14,
                    ),
                    decoration: BoxDecoration(
                      color: Theme.of(context).colorScheme.surfaceContainerHighest
                          .withOpacity(0.5),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: BiteRouteColors.lightBorder),
                    ),
                    child: const Row(
                      children: [
                        Icon(Icons.search_rounded, color: BiteRouteColors.primary),
                        SizedBox(width: 10),
                        Text(
                          'Search dishes, restaurants, or tiffins...',
                          style: TextStyle(color: BiteRouteColors.lightTextMuted),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),

            // Promo Banner
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                child: InkWell(
                  onTap: () => context.push('/coupons'),
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [BiteRouteColors.primary, Color(0xFF159A7E)],
                      ),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: const Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'FRESH OFFERS',
                                style: TextStyle(
                                  color: BiteRouteColors.accent,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 1.1,
                                ),
                              ),
                              SizedBox(height: 6),
                              Text(
                                'View coupons & daily deals',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 19,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              SizedBox(height: 4),
                              Text(
                                'Free delivery on orders ₹499+',
                                style: TextStyle(
                                  color: Colors.white70,
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Icon(
                          Icons.local_offer_rounded,
                          color: BiteRouteColors.accent,
                          size: 40,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),

            // Food Categories
            SliverToBoxAdapter(
              child: _SectionHeader(title: 'Explore Categories'),
            ),
            SliverToBoxAdapter(
              child: SizedBox(
                height: 92,
                child: categoriesAsync.when(
                  loading: () => const Center(child: CircularProgressIndicator()),
                  error: (_, __) => const SizedBox.shrink(),
                  data: (cats) {
                    if (cats.isEmpty) {
                      return const Center(
                        child: Text(
                          'Categories will appear once added in the backend.',
                          style: TextStyle(
                            fontSize: 12,
                            color: BiteRouteColors.lightTextMuted,
                          ),
                        ),
                      );
                    }
                    return ListView.separated(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      itemCount: cats.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 12),
                      itemBuilder: (context, i) {
                        final cat = cats[i];
                        return InkWell(
                          onTap: () => context.push('/search?q=${cat.name}'),
                          child: Column(
                            children: [
                              Container(
                                width: 60,
                                height: 60,
                                decoration: BoxDecoration(
                                  color: BiteRouteColors.primarySoft,
                                  borderRadius: BorderRadius.circular(18),
                                ),
                                child: const Icon(
                                  Icons.fastfood_rounded,
                                  color: BiteRouteColors.primary,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                cat.name,
                                style: const TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    );
                  },
                ),
              ),
            ),

            // Recently Ordered (if authenticated & has orders)
            if ((ordersAsync.valueOrNull ?? []).isNotEmpty) ...[
              const SliverToBoxAdapter(
                child: _SectionHeader(title: 'Recently Ordered'),
              ),
              SliverToBoxAdapter(
                child: SizedBox(
                  height: 96,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: ordersAsync.valueOrNull!.take(5).length,
                    separatorBuilder: (_, __) => const SizedBox(width: 12),
                    itemBuilder: (context, i) {
                      final order = ordersAsync.valueOrNull![i];
                      return InkWell(
                        onTap: () => context.push('/orders/${order.id}'),
                        child: Container(
                          width: 220,
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: BiteRouteColors.lightBorder),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                order.restaurantName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontWeight: FontWeight.w700),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                '${order.status} • ₹${order.totalAmount.toStringAsFixed(0)}',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: BiteRouteColors.lightTextMuted,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),
            ],

            // Mess & Tiffin Section
            SliverToBoxAdapter(
              child: _SectionHeader(
                title: 'Mess & Tiffin Services',
                actionLabel: 'See all',
                onAction: () => context.push('/tiffins'),
              ),
            ),
            SliverToBoxAdapter(
              child: messAsync.when(
                loading: () => const SizedBox(
                  height: 80,
                  child: Center(child: CircularProgressIndicator()),
                ),
                error: (e, _) => Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Text(
                    e.toString(),
                    style: const TextStyle(color: BiteRouteColors.danger, fontSize: 12),
                  ),
                ),
                data: (providers) {
                  if (providers.isEmpty) {
                    return const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 16),
                      child: Text(
                        'No approved mess or tiffin services available yet.',
                        style: TextStyle(color: BiteRouteColors.lightTextMuted),
                      ),
                    );
                  }
                  return SizedBox(
                    height: 145,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      itemCount: providers.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 12),
                      itemBuilder: (context, i) {
                        final p = providers[i];
                        final minPrice = p.plans.isNotEmpty
                            ? p.plans
                                .map((pl) => pl.price)
                                .reduce((a, b) => a < b ? a : b)
                            : null;
                        return InkWell(
                          onTap: () => context.push('/tiffins'),
                          child: Container(
                            width: 240,
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: BiteRouteColors.accentSoft,
                              borderRadius: BorderRadius.circular(18),
                              border: Border.all(
                                color: BiteRouteColors.accent.withOpacity(0.4),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.bento_rounded,
                                      color: BiteRouteColors.primary,
                                    ),
                                    const Spacer(),
                                    RatingBadge(rating: p.avgRating),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                Text(
                                  p.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 15,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${p.city} • ${p.isPureVeg ? 'Pure Veg' : 'Veg & Non-Veg'}',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: BiteRouteColors.lightTextMuted,
                                  ),
                                ),
                                const Spacer(),
                                Text(
                                  minPrice != null
                                      ? 'Plans from ₹${minPrice.toStringAsFixed(0)}'
                                      : 'View daily menus',
                                  style: const TextStyle(
                                    color: BiteRouteColors.primary,
                                    fontWeight: FontWeight.w700,
                                    fontSize: 13,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  );
                },
              ),
            ),

            // Restaurants List (Top-rated, Quick Delivery, Popular & Near You)
            SliverToBoxAdapter(
              child: _SectionHeader(
                title: 'Restaurants Near You',
                actionLabel: 'Filter',
                onAction: () => context.push('/search'),
              ),
            ),
            restaurantsAsync.when(
              loading: () => const SliverToBoxAdapter(
                child: LoadingStateView(message: 'Finding kitchens near you...'),
              ),
              error: (err, _) => SliverToBoxAdapter(
                child: ErrorStateView(
                  message: err.toString(),
                  onRetry: () => ref.invalidate(restaurantsProvider),
                ),
              ),
              data: (restaurants) {
                if (restaurants.isEmpty) {
                  return SliverToBoxAdapter(
                    child: EmptyStateView(
                      icon: Icons.storefront_outlined,
                      title: 'No approved restaurants yet',
                      subtitle:
                          'Start the backend and seed dev restaurants (or approve partners in Admin) to browse real listings here.',
                      actionLabel: 'Retry',
                      onAction: () => ref.invalidate(restaurantsProvider),
                    ),
                  );
                }
                return SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 100),
                  sliver: SliverList.separated(
                    itemCount: restaurants.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 16),
                    itemBuilder: (context, i) =>
                        RestaurantCard(restaurant: restaurants[i]),
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({
    required this.title,
    this.actionLabel,
    this.onAction,
  });

  final String title;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 22, 16, 12),
      child: Row(
        children: [
          Expanded(
            child: Text(
              title,
              style: Theme.of(context)
                  .textTheme
                  .titleMedium
                  ?.copyWith(fontWeight: FontWeight.w800),
            ),
          ),
          if (actionLabel != null && onAction != null)
            TextButton(
              onPressed: onAction,
              child: Text(actionLabel!),
            ),
        ],
      ),
    );
  }
}

class RestaurantCard extends ConsumerWidget {
  const RestaurantCard({super.key, required this.restaurant});
  final RestaurantModel restaurant;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isFav = ref.watch(favouritesProvider).contains(restaurant.id);

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push('/restaurant/${restaurant.id}'),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                FoodImagePlaceholder(
                  imageUrl: restaurant.bannerUrl ?? restaurant.logoUrl,
                  width: double.infinity,
                  height: 165,
                  borderRadius: 0,
                ),
                Positioned(
                  top: 10,
                  right: 10,
                  child: CircleAvatar(
                    backgroundColor: Colors.white,
                    radius: 18,
                    child: IconButton(
                      padding: EdgeInsets.zero,
                      iconSize: 20,
                      onPressed: () => ref
                          .read(favouritesProvider.notifier)
                          .toggle(restaurant.id),
                      icon: Icon(
                        isFav
                            ? Icons.favorite_rounded
                            : Icons.favorite_border_rounded,
                        color: isFav
                            ? BiteRouteColors.danger
                            : BiteRouteColors.lightTextMuted,
                      ),
                    ),
                  ),
                ),
                if (!restaurant.isOpen)
                  Positioned(
                    bottom: 10,
                    left: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.black87,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text(
                        'Currently Closed',
                        style: TextStyle(color: Colors.white, fontSize: 11),
                      ),
                    ),
                  ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          restaurant.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      RatingBadge(
                        rating: restaurant.avgRating,
                        count: restaurant.ratingCount,
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Text(
                        restaurant.restaurantType.replaceAll('_', ' '),
                        style: const TextStyle(
                          fontSize: 12,
                          color: BiteRouteColors.lightTextMuted,
                        ),
                      ),
                      const Text(' • '),
                      Text(
                        '${restaurant.prepTimeMins} mins',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      if (restaurant.isPureVeg) ...[
                        const Text(' • '),
                        const Text(
                          'Pure Veg',
                          style: TextStyle(
                            fontSize: 12,
                            color: BiteRouteColors.vegGreen,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
