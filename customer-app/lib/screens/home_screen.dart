import 'package:flutter/material.dart';
import '../core/api_client.dart';
import 'restaurant_screen.dart';
import 'cart_checkout_screen.dart';
import 'profile_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  String _area = 'ALL';
  bool _pureVeg = false;
  String _query = '';
  bool _loading = true;
  String? _error;
  List<dynamic> _categories = [];
  List<dynamic> _banners = [];
  List<dynamic> _restaurants = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final res = await ApiClient.instance.dio.get('/catalog/home', queryParameters: {'area': _area});
      final data = res.data['data'];
      setState(() {
        _categories = data['categories'] ?? [];
        _banners = data['banners'] ?? [];
        _restaurants = data['restaurants'] ?? [];
      });
    } catch (e) {
      setState(() => _error = 'Failed to load restaurants. Ensure DINE FAST API is running.');
    } finally {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final visibleRests = _restaurants.where((r) {
      if (_pureVeg && r['isPureVeg'] != true) return false;
      if (_query.isNotEmpty) {
        final q = _query.toLowerCase();
        return r['name'].toString().toLowerCase().contains(q) ||
            (r['cuisines'] as List).any((c) => c.toString().toLowerCase().contains(q));
      }
      return true;
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: DropdownButtonHideUnderline(
          child: DropdownButton<String>(
            value: _area,
            items: const [
              DropdownMenuItem(value: 'ALL', child: Text('📍 Indore (All Zones)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15))),
              DropdownMenuItem(value: 'Vijay Nagar', child: Text('📍 Vijay Nagar, Indore', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15))),
              DropdownMenuItem(value: 'Palasia', child: Text('📍 Palasia, Indore', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15))),
              DropdownMenuItem(value: 'Bhawarkua', child: Text('📍 Bhawarkua, Indore', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15))),
            ],
            onChanged: (v) { if (v != null) { _area = v; _load(); } },
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.shopping_bag_outlined),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CartCheckoutScreen())),
          ),
          IconButton(
            icon: const Icon(Icons.person_outline),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ProfileScreen())),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const Center(child: CircularProgressIndicator(color: Color(0xFFFC8019)))
            : _error != null
                ? Center(child: Padding(padding: const EdgeInsets.all(24), child: Text(_error!, textAlign: TextAlign.center)))
                : ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      TextField(
                        onChanged: (v) => setState(() => _query = v),
                        decoration: InputDecoration(
                          hintText: 'Search Biryani, Pizza, restaurants...',
                          prefixIcon: const Icon(Icons.search),
                          filled: true,
                          fillColor: const Color(0xFFF1F5F9),
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
                        ),
                      ),
                      const SizedBox(height: 12),
                      if (_banners.isNotEmpty)
                        SizedBox(
                          height: 112,
                          child: ListView.separated(
                            scrollDirection: Axis.horizontal,
                            itemCount: _banners.length,
                            separatorBuilder: (_, __) => const SizedBox(width: 12),
                            itemBuilder: (_, i) {
                              final b = _banners[i];
                              return Container(
                                width: 270,
                                padding: const EdgeInsets.all(16),
                                decoration: BoxDecoration(
                                  gradient: const LinearGradient(colors: [Color(0xFFFC8019), Color(0xFFEA580C)]),
                                  borderRadius: BorderRadius.circular(18),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Text(b['title'] ?? '', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 16)),
                                    if (b['subtitle'] != null) Text(b['subtitle'], style: const TextStyle(color: Colors.white70, fontSize: 12)),
                                  ],
                                ),
                              );
                            },
                          ),
                        ),
                      const SizedBox(height: 16),
                      const Text("What's on your mind?", style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
                      const SizedBox(height: 10),
                      SizedBox(
                        height: 88,
                        child: ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: _categories.length,
                          separatorBuilder: (_, __) => const SizedBox(width: 12),
                          itemBuilder: (_, i) {
                            final c = _categories[i];
                            return GestureDetector(
                              onTap: () => setState(() => _query = c['name']),
                              child: SizedBox(
                                width: 68,
                                child: Column(
                                  children: [
                                    Container(
                                      height: 54,
                                      width: 54,
                                      alignment: Alignment.center,
                                      decoration: BoxDecoration(color: const Color(0xFFFFF7ED), borderRadius: BorderRadius.circular(16)),
                                      child: Text(c['emoji'] ?? '🍽️', style: const TextStyle(fontSize: 26)),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(c['name'] ?? '', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          FilterChip(
                            label: const Text('Pure Veg'),
                            selected: _pureVeg,
                            onSelected: (v) => setState(() => _pureVeg = v),
                          ),
                          const SizedBox(width: 8),
                          if (_query.isNotEmpty)
                            ActionChip(label: const Text('Clear Search'), onPressed: () => setState(() => _query = '')),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Text('Restaurants in Indore (${visibleRests.length})', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900)),
                      const SizedBox(height: 10),
                      ...visibleRests.map((r) => Card(
                            elevation: 0,
                            margin: const EdgeInsets.only(bottom: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: const BorderSide(color: Color(0xFFE2E8F0))),
                            child: ListTile(
                              contentPadding: const EdgeInsets.all(14),
                              leading: Container(
                                width: 56,
                                height: 56,
                                alignment: Alignment.center,
                                decoration: BoxDecoration(color: const Color(0xFFFFF7ED), borderRadius: BorderRadius.circular(14)),
                                child: const Text('🍛', style: TextStyle(fontSize: 28)),
                              ),
                              title: Text(r['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w800)),
                              subtitle: Text(
                                '${(r['cuisines'] as List).join(', ')}\n${r['area']} • ${r['prepTimeMins']} min • ₹${r['costForTwo']} for two',
                                style: const TextStyle(fontSize: 12),
                              ),
                              isThreeLine: true,
                              trailing: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                decoration: BoxDecoration(color: Colors.green.shade700, borderRadius: BorderRadius.circular(8)),
                                child: Text('★ ${r['avgRating'] ?? 0}', style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                              ),
                              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => RestaurantScreen(restaurantId: r['id']))),
                            ),
                          )),
                    ],
                  ),
      ),
    );
  }
}
