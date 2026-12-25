import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/biteroute_widgets.dart';
import '../../data/models/models.dart';
import '../../providers/app_providers.dart';

class RestaurantDetailScreen extends ConsumerStatefulWidget {
  const RestaurantDetailScreen({super.key, required this.restaurantId});
  final String restaurantId;

  @override
  ConsumerState<RestaurantDetailScreen> createState() =>
      _RestaurantDetailScreenState();
}

class _RestaurantDetailScreenState
    extends ConsumerState<RestaurantDetailScreen> {
  bool _loading = true;
  String? _error;
  RestaurantModel? _restaurant;
  List<MenuSectionModel> _menu = [];
  List<ReviewModel> _reviews = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final repo = ref.read(discoveryRepoProvider);
      final results = await Future.wait([
        repo.getRestaurant(widget.restaurantId),
        repo.getRestaurantMenu(widget.restaurantId),
        repo.getReviews(widget.restaurantId),
      ]);
      _restaurant = results[0] as RestaurantModel;
      _menu = results[1] as List<MenuSectionModel>;
      _reviews = results[2] as List<ReviewModel>;
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _handleAdd(MenuItemModel item) async {
    if (!ref.read(authProvider).isAuthenticated) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please sign in to add items to your cart.')),
      );
      context.push('/login');
      return;
    }

    List<String> selectedIds = [];
    if (item.customizationGroups.isNotEmpty) {
      final picked = await showModalBottomSheet<List<String>>(
        context: context,
        isScrollControlled: true,
        builder: (_) => _CustomizationSheet(item: item),
      );
      if (picked == null) return;
      selectedIds = picked;
    }

    try {
      await ref.read(cartProvider.notifier).addItem(
            menuItemId: item.id,
            quantity: 1,
            customizationIds: selectedIds,
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${item.name} added to cart')),
        );
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final cartCount =
        ref.watch(cartProvider).valueOrNull?.totalItemCount ?? 0;

    return Scaffold(
      appBar: AppBar(
        title: Text(_restaurant?.name ?? 'Restaurant'),
        actions: [
          if (_restaurant != null)
            IconButton(
              onPressed: () =>
                  ref.read(favouritesProvider.notifier).toggle(_restaurant!.id),
              icon: Icon(
                ref.watch(favouritesProvider).contains(_restaurant!.id)
                    ? Icons.favorite_rounded
                    : Icons.favorite_border_rounded,
                color: BiteRouteColors.danger,
              ),
            ),
        ],
      ),
      floatingActionButton: cartCount > 0
          ? FloatingActionButton.extended(
              onPressed: () => context.push('/cart'),
              backgroundColor: BiteRouteColors.primary,
              foregroundColor: Colors.white,
              icon: const Icon(Icons.shopping_bag_rounded),
              label: Text('View Cart ($cartCount)'),
            )
          : null,
      body: _loading
          ? const LoadingStateView(message: 'Loading menu...')
          : _error != null || _restaurant == null
              ? ErrorStateView(
                  message: _error ?? 'Restaurant not found.',
                  onRetry: _load,
                )
              : ListView(
                  padding: const EdgeInsets.only(bottom: 100),
                  children: [
                    FoodImagePlaceholder(
                      imageUrl: _restaurant!.bannerUrl ?? _restaurant!.logoUrl,
                      width: double.infinity,
                      height: 190,
                      borderRadius: 0,
                    ),
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  _restaurant!.name,
                                  style: Theme.of(context)
                                      .textTheme
                                      .headlineSmall
                                      ?.copyWith(fontWeight: FontWeight.w800),
                                ),
                              ),
                              RatingBadge(
                                rating: _restaurant!.avgRating,
                                count: _restaurant!.ratingCount,
                              ),
                            ],
                          ),
                          if (_restaurant!.description != null) ...[
                            const SizedBox(height: 6),
                            Text(
                              _restaurant!.description!,
                              style: const TextStyle(
                                  color: BiteRouteColors.lightTextMuted),
                            ),
                          ],
                          const SizedBox(height: 10),
                          Wrap(
                            spacing: 8,
                            children: [
                              Chip(
                                label: Text('${_restaurant!.prepTimeMins} mins'),
                                avatar: const Icon(Icons.timer_outlined, size: 16),
                              ),
                              Chip(
                                label: Text(_restaurant!.isOpen ? 'Open Now' : 'Closed'),
                              ),
                              if (_restaurant!.isPureVeg)
                                const Chip(label: Text('Pure Veg')),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const Divider(),
                    if (_menu.isEmpty)
                      const EmptyStateView(
                        icon: Icons.menu_book_outlined,
                        title: 'Menu coming soon',
                        subtitle: 'This partner has not published dishes yet.',
                      )
                    else
                      for (final section in _menu) ...[
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                          child: Text(
                            section.name,
                            style: Theme.of(context)
                                .textTheme
                                .titleMedium
                                ?.copyWith(fontWeight: FontWeight.w800),
                          ),
                        ),
                        for (final item in section.items)
                          _MenuItemRow(
                            item: item,
                            onAdd: () => _handleAdd(item),
                          ),
                      ],
                    if (_reviews.isNotEmpty) ...[
                      const Divider(height: 32),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        child: Text(
                          'Customer Reviews (${_reviews.length})',
                          style: Theme.of(context)
                              .textTheme
                              .titleMedium
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                      ),
                      const SizedBox(height: 8),
                      for (final r in _reviews)
                        ListTile(
                          leading: RatingBadge(rating: r.restaurantRating.toDouble()),
                          title: Text(r.customerName,
                              style: const TextStyle(fontWeight: FontWeight.w700)),
                          subtitle: r.comment != null ? Text(r.comment!) : null,
                        ),
                    ],
                  ],
                ),
    );
  }
}

