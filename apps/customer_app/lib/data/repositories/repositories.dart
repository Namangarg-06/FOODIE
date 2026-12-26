import 'package:uuid/uuid.dart';
import '../../core/network/api_client.dart';
import '../../core/storage/token_storage.dart';
import '../models/models.dart';

class AuthRepository {
  AuthRepository(this._api, this._storage);

  final ApiClient _api;
  final TokenStorage _storage;

  Future<UserModel> registerCustomer({
    required String fullName,
    String? email,
    String? phone,
    required String password,
  }) async {
    final data = await _api.post('/auth/register', data: {
      'fullName': fullName,
      if (email != null && email.isNotEmpty) 'email': email,
      if (phone != null && phone.isNotEmpty) 'phone': phone,
      'password': password,
    }) as Map<String, dynamic>;

    final tokens = data['tokens'] as Map<String, dynamic>;
    await _storage.saveTokens(
      accessToken: tokens['accessToken'] as String,
      refreshToken: tokens['refreshToken'] as String,
    );
    return UserModel.fromJson(data['user'] as Map<String, dynamic>);
  }

  Future<UserModel> login({
    required String identifier,
    required String password,
  }) async {
    final data = await _api.post('/auth/login', data: {
      'identifier': identifier,
      'password': password,
    }) as Map<String, dynamic>;

    final tokens = data['tokens'] as Map<String, dynamic>;
    await _storage.saveTokens(
      accessToken: tokens['accessToken'] as String,
      refreshToken: tokens['refreshToken'] as String,
    );
    return UserModel.fromJson(data['user'] as Map<String, dynamic>);
  }

  Future<void> requestOtp({
    required String target,
    required String purpose,
  }) async {
    await _api.post('/auth/otp/request', data: {
      'target': target,
      'purpose': purpose,
    });
  }

  Future<void> verifyOtp({
    required String target,
    required String purpose,
    required String code,
  }) async {
    await _api.post('/auth/otp/verify', data: {
      'target': target,
      'purpose': purpose,
      'code': code,
    });
  }

  Future<void> forgotPassword(String identifier) async {
    await _api.post('/auth/forgot-password', data: {'identifier': identifier});
  }

  Future<void> resetPassword({
    required String identifier,
    required String code,
    required String newPassword,
  }) async {
    await _api.post('/auth/reset-password', data: {
      'identifier': identifier,
      'code': code,
      'newPassword': newPassword,
    });
  }

  Future<UserModel?> restoreSession() async {
    final token = await _storage.readAccessToken();
    if (token == null || token.isEmpty) return null;
    try {
      final data = await _api.get('/users/me') as Map<String, dynamic>;
      return UserModel.fromJson(data);
    } catch (_) {
      return null;
    }
  }

  Future<void> logout() async {
    final refreshToken = await _storage.readRefreshToken();
    try {
      await _api.post('/auth/logout', data: {
        if (refreshToken != null) 'refreshToken': refreshToken,
      });
    } finally {
      await _storage.clearTokens();
    }
  }
}

class DiscoveryRepository {
  DiscoveryRepository(this._api);
  final ApiClient _api;

