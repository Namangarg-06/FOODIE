import 'package:flutter/material.dart';
import '../core/api_client.dart';
import 'cart_checkout_screen.dart';

class RestaurantScreen extends StatefulWidget {
  final String restaurantId;
  const RestaurantScreen({super.key, required this.restaurantId});

  @override
  State<RestaurantScreen> createState() => _RestaurantScreenState();
}

class _RestaurantScreenState extends State<RestaurantScreen> {
  Map<String, dynamic>? _rest;
  bool _loading = true;
  bool _vegOnly = false;
  bool _isFav = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await ApiClient.instance.dio.get('/catalog/restaurants/${widget.restaurantId}');
      setState(() => _rest = res.data['data']);
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _toggleFav() async {
    final res = await ApiClient.instance.dio.post('/catalog/favourites/${widget.restaurantId}/toggle');
    setState(() => _isFav = res.data['data']['favourite'] == true);
  }

  Future<void> _startGroupOrder() async {
    final res = await ApiClient.instance.dio.post('/orders/group', data: {'restaurantId': widget.restaurantId});
    final code = res.data['data']['inviteCode'];
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Group Order Code: $code (share with friends!)')));
  }

  Future<void> _addItem(
    Map<String, dynamic> item, {
    bool replaceExisting = false,
    String? variantId,
    List<String>? addonIds,
    String? notes,
  }) async {
    try {
      await ApiClient.instance.dio.post('/cart/items', data: {
        'menuItemId': item['id'],
        'quantity': 1,
        'replaceExisting': replaceExisting,
        if (variantId != null) 'variantId': variantId,
        if (addonIds != null && addonIds.isNotEmpty) 'addonIds': addonIds,
        if (notes != null && notes.isNotEmpty) 'notes': notes,
      });
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('${item['name']} added to cart!')));
    } catch (e) {
      if (e.toString().contains('409') && mounted) {
        final ok = await showDialog<bool>(
          context: context,
          builder: (_) => AlertDialog(
            title: const Text('Replace Cart?'),
            content: const Text('Your cart contains items from another restaurant. Replace with this restaurant?'),
            actions: [
              TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
              ElevatedButton(onPressed: () => Navigator.pop(context, true), child: const Text('Replace')),
            ],
          ),
        );
        if (ok == true) _addItem(item, replaceExisting: true, variantId: variantId, addonIds: addonIds, notes: notes);
      }
    }
  }

  void _openCustomizeOrAdd(Map<String, dynamic> item) {
    final variants = (item['variants'] as List?) ?? [];
    final addons = (item['addons'] as List?) ?? [];
    if (variants.isEmpty && addons.isEmpty) {
      _addItem(item);
      return;
    }

    String? selectedVariant = variants.isNotEmpty ? variants.first['id'] : null;
    final selectedAddons = <String>{};
    final notesCtrl = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.only(left: 20, right: 20, top: 20, bottom: MediaQuery.of(ctx).viewInsets.bottom + 20),
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(item['name'], style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
                Text('Base price: ₹${item['discountPrice'] ?? item['price']}', style: const TextStyle(color: Colors.black54)),
                if (variants.isNotEmpty) ...[
                  const SizedBox(height: 14),
                  const Text('Choose Variant', style: TextStyle(fontWeight: FontWeight.bold)),
                  ...variants.map((v) => RadioListTile<String>(
                        contentPadding: EdgeInsets.zero,
                        value: v['id'],
                        groupValue: selectedVariant,
                        title: Text(v['name']),
                        secondary: Text('+₹${v['priceDelta']}'),
                        onChanged: (val) => setModalState(() => selectedVariant = val),
                      )),
                ],
                if (addons.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  const Text('Add-ons', style: TextStyle(fontWeight: FontWeight.bold)),
                  ...addons.map((a) => CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        value: selectedAddons.contains(a['id']),
                        title: Text(a['name']),
                        secondary: Text('+₹${a['price']}'),
                        onChanged: (checked) => setModalState(() {
                          if (checked == true) {
                            selectedAddons.add(a['id']);
                          } else {
                            selectedAddons.remove(a['id']);
                          }
                        }),
                      )),
                ],
                const SizedBox(height: 8),
                TextField(
                  controller: notesCtrl,
                  decoration: const InputDecoration(labelText: 'Cooking note (optional)', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 16),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFC8019), foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 14)),
                  onPressed: () {
                    Navigator.pop(ctx);
                    _addItem(item, variantId: selectedVariant, addonIds: selectedAddons.toList(), notes: notesCtrl.text.trim());
                  },
                  child: const Text('Add Customized Item to Cart', style: TextStyle(fontWeight: FontWeight.bold)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final reviews = (_rest?['reviews'] as List?) ?? [];
    return Scaffold(
      appBar: AppBar(
        title: Text(_rest?['name'] ?? 'Menu', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        actions: [
          IconButton(icon: const Icon(Icons.group_add_outlined), tooltip: 'Group Order', onPressed: _startGroupOrder),
          IconButton(icon: Icon(_isFav ? Icons.favorite : Icons.favorite_border, color: _isFav ? Colors.red : null), onPressed: _toggleFav),
          IconButton(
            icon: const Icon(Icons.shopping_cart_outlined),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CartCheckoutScreen())),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFFFC8019)))
          : _rest == null
              ? const Center(child: Text('Restaurant unavailable'))
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(color: const Color(0xFFFFF7ED), borderRadius: BorderRadius.circular(18)),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(_rest!['name'], style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900)),
                          Text('${_rest!['area']} • ${_rest!['prepTimeMins']} min • FSSAI ${_rest!['fssaiNumber'] ?? 'Verified'}', style: const TextStyle(fontSize: 12, color: Colors.black54)),
                          const SizedBox(height: 8),
                          FilterChip(label: const Text('Veg Only'), selected: _vegOnly, onSelected: (v) => setState(() => _vegOnly = v)),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    ...(_rest!['menuCategories'] as List? ?? []).map((cat) {
                      final items = (cat['items'] as List? ?? []).where((i) => !_vegOnly || i['isVeg'] == true).toList();
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(cat['name'], style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
                          const SizedBox(height: 8),
                          ...items.map((item) {
                            final hasOptions = ((item['variants'] as List?)?.isNotEmpty == true) || ((item['addons'] as List?)?.isNotEmpty == true);
                            return Card(
                              elevation: 0,
                              margin: const EdgeInsets.only(bottom: 10),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: const BorderSide(color: Color(0xFFE2E8F0))),
                              child: ListTile(
                                title: Text(item['name'], style: const TextStyle(fontWeight: FontWeight.bold)),
                                subtitle: Text(
                                  '₹${item['discountPrice'] ?? item['price']} • ${item['isVeg'] == true ? 'VEG' : 'NON-VEG'}${hasOptions ? ' • Customisable' : ''}\n${item['description'] ?? ''}',
                                  style: const TextStyle(fontSize: 12),
                                ),
                                isThreeLine: true,
                                trailing: item['isAvailable'] == false
                                    ? const Text('Out of Stock', style: TextStyle(fontSize: 11, color: Colors.grey))
                                    : ElevatedButton(
                                        onPressed: () => _openCustomizeOrAdd(item),
                                        style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFC8019), foregroundColor: Colors.white),
                                        child: Text(hasOptions ? 'ADD +' : 'ADD'),
                                      ),
                              ),
                            );
                          }),
                          const SizedBox(height: 12),
                        ],
                      );
                    }),
                    if (reviews.isNotEmpty) ...[
                      const Divider(),
                      Text('Customer Reviews (${reviews.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
                      const SizedBox(height: 8),
                      ...reviews.map((r) => Card(
                            elevation: 0,
                            color: const Color(0xFFF8FAFC),
                            child: ListTile(
                              title: Text('${r['user']?['name'] ?? 'Customer'}  ★ ${r['restaurantRating']}/5', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                              subtitle: Text(
                                '${r['comment'] ?? ''}${r['partnerReply'] != null ? '\nReply: ${r['partnerReply']}' : ''}',
                                style: const TextStyle(fontSize: 12),
                              ),
                            ),
                          )),
                    ],
                  ],
                ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: ElevatedButton(
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CartCheckoutScreen())),
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFC8019), foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 14)),
            child: const Text('Go to Cart & Checkout', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ),
      ),
    );
  }
}