class _MenuItemRow extends StatelessWidget {
  const _MenuItemRow({required this.item, required this.onAdd});

  final MenuItemModel item;
  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    VegIndicator(foodType: item.foodType),
                    if (item.isRecommended) ...[
                      const SizedBox(width: 8),
                      const Text(
                        'Recommended',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: BiteRouteColors.accent,
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  item.name,
                  style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 15,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  '₹${item.basePrice.toStringAsFixed(0)}',
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                if (item.description != null) ...[
                  const SizedBox(height: 4),
                  Text(
                    item.description!,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 12,
                      color: BiteRouteColors.lightTextMuted,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 12),
          Column(
            children: [
              FoodImagePlaceholder(
                imageUrl: item.imageUrl,
                width: 96,
                height: 82,
                borderRadius: 12,
              ),
              const SizedBox(height: 6),
              SizedBox(
                width: 96,
                height: 36,
                child: ElevatedButton(
                  onPressed: item.isAvailable ? onAdd : null,
                  style: ElevatedButton.styleFrom(
                    minimumSize: const Size(96, 36),
                    padding: EdgeInsets.zero,
                  ),
                  child: Text(item.isAvailable ? 'ADD' : 'OUT'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _CustomizationSheet extends StatefulWidget {
  const _CustomizationSheet({required this.item});
  final MenuItemModel item;

  @override
  State<_CustomizationSheet> createState() => _CustomizationSheetState();
}

class _CustomizationSheetState extends State<_CustomizationSheet> {
  final Set<String> _selected = {};

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Customize ${widget.item.name}',
              style: Theme.of(context)
                  .textTheme
                  .titleMedium
                  ?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 12),
            for (final group in widget.item.customizationGroups) ...[
              Text(group.name,
                  style: const TextStyle(fontWeight: FontWeight.w700)),
              for (final opt in group.options.where((o) => o.isAvailable))
                CheckboxListTile(
                  value: _selected.contains(opt.id),
                  title: Text(opt.name),
                  subtitle: Text('+ ₹${opt.priceDelta.toStringAsFixed(0)}'),
                  onChanged: (checked) {
                    setState(() {
                      if (checked == true) {
                        _selected.add(opt.id);
                      } else {
                        _selected.remove(opt.id);
                      }
                    });
                  },
                ),
            ],
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => Navigator.of(context).pop(_selected.toList()),
              child: const Text('Add to Cart'),
            ),
          ],
        ),
      ),
    );
  }
}
