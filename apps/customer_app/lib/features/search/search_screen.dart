import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/biteroute_widgets.dart';
import '../../data/models/models.dart';
import '../../providers/app_providers.dart';
import '../home/home_screen.dart';

class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key, this.initialQuery = ''});
  final String initialQuery;

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  late final _searchCtrl = TextEditingController(text: widget.initialQuery);
  bool _pureVeg = false;
  double? _minRating;
  String _sort = 'rating';
  String? _type;
  int _tab = 0; // 0 = Restaurants, 1 = Dishes

  bool _loading = false;
  String? _error;
  List<RestaurantModel> _restaurants = [];
  List<MenuItemModel> _foods = [];

  @override
  void initState() {
    super.initState();
    _runSearch();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _runSearch() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final repo = ref.read(discoveryRepoProvider);
      if (_tab == 0) {
        _restaurants = await repo.listRestaurants(
          search: _searchCtrl.text,
          type: _type,
          pureVeg: _pureVeg,
          minRating: _minRating,
          sort: _sort,
        );
      } else {
        _foods = await repo.searchFoods(
          _searchCtrl.text,
          pureVeg: _pureVeg,
        );
      }
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: TextField(
          controller: _searchCtrl,
          textInputAction: TextInputAction.search,
          onSubmitted: (_) => _runSearch(),
          decoration: InputDecoration(
            hintText: 'Search restaurants or dishes...',
            border: InputBorder.none,
            filled: false,
            suffixIcon: IconButton(
              icon: const Icon(Icons.search_rounded),
              onPressed: _runSearch,
            ),
          ),
        ),
      ),
      body: Column(
        children: [
          // Toggle tabs: Restaurants vs Foods
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
            child: SegmentedButton<int>(
              segments: const [
                ButtonSegment(value: 0, label: Text('Restaurants')),
                ButtonSegment(value: 1, label: Text('Dishes')),
              ],
              selected: {_tab},
              onSelectionChanged: (s) {
                setState(() => _tab = s.first);
                _runSearch();
              },
            ),
          ),

          // Filter Chips
          SizedBox(
            height: 48,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                FilterChip(
                  label: const Text('Pure Veg'),
                  selected: _pureVeg,
                  onSelected: (v) {
                    setState(() => _pureVeg = v);
                    _runSearch();
                  },
                ),
                const SizedBox(width: 8),
                if (_tab == 0) ...[
                  FilterChip(
                    label: const Text('Rating 4.0+'),
                    selected: _minRating == 4.0,
                    onSelected: (v) {
                      setState(() => _minRating = v ? 4.0 : null);
                      _runSearch();
                    },
                  ),
                  const SizedBox(width: 8),
                  ChoiceChip(
                    label: const Text('Fastest'),
                    selected: _sort == 'prepTime',
                    onSelected: (_) {
                      setState(() => _sort = 'prepTime');
                      _runSearch();
                    },
                  ),
                  const SizedBox(width: 8),
                  ChoiceChip(
                    label: const Text('Popular'),
                    selected: _sort == 'popular',
                    onSelected: (_) {
                      setState(() => _sort = 'popular');
                      _runSearch();
                    },
                  ),
                  const SizedBox(width: 8),
                  ChoiceChip(
                    label: const Text('Cloud Kitchen'),
                    selected: _type == 'CLOUD_KITCHEN',
                    onSelected: (v) {
                      setState(() => _type = v ? 'CLOUD_KITCHEN' : null);
                      _runSearch();
                    },
                  ),
                ],
              ],
            ),
          ),

          Expanded(
            child: _loading
                ? const LoadingStateView(message: 'Searching...')
                : _error != null
                    ? ErrorStateView(message: _error!, onRetry: _runSearch)
                    : _tab == 0
                        ? _restaurants.isEmpty
                            ? const EmptyStateView(
                                icon: Icons.search_off_rounded,
                                title: 'No restaurants matched',
                                subtitle: 'Try another search term or clear filters.',
                              )
                            : ListView.separated(
                                padding: const EdgeInsets.all(16),
                                itemCount: _restaurants.length,
                                separatorBuilder: (_, __) =>
                                    const SizedBox(height: 16),
                                itemBuilder: (_, i) =>
                                    RestaurantCard(restaurant: _restaurants[i]),
                              )
                        : _foods.isEmpty
                            ? const EmptyStateView(
                                icon: Icons.no_meals_outlined,
                                title: 'No dishes found',
                                subtitle: 'Try searching for a dish name like Paneer or Biryani.',
                              )
                            : ListView.separated(
                                padding: const EdgeInsets.all(16),
                                itemCount: _foods.length,
                                separatorBuilder: (_, __) =>
                                    const SizedBox(height: 12),
                                itemBuilder: (_, i) {
                                  final dish = _foods[i];
                                  return Card(
                                    child: ListTile(
                                      leading: VegIndicator(foodType: dish.foodType),
                                      title: Text(
                                        dish.name,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w700),
                                      ),
                                      subtitle: Text(
                                        '${dish.restaurantName ?? ''} • ₹${dish.basePrice.toStringAsFixed(0)}',
                                      ),
                                      trailing: const Icon(
                                        Icons.chevron_right_rounded,
                                        color: BiteRouteColors.primary,
                                      ),
                                      onTap: () => context
                                          .push('/restaurant/${dish.restaurantId}'),
                                    ),
                                  );
                                },
                              ),
          ),
        ],
      ),
    );
  }
}
