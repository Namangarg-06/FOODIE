import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/partner_widgets.dart';
import '../../data/models/models.dart';
import '../../providers/partner_providers.dart';

class MenuManagementScreen extends ConsumerStatefulWidget {
  const MenuManagementScreen({super.key});

  @override
  ConsumerState<MenuManagementScreen> createState() =>
      _MenuManagementScreenState();
}

class _MenuManagementScreenState extends ConsumerState<MenuManagementScreen> {
  String? _selectedRestaurantId;
  List<PartnerCategoryModel> _categories = [];
  bool _loadingMenu = false;

  Future<void> _loadMenu(String restaurantId) async {
    setState(() {
      _selectedRestaurantId = restaurantId;
      _loadingMenu = true;
    });
    try {
      final data = await ref
          .read(partnerApiProvider)
          .get('/partner/restaurants/$restaurantId/categories') as List;
      _categories = data
          .map((e) => PartnerCategoryModel.fromJson(e as Map<String, dynamic>))
          .toList();
    } finally {
      if (mounted) setState(() => _loadingMenu = false);
    }
  }

  Future<void> _showAddRestaurant() async {
    final nameCtrl = TextEditingController();
    final addrCtrl = TextEditingController();
    final cityCtrl = TextEditingController();
    String type = 'RESTAURANT';

    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Add Outlet'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Name')),
              const SizedBox(height: 8),
              DropdownButtonFormField<String>(
                value: type,
                items: const ['RESTAURANT', 'CAFE', 'HOTEL', 'CLOUD_KITCHEN', 'HOME_KITCHEN']
                    .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                    .toList(),
                onChanged: (v) => type = v ?? 'RESTAURANT',
              ),
              const SizedBox(height: 8),
              TextField(controller: addrCtrl, decoration: const InputDecoration(labelText: 'Address')),
              const SizedBox(height: 8),
              TextField(controller: cityCtrl, decoration: const InputDecoration(labelText: 'City')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              try {
                await ref.read(partnerApiProvider).post('/partner/restaurants', data: {
                  'name': nameCtrl.text.trim(),
                  'restaurantType': type,
                  'addressLine': addrCtrl.text.trim(),
                  'city': cityCtrl.text.trim(),
                  'state': 'Karnataka',
                  'postalCode': '560001',
                  'latitude': 12.9716,
                  'longitude': 77.5946,
                });
                ref.invalidate(partnerRestaurantsProvider);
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

  Future<void> _showAddItem(String restaurantId, String categoryId) async {
    final nameCtrl = TextEditingController();
    final priceCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String foodType = 'VEG';

    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Add Menu Item'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Dish Name')),
              const SizedBox(height: 8),
              TextField(
                controller: priceCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Price (₹)'),
              ),
              const SizedBox(height: 8),
              TextField(controller: descCtrl, decoration: const InputDecoration(labelText: 'Description')),
              const SizedBox(height: 8),
              DropdownButtonFormField<String>(
                value: foodType,
                items: const ['VEG', 'NON_VEG', 'EGG', 'VEGAN']
                    .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                    .toList(),
                onChanged: (v) => foodType = v ?? 'VEG',
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              await ref.read(partnerApiProvider).post(
                '/partner/restaurants/$restaurantId/items',
                data: {
                  'categoryId': categoryId,
                  'name': nameCtrl.text.trim(),
                  'basePrice': double.tryParse(priceCtrl.text) ?? 100,
                  'description': descCtrl.text.trim(),
                  'foodType': foodType,
                },
              );
              await _loadMenu(restaurantId);
              if (ctx.mounted) Navigator.pop(ctx);
            },
            child: const Text('Add Dish'),
          ),
        ],
      ),
    );
  }

  Future<void> _showAddCategory(String restaurantId) async {
    final ctrl = TextEditingController();
    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('New Menu Category'),
        content: TextField(controller: ctrl, decoration: const InputDecoration(labelText: 'Category Name')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              await ref.read(partnerApiProvider).post(
                '/partner/restaurants/$restaurantId/categories',
                data: {'name': ctrl.text.trim()},
              );
              await _loadMenu(restaurantId);
              if (ctx.mounted) Navigator.pop(ctx);
            },
            child: const Text('Add'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final restaurantsAsync = ref.watch(partnerRestaurantsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Menu & Outlets'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add_business_rounded),
            onPressed: _showAddRestaurant,
          ),
        ],
      ),
      body: restaurantsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => SimpleErrorView(message: e.toString()),
        data: (restaurants) {
          if (restaurants.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text('No outlets yet. Add your first restaurant, cafe, or kitchen.'),
                    const SizedBox(height: 14),
                    ElevatedButton(
                      onPressed: _showAddRestaurant,
                      child: const Text('Add Outlet'),
                    ),
                  ],
                ),
              ),
            );
          }

          final activeId = _selectedRestaurantId ?? restaurants.first.id;
          if (_selectedRestaurantId == null) {
            WidgetsBinding.instance.addPostFrameCallback((_) => _loadMenu(activeId));
          }

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              DropdownButtonFormField<String>(
                value: activeId,
                decoration: const InputDecoration(labelText: 'Select Outlet'),
                items: restaurants
                    .map((r) => DropdownMenuItem(
                          value: r.id,
                          child: Text('${r.name} (${r.approvalStatus})'),
                        ))
                    .toList(),
                onChanged: (v) {
                  if (v != null) _loadMenu(v);
                },
              ),
              const SizedBox(height: 12),
              ElevatedButton.icon(
                onPressed: () => _showAddCategory(activeId),
                icon: const Icon(Icons.create_new_folder_outlined),
                label: const Text('Add Menu Category'),
              ),
              const SizedBox(height: 16),
              if (_loadingMenu)
                const Center(child: CircularProgressIndicator())
              else
                for (final cat in _categories)
                  Card(
                    margin: const EdgeInsets.only(bottom: 12),
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(cat.name,
                                    style: const TextStyle(
                                        fontWeight: FontWeight.w800, fontSize: 16)),
                              ),
                              TextButton.icon(
                                onPressed: () => _showAddItem(activeId, cat.id),
                                icon: const Icon(Icons.add),
                                label: const Text('Dish'),
                              ),
                            ],
                          ),
                          for (final item in cat.items)
                            ListTile(
                              contentPadding: EdgeInsets.zero,
                              title: Text(item.name,
                                  style: const TextStyle(fontWeight: FontWeight.w700)),
                              subtitle: Text(
                                  '${item.foodType} • ₹${item.basePrice.toStringAsFixed(0)}'),
                              trailing: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Switch(
                                    value: item.isAvailable,
                                    onChanged: (v) async {
                                      await ref.read(partnerApiProvider).patch(
                                        '/partner/items/${item.id}',
                                        data: {'isAvailable': v},
                                      );
                                      await _loadMenu(activeId);
                                    },
                                  ),
                                  IconButton(
                                    icon: const Icon(Icons.delete_outline,
                                        color: PartnerColors.danger),
                                    onPressed: () async {
                                      await ref
                                          .read(partnerApiProvider)
                                          .delete('/partner/items/${item.id}');
                                      await _loadMenu(activeId);
                                    },
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
            ],
          );
        },
      ),
    );
  }
}
