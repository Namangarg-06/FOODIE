import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/network/api_client.dart';
import '../core/storage/token_storage.dart';
import '../data/models/models.dart';
import '../data/repositories/repositories.dart';

// -----------------------------------------------------------------------------
// Core Singletons
// -----------------------------------------------------------------------------
final tokenStorageProvider = Provider<TokenStorage>((ref) => TokenStorage());

final apiClientProvider = Provider<ApiClient>(
  (ref) => ApiClient(tokenStorage: ref.watch(tokenStorageProvider)),
);

final authRepoProvider = Provider<AuthRepository>(
  (ref) => AuthRepository(
    ref.watch(apiClientProvider),
    ref.watch(tokenStorageProvider),
  ),
);

final discoveryRepoProvider = Provider<DiscoveryRepository>(
  (ref) => DiscoveryRepository(ref.watch(apiClientProvider)),
);

final cartRepoProvider = Provider<CartRepository>(
  (ref) => CartRepository(ref.watch(apiClientProvider)),
);

final orderRepoProvider = Provider<OrderRepository>(
  (ref) => OrderRepository(ref.watch(apiClientProvider)),
);

final profileRepoProvider = Provider<ProfileRepository>(
  (ref) => ProfileRepository(ref.watch(apiClientProvider)),
);

final subscriptionRepoProvider = Provider<SubscriptionDiscoveryRepository>(
  (ref) => SubscriptionDiscoveryRepository(ref.watch(apiClientProvider)),
);

// -----------------------------------------------------------------------------
// Theme & Onboarding Preferences
// -----------------------------------------------------------------------------
final themeModeProvider = StateProvider<ThemeMode>((ref) => ThemeMode.light);

final favouritesProvider = StateNotifierProvider<FavouritesNotifier, Set<String>>(
  (ref) => FavouritesNotifier(),
);

class FavouritesNotifier extends StateNotifier<Set<String>> {
  FavouritesNotifier() : super({}) {
    _load();
  }

  static const _key = 'biteroute_favourite_restaurants';

  Future<void> _load() async {
    final prefs = await SharedPreferences.getInstance();
    final list = prefs.getStringList(_key) ?? [];
    state = list.toSet();
  }

  Future<void> toggle(String restaurantId) async {
    final next = {...state};
    if (next.contains(restaurantId)) {
      next.remove(restaurantId);
    } else {
      next.add(restaurantId);
    }
    state = next;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(_key, next.toList());
  }
}

// -----------------------------------------------------------------------------
// Auth Session State
// -----------------------------------------------------------------------------
class AuthState {
  const AuthState({
    this.user,
    this.isInitialized = false,
    this.isLoading = false,
  });

  final UserModel? user;
  final bool isInitialized;
  final bool isLoading;

  bool get isAuthenticated => user != null;

  AuthState copyWith({
    UserModel? user,
    bool clearUser = false,
    bool? isInitialized,
    bool? isLoading,
  }) =>
      AuthState(
        user: clearUser ? null : (user ?? this.user),
        isInitialized: isInitialized ?? this.isInitialized,
        isLoading: isLoading ?? this.isLoading,
      );
}

class AuthNotifier extends StateNotifier<AuthState> {
  AuthNotifier(this._repo, this._ref) : super(const AuthState());

  final AuthRepository _repo;
  final Ref _ref;

  Future<void> init() async {
    final user = await _repo.restoreSession();
    state = AuthState(user: user, isInitialized: true);
    if (user != null) {
      await _ref.read(cartProvider.notifier).refresh();
    }
  }

  Future<void> login(String identifier, String password) async {
    state = state.copyWith(isLoading: true);
    try {
      final user = await _repo.login(identifier: identifier, password: password);
      state = AuthState(user: user, isInitialized: true);
      await _ref.read(cartProvider.notifier).refresh();
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }

  Future<void> register({
    required String fullName,
    String? email,
    String? phone,
    required String password,
  }) async {
    state = state.copyWith(isLoading: true);
    try {
      final user = await _repo.registerCustomer(
        fullName: fullName,
        email: email,
        phone: phone,
        password: password,
      );
      state = AuthState(user: user, isInitialized: true);
      await _ref.read(cartProvider.notifier).refresh();
    } finally {
      state = state.copyWith(isLoading: false);
    }
  }

  void updateUser(UserModel user) {
    state = state.copyWith(user: user);
  }

  Future<void> logout() async {
    await _repo.logout();
    _ref.read(cartProvider.notifier).reset();
    state = const AuthState(isInitialized: true);
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>(
  (ref) => AuthNotifier(ref.watch(authRepoProvider), ref),
);

// -----------------------------------------------------------------------------
// Cart State (Backed by real NestJS Cart API)
// -----------------------------------------------------------------------------
class CartNotifier extends StateNotifier<AsyncValue<CartSummaryModel>> {
  CartNotifier(this._repo) : super(const AsyncValue.data(CartSummaryModel.empty));

  final CartRepository _repo;

  Future<void> refresh() async {
    try {
      final cart = await _repo.getCart();
      state = AsyncValue.data(cart);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
    }
  }

  Future<void> addItem({
    required String menuItemId,
    int quantity = 1,
    List<String> customizationIds = const [],
    String? notes,
  }) async {
    final cart = await _repo.addItem(
      menuItemId: menuItemId,
      quantity: quantity,
      selectedCustomizationIds: customizationIds,
      specialInstructions: notes,
    );
    state = AsyncValue.data(cart);
  }

  Future<void> updateQty(String itemId, int quantity) async {
    final cart = await _repo.updateQuantity(itemId, quantity);
    state = AsyncValue.data(cart);
  }

  Future<void> applyCoupon(String code) async {
    final cart = await _repo.applyCoupon(code);
    state = AsyncValue.data(cart);
  }

  Future<void> removeCoupon() async {
    final cart = await _repo.removeCoupon();
    state = AsyncValue.data(cart);
  }

  void reset() {
    state = const AsyncValue.data(CartSummaryModel.empty);
  }
}

final cartProvider =
    StateNotifierProvider<CartNotifier, AsyncValue<CartSummaryModel>>(
  (ref) => CartNotifier(ref.watch(cartRepoProvider)),
);

// -----------------------------------------------------------------------------
// Discovery, Orders, Addresses & Mess/Tiffin Providers
// -----------------------------------------------------------------------------
final restaurantsProvider = FutureProvider<List<RestaurantModel>>((ref) {
  return ref.watch(discoveryRepoProvider).listRestaurants();
});

final categoriesProvider = FutureProvider<List<CategoryModel>>((ref) {
  return ref.watch(discoveryRepoProvider).listCategories();
});

final messProvidersProvider = FutureProvider<List<MessProviderModel>>((ref) {
  return ref.watch(subscriptionRepoProvider).listProviders();
});

final ordersProvider = FutureProvider<List<OrderModel>>((ref) async {
  if (!ref.watch(authProvider).isAuthenticated) return [];
  return ref.watch(orderRepoProvider).listOrders();
});

final addressesProvider = FutureProvider<List<AddressModel>>((ref) async {
  if (!ref.watch(authProvider).isAuthenticated) return [];
  return ref.watch(profileRepoProvider).listAddresses();
});

final couponsProvider = FutureProvider<List<CouponModel>>((ref) async {
  if (!ref.watch(authProvider).isAuthenticated) return [];
  return ref.watch(cartRepoProvider).listCoupons();
});

final notificationsProvider =
    FutureProvider<List<NotificationModel>>((ref) async {
  if (!ref.watch(authProvider).isAuthenticated) return [];
  return ref.watch(profileRepoProvider).listNotifications();
});