  Future<List<RestaurantModel>> listRestaurants({
    String? search,
    String? type,
    bool pureVeg = false,
    double? minRating,
    int? maxPrepTime,
    String? sort,
  }) async {
    final query = <String, dynamic>{
      if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
      if (type != null && type.isNotEmpty) 'type': type,
      if (pureVeg) 'pureVeg': 'true',
      if (minRating != null) 'minRating': minRating.toString(),
      if (maxPrepTime != null) 'maxPrepTime': maxPrepTime.toString(),
      if (sort != null) 'sort': sort,
    };
    final data = await _api.get('/restaurants', query: query) as List<dynamic>;
    return data
        .map((e) => RestaurantModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<RestaurantModel> getRestaurant(String id) async {
    final data = await _api.get('/restaurants/$id') as Map<String, dynamic>;
    return RestaurantModel.fromJson(data);
  }

  Future<List<MenuSectionModel>> getRestaurantMenu(String restaurantId) async {
    final data =
        await _api.get('/menus/restaurant/$restaurantId') as List<dynamic>;
    return data
        .map((e) => MenuSectionModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<MenuItemModel>> searchFoods(String query,
      {bool pureVeg = false}) async {
    final data = await _api.get('/restaurants/search-foods', query: {
      if (query.trim().isNotEmpty) 'q': query.trim(),
      if (pureVeg) 'pureVeg': 'true',
    }) as List<dynamic>;
    return data
        .map((e) => MenuItemModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<CategoryModel>> listCategories() async {
    final data = await _api.get('/categories') as List<dynamic>;
    return data
        .map((e) => CategoryModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<ReviewModel>> getReviews(String restaurantId) async {
    final data =
        await _api.get('/reviews/restaurant/$restaurantId') as List<dynamic>;
    return data
        .map((e) => ReviewModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}

class CartRepository {
  CartRepository(this._api);
  final ApiClient _api;

  Future<CartSummaryModel> getCart() async {
    final data = await _api.get('/cart') as Map<String, dynamic>;
    return CartSummaryModel.fromJson(data);
  }

  Future<CartSummaryModel> addItem({
    required String menuItemId,
    required int quantity,
    List<String> selectedCustomizationIds = const [],
    String? specialInstructions,
  }) async {
    final data = await _api.post('/cart/items', data: {
      'menuItemId': menuItemId,
      'quantity': quantity,
      'selectedCustomizationIds': selectedCustomizationIds,
      if (specialInstructions != null && specialInstructions.isNotEmpty)
        'specialInstructions': specialInstructions,
    }) as Map<String, dynamic>;
    return CartSummaryModel.fromJson(data);
  }

  Future<CartSummaryModel> updateQuantity(String itemId, int quantity) async {
    final data = await _api.patch('/cart/items/$itemId', data: {
      'quantity': quantity,
    }) as Map<String, dynamic>;
    return CartSummaryModel.fromJson(data);
  }

  Future<CartSummaryModel> applyCoupon(String code) async {
    final data = await _api.post('/cart/apply-coupon', data: {'code': code})
        as Map<String, dynamic>;
    return CartSummaryModel.fromJson(data);
  }

  Future<CartSummaryModel> removeCoupon() async {
    final data = await _api.delete('/cart/coupon') as Map<String, dynamic>;
    return CartSummaryModel.fromJson(data);
  }

  Future<List<CouponModel>> listCoupons({String? restaurantId}) async {
    final data = await _api.get('/coupons', query: {
      if (restaurantId != null) 'restaurantId': restaurantId,
    }) as List<dynamic>;
    return data
        .map((e) => CouponModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}

class OrderRepository {
  OrderRepository(this._api);
  final ApiClient _api;
  static const _uuid = Uuid();

  Future<OrderModel> placeOrder({
    required String addressId,
    String? customerNotes,
    String? idempotencyKey,
  }) async {
    final data = await _api.post(
      '/orders',
      data: {
        'addressId': addressId,
        if (customerNotes != null && customerNotes.isNotEmpty)
          'customerNotes': customerNotes,
      },
      headers: {'Idempotency-Key': idempotencyKey ?? _uuid.v4()},
    ) as Map<String, dynamic>;
    return OrderModel.fromJson(data);
  }

  Future<Map<String, dynamic>> trackOrder(String id) async {
    final data = await _api.get('/orders/$id/track') as Map<String, dynamic>;
    return data;
  }

  Future<Map<String, dynamic>> selectCodPayment(String orderId) async {
    final data = await _api.post('/payments/cod', data: {'orderId': orderId})
        as Map<String, dynamic>;
    return data;
  }

  Future<void> submitReview({
    required String orderId,
    required int restaurantRating,
    int? deliveryRating,
    String? comment,
  }) async {
    await _api.post('/reviews', data: {
      'orderId': orderId,
      'restaurantRating': restaurantRating,
      if (deliveryRating != null) 'deliveryRating': deliveryRating,
      if (comment != null && comment.trim().isNotEmpty) 'comment': comment.trim(),
    });
  }

  Future<List<OrderModel>> listOrders() async {
    final data = await _api.get('/orders') as List<dynamic>;
    return data
        .map((e) => OrderModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<OrderModel> getOrder(String id) async {
    final data = await _api.get('/orders/$id') as Map<String, dynamic>;
    return OrderModel.fromJson(data);
  }

  Future<void> cancelOrder(String id, {String? reason}) async {
    await _api.post('/orders/$id/cancel', data: {
      if (reason != null && reason.isNotEmpty) 'reason': reason,
    });
  }

  Future<CartSummaryModel> reorder(String id) async {
    final data = await _api.post('/orders/$id/reorder') as Map<String, dynamic>;
    return CartSummaryModel.fromJson(data);
  }
}

class ProfileRepository {
  ProfileRepository(this._api);
  final ApiClient _api;

  Future<UserModel> updateProfile({
    String? fullName,
    String? email,
    String? phone,
  }) async {
    final data = await _api.patch('/users/me', data: {
      if (fullName != null) 'fullName': fullName,
      if (email != null) 'email': email,
      if (phone != null) 'phone': phone,
    }) as Map<String, dynamic>;
    return UserModel.fromJson(data);
  }

  Future<List<AddressModel>> listAddresses() async {
    final data = await _api.get('/addresses') as List<dynamic>;
    return data
        .map((e) => AddressModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<AddressModel> addAddress({
    required String label,
    required String addressLine1,
    required String city,
    required String state,
    required String postalCode,
    required double latitude,
    required double longitude,
    bool isDefault = false,
  }) async {
    final data = await _api.post('/addresses', data: {
      'label': label,
      'addressLine1': addressLine1,
      'city': city,
      'state': state,
      'postalCode': postalCode,
      'latitude': latitude,
      'longitude': longitude,
      'isDefault': isDefault,
    }) as Map<String, dynamic>;
    return AddressModel.fromJson(data);
  }

  Future<void> deleteAddress(String id) async {
    await _api.delete('/addresses/$id');
  }

  Future<List<NotificationModel>> listNotifications() async {
    final data = await _api.get('/notifications') as List<dynamic>;
    return data
        .map((e) => NotificationModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> markNotificationRead(String id) async {
    await _api.patch('/notifications/$id/read');
  }

  Future<void> markAllNotificationsRead() async {
    await _api.patch('/notifications/read-all');
  }

  Future<List<Map<String, dynamic>>> listMyTickets() async {
    final data = await _api.get('/support/tickets/my') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> createSupportTicket({
    required String category,
    required String subject,
    required String description,
    String? orderId,
  }) async {
    final data = await _api.post('/support/tickets', data: {
      'category': category,
      'subject': subject,
      'description': description,
      if (orderId != null && orderId.isNotEmpty) 'orderId': orderId,
    }) as Map<String, dynamic>;
    return data;
  }
}

class SubscriptionDiscoveryRepository {
  SubscriptionDiscoveryRepository(this._api);
  final ApiClient _api;

  Future<List<MessProviderModel>> listProviders({String? city}) async {
    final data = await _api.get('/subscriptions/providers', query: {
      if (city != null && city.isNotEmpty) 'city': city,
    }) as List<dynamic>;
    return data
        .map((e) => MessProviderModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<DailyMenuPreviewModel>> listDailyMenus(String providerId) async {
    final data = await _api.get('/subscriptions/providers/$providerId/daily-menus')
        as List<dynamic>;
    return data
        .map((e) => DailyMenuPreviewModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}
