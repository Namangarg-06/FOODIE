double _asDouble(dynamic v, [double fallback = 0.0]) {
  if (v == null) return fallback;
  if (v is num) return v.toDouble();
  return double.tryParse(v.toString()) ?? fallback;
}

int _asInt(dynamic v, [int fallback = 0]) {
  if (v == null) return fallback;
  if (v is int) return v;
  if (v is num) return v.toInt();
  return int.tryParse(v.toString()) ?? fallback;
}

class UserModel {
  const UserModel({
    required this.id,
    required this.fullName,
    this.email,
    this.phone,
    required this.role,
    required this.isVerified,
    this.emailVerifiedAt,
    this.phoneVerifiedAt,
  });

  final String id;
  final String fullName;
  final String? email;
  final String? phone;
  final String role;
  final bool isVerified;
  final String? emailVerifiedAt;
  final String? phoneVerifiedAt;

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
        id: json['id'] as String,
        fullName: (json['fullName'] ?? '') as String,
        email: json['email'] as String?,
        phone: json['phone'] as String?,
        role: (json['role'] ?? 'CUSTOMER') as String,
        isVerified: (json['isVerified'] ?? false) as bool,
        emailVerifiedAt: json['emailVerifiedAt']?.toString(),
        phoneVerifiedAt: json['phoneVerifiedAt']?.toString(),
      );
}

class AddressModel {
  const AddressModel({
    required this.id,
    required this.label,
    required this.addressLine1,
    this.addressLine2,
    this.landmark,
    required this.city,
    required this.state,
    required this.postalCode,
    required this.latitude,
    required this.longitude,
    required this.isDefault,
  });

  final String id;
  final String label;
  final String addressLine1;
  final String? addressLine2;
  final String? landmark;
  final String city;
  final String state;
  final String postalCode;
  final double latitude;
  final double longitude;
  final bool isDefault;

  String get shortAddress => '$addressLine1, $city';

  factory AddressModel.fromJson(Map<String, dynamic> json) => AddressModel(
        id: json['id'] as String,
        label: (json['label'] ?? 'Home') as String,
        addressLine1: (json['addressLine1'] ?? '') as String,
        addressLine2: json['addressLine2'] as String?,
        landmark: json['landmark'] as String?,
        city: (json['city'] ?? '') as String,
        state: (json['state'] ?? '') as String,
        postalCode: (json['postalCode'] ?? '') as String,
        latitude: _asDouble(json['latitude']),
        longitude: _asDouble(json['longitude']),
        isDefault: (json['isDefault'] ?? false) as bool,
      );
}

class RestaurantModel {
  const RestaurantModel({
    required this.id,
    required this.name,
    required this.slug,
    required this.restaurantType,
    this.description,
    this.logoUrl,
    this.bannerUrl,
    required this.isPureVeg,
    required this.avgRating,
    required this.ratingCount,
    required this.prepTimeMins,
    this.city,
    this.isOpen = true,
  });

  final String id;
  final String name;
  final String slug;
  final String restaurantType;
  final String? description;
  final String? logoUrl;
  final String? bannerUrl;
  final bool isPureVeg;
  final double avgRating;
  final int ratingCount;
  final int prepTimeMins;
  final String? city;
  final bool isOpen;

  factory RestaurantModel.fromJson(Map<String, dynamic> json) {
    final branches = json['branches'] as List<dynamic>?;
    final primary = branches != null && branches.isNotEmpty
        ? branches.first as Map<String, dynamic>
        : null;

    return RestaurantModel(
      id: json['id'] as String,
      name: (json['name'] ?? '') as String,
      slug: (json['slug'] ?? '') as String,
      restaurantType: (json['restaurantType'] ?? 'RESTAURANT') as String,
      description: json['description'] as String?,
      logoUrl: json['logoUrl'] as String?,
      bannerUrl: json['bannerUrl'] as String?,
      isPureVeg: (json['isPureVeg'] ?? false) as bool,
      avgRating: _asDouble(json['avgRating']),
      ratingCount: _asInt(json['ratingCount']),
      prepTimeMins: _asInt(json['prepTimeMins'], 25),
      city: primary?['city'] as String?,
      isOpen: (primary?['isOpen'] ?? true) as bool,
    );
  }
}

class CategoryModel {
  const CategoryModel({
    required this.id,
    required this.name,
    required this.slug,
    this.imageUrl,
  });

  final String id;
  final String name;
  final String slug;
  final String? imageUrl;

  factory CategoryModel.fromJson(Map<String, dynamic> json) => CategoryModel(
        id: json['id'] as String,
        name: (json['name'] ?? '') as String,
        slug: (json['slug'] ?? '') as String,
        imageUrl: json['imageUrl'] as String?,
      );
}

class CustomizationOptionModel {
  const CustomizationOptionModel({
    required this.id,
    required this.name,
    required this.priceDelta,
    required this.isDefault,
    required this.isAvailable,
  });

  final String id;
  final String name;
  final double priceDelta;
  final bool isDefault;
  final bool isAvailable;

  factory CustomizationOptionModel.fromJson(Map<String, dynamic> json) =>
      CustomizationOptionModel(
        id: json['id'] as String,
        name: (json['name'] ?? '') as String,
        priceDelta: _asDouble(json['priceDelta']),
        isDefault: (json['isDefault'] ?? false) as bool,
        isAvailable: (json['isAvailable'] ?? true) as bool,
      );
}

class CustomizationGroupModel {
  const CustomizationGroupModel({
    required this.id,
    required this.name,
    required this.isRequired,
    required this.minSelect,
    required this.maxSelect,
    required this.options,
  });

  final String id;
  final String name;
  final bool isRequired;
  final int minSelect;
  final int maxSelect;
  final List<CustomizationOptionModel> options;

  factory CustomizationGroupModel.fromJson(Map<String, dynamic> json) =>
      CustomizationGroupModel(
        id: json['id'] as String,
        name: (json['name'] ?? '') as String,
        isRequired: (json['isRequired'] ?? false) as bool,
        minSelect: _asInt(json['minSelect']),
        maxSelect: _asInt(json['maxSelect'], 1),
        options: (json['options'] as List<dynamic>? ?? [])
            .map((o) => CustomizationOptionModel.fromJson(o as Map<String, dynamic>))
            .toList(),
      );
}

class MenuItemModel {
  const MenuItemModel({
    required this.id,
    required this.restaurantId,
    required this.name,
    this.description,
    this.imageUrl,
    required this.basePrice,
    required this.foodType,
    required this.isAvailable,
    required this.isRecommended,
    required this.customizationGroups,
    this.restaurantName,
  });

  final String id;
  final String restaurantId;
  final String name;
  final String? description;
  final String? imageUrl;
  final double basePrice;
  final String foodType;
  final bool isAvailable;
  final bool isRecommended;
  final List<CustomizationGroupModel> customizationGroups;
  final String? restaurantName;

  factory MenuItemModel.fromJson(Map<String, dynamic> json) => MenuItemModel(
        id: json['id'] as String,
        restaurantId: (json['restaurantId'] ?? '') as String,
        name: (json['name'] ?? '') as String,
        description: json['description'] as String?,
        imageUrl: json['imageUrl'] as String?,
        basePrice: _asDouble(json['basePrice']),
        foodType: (json['foodType'] ?? 'VEG') as String,
        isAvailable: (json['isAvailable'] ?? true) as bool,
        isRecommended: (json['isRecommended'] ?? false) as bool,
        customizationGroups:
            (json['customizationGroups'] as List<dynamic>? ?? [])
                .map((g) =>
                    CustomizationGroupModel.fromJson(g as Map<String, dynamic>))
                .toList(),
        restaurantName: (json['restaurant'] as Map<String, dynamic>?)?['name']
            as String?,
      );
}

class MenuSectionModel {
  const MenuSectionModel({
    required this.id,
    required this.name,
    required this.items,
  });

  final String id;
  final String name;
  final List<MenuItemModel> items;

  factory MenuSectionModel.fromJson(Map<String, dynamic> json) =>
      MenuSectionModel(
        id: json['id'] as String,
        name: (json['name'] ?? '') as String,
        items: (json['menuItems'] as List<dynamic>? ?? [])
            .map((i) => MenuItemModel.fromJson(i as Map<String, dynamic>))
            .toList(),
      );
}

class CartItemModel {
  const CartItemModel({
    required this.id,
    required this.menuItemId,
    required this.name,
    this.imageUrl,
    required this.foodType,
    required this.isAvailable,
    required this.quantity,
    required this.unitPrice,
    required this.lineTotal,
    required this.selectedOptionNames,
  });

  final String id;
  final String menuItemId;
  final String name;
  final String? imageUrl;
  final String foodType;
  final bool isAvailable;
  final int quantity;
  final double unitPrice;
  final double lineTotal;
  final List<String> selectedOptionNames;

  factory CartItemModel.fromJson(Map<String, dynamic> json) => CartItemModel(
        id: json['id'] as String,
        menuItemId: json['menuItemId'] as String,
        name: (json['name'] ?? '') as String,
        imageUrl: json['imageUrl'] as String?,
        foodType: (json['foodType'] ?? 'VEG') as String,
        isAvailable: (json['isAvailable'] ?? true) as bool,
        quantity: _asInt(json['quantity'], 1),
        unitPrice: _asDouble(json['unitPrice']),
        lineTotal: _asDouble(json['lineTotal']),
        selectedOptionNames: (json['selectedOptions'] as List<dynamic>? ?? [])
            .map((o) => (o as Map<String, dynamic>)['name'].toString())
            .toList(),
      );
}

class CartSummaryModel {
  const CartSummaryModel({
    this.restaurantId,
    this.restaurantName,
    this.couponCode,
    required this.items,
    required this.subtotal,
    required this.discountAmount,
    required this.taxAmount,
    required this.deliveryFee,
    required this.platformFee,
    required this.totalAmount,
  });

  final String? restaurantId;
  final String? restaurantName;
  final String? couponCode;
  final List<CartItemModel> items;
  final double subtotal;
  final double discountAmount;
  final double taxAmount;
  final double deliveryFee;
  final double platformFee;
  final double totalAmount;

  int get totalItemCount => items.fold(0, (sum, i) => sum + i.quantity);

  static const empty = CartSummaryModel(
    items: [],
    subtotal: 0,
    discountAmount: 0,
    taxAmount: 0,
    deliveryFee: 0,
    platformFee: 0,
    totalAmount: 0,
  );

  /// Pure local calculator used by unit tests & UI previews before server response.
  /// Final checkout always uses server-calculated totals from NestJS.
  static CartSummaryModel calculateBill({
    required List<CartItemModel> items,
    double discountAmount = 0,
    double taxRate = 0.05,
    double baseDeliveryFee = 30,
    double freeDeliveryThreshold = 499,
    double platformFee = 5,
  }) {
    final subtotal =
        items.fold<double>(0, (sum, i) => sum + (i.unitPrice * i.quantity));
    final clampedDiscount = discountAmount.clamp(0.0, subtotal).toDouble();
    final discounted = (subtotal - clampedDiscount).clamp(0.0, double.infinity);
    final tax = double.parse((discounted * taxRate).toStringAsFixed(2));
    final delivery =
        items.isEmpty || discounted >= freeDeliveryThreshold ? 0.0 : baseDeliveryFee;
    final platform = items.isEmpty ? 0.0 : platformFee;
    final total =
        double.parse((discounted + tax + delivery + platform).toStringAsFixed(2));

    return CartSummaryModel(
      items: items,
      subtotal: double.parse(subtotal.toStringAsFixed(2)),
      discountAmount: double.parse(clampedDiscount.toStringAsFixed(2)),
      taxAmount: tax,
      deliveryFee: delivery,
      platformFee: platform,
      totalAmount: total,
    );
  }

  factory CartSummaryModel.fromJson(Map<String, dynamic> json) {
    final rest = json['restaurant'] as Map<String, dynamic>?;
    final coupon = json['coupon'] as Map<String, dynamic>?;
    return CartSummaryModel(
      restaurantId: json['restaurantId'] as String?,
      restaurantName: rest?['name'] as String?,
      couponCode: coupon?['code'] as String?,
      items: (json['items'] as List<dynamic>? ?? [])
          .map((i) => CartItemModel.fromJson(i as Map<String, dynamic>))
          .toList(),
      subtotal: _asDouble(json['subtotal']),
      discountAmount: _asDouble(json['discountAmount']),
      taxAmount: _asDouble(json['taxAmount']),
      deliveryFee: _asDouble(json['deliveryFee']),
      platformFee: _asDouble(json['platformFee']),
      totalAmount: _asDouble(json['totalAmount']),
    );
  }
}

class OrderModel {
  const OrderModel({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.totalAmount,
    required this.subtotal,
    required this.taxAmount,
    required this.deliveryFee,
    required this.discountAmount,
    required this.restaurantName,
    required this.createdAt,
    required this.itemNames,
    this.deliveryOtp,
  });

  final String id;
  final String orderNumber;
  final String status;
  final double totalAmount;
  final double subtotal;
  final double taxAmount;
  final double deliveryFee;
  final double discountAmount;
  final String restaurantName;
  final String createdAt;
  final List<String> itemNames;
  final String? deliveryOtp;

  bool get isActive => !const [
        'DELIVERED',
        'CANCELLED',
        'REJECTED',
        'FAILED_DELIVERY',
        'REFUNDED',
      ].contains(status);

  bool get isCancellable =>
      const ['PENDING_PAYMENT', 'PLACED', 'ACCEPTED'].contains(status);

  factory OrderModel.fromJson(Map<String, dynamic> json) {
    final rest = json['restaurant'] as Map<String, dynamic>?;
    final items = json['items'] as List<dynamic>? ?? [];
    return OrderModel(
      id: json['id'] as String,
      orderNumber: (json['orderNumber'] ?? '') as String,
      status: (json['status'] ?? 'PENDING_PAYMENT') as String,
      totalAmount: _asDouble(json['totalAmount']),
      subtotal: _asDouble(json['subtotal']),
      taxAmount: _asDouble(json['taxAmount']),
      deliveryFee: _asDouble(json['deliveryFee']),
      discountAmount: _asDouble(json['discountAmount']),
      restaurantName: (rest?['name'] ?? 'Restaurant') as String,
      createdAt: (json['createdAt'] ?? '') as String,
      itemNames: items
          .map((i) {
            final m = i as Map<String, dynamic>;
            return '${m['quantity']}x ${m['itemNameSnapshot']}';
          })
          .toList(),
      deliveryOtp: json['deliveryOtp'] as String?,
    );
  }
}

class CouponModel {
  const CouponModel({
    required this.id,
    required this.code,
    required this.title,
    this.description,
    required this.minOrderAmount,
  });

  final String id;
  final String code;
  final String title;
  final String? description;
  final double minOrderAmount;

  factory CouponModel.fromJson(Map<String, dynamic> json) => CouponModel(
        id: json['id'] as String,
        code: (json['code'] ?? '') as String,
        title: (json['title'] ?? '') as String,
        description: json['description'] as String?,
        minOrderAmount: _asDouble(json['minOrderAmount']),
      );
}

class MessProviderModel {
  const MessProviderModel({
    required this.id,
    required this.name,
    this.description,
    required this.city,
    required this.isPureVeg,
    required this.avgRating,
    required this.deliveryRadiusKm,
    required this.plans,
  });

  final String id;
  final String name;
  final String? description;
  final String city;
  final bool isPureVeg;
  final double avgRating;
  final double deliveryRadiusKm;
  final List<SubscriptionPlanPreview> plans;

  factory MessProviderModel.fromJson(Map<String, dynamic> json) =>
      MessProviderModel(
        id: json['id'] as String,
        name: (json['name'] ?? '') as String,
        description: json['description'] as String?,
        city: (json['city'] ?? '') as String,
        isPureVeg: (json['isPureVeg'] ?? true) as bool,
        avgRating: _asDouble(json['avgRating']),
        deliveryRadiusKm: _asDouble(json['deliveryRadiusKm'], 5),
        plans: (json['subscriptionPlans'] as List<dynamic>? ?? [])
            .map((p) =>
                SubscriptionPlanPreview.fromJson(p as Map<String, dynamic>))
            .toList(),
      );
}

class SubscriptionPlanPreview {
  const SubscriptionPlanPreview({
    required this.id,
    required this.name,
    required this.durationType,
    required this.durationDays,
    required this.price,
    required this.maxSkipMeals,
  });

  final String id;
  final String name;
  final String durationType;
  final int durationDays;
  final double price;
  final int maxSkipMeals;

  factory SubscriptionPlanPreview.fromJson(Map<String, dynamic> json) =>
      SubscriptionPlanPreview(
        id: json['id'] as String,
        name: (json['name'] ?? '') as String,
        durationType: (json['durationType'] ?? 'MONTHLY') as String,
        durationDays: _asInt(json['durationDays'], 30),
        price: _asDouble(json['price']),
        maxSkipMeals: _asInt(json['maxSkipMeals'], 0),
      );
}

class DailyMenuPreviewModel {
  const DailyMenuPreviewModel({
    required this.id,
    required this.menuDate,
    required this.mealSlot,
    required this.title,
    required this.itemsDescription,
    required this.foodType,
  });

  final String id;
  final String menuDate;
  final String mealSlot;
  final String title;
  final String itemsDescription;
  final String foodType;

  factory DailyMenuPreviewModel.fromJson(Map<String, dynamic> json) =>
      DailyMenuPreviewModel(
        id: json['id'] as String,
        menuDate: (json['menuDate'] ?? '').toString().split('T').first,
        mealSlot: (json['mealSlot'] ?? 'LUNCH') as String,
        title: (json['title'] ?? '') as String,
        itemsDescription: (json['itemsDescription'] ?? '') as String,
        foodType: (json['foodType'] ?? 'VEG') as String,
      );
}

class ReviewModel {
  const ReviewModel({
    required this.id,
    required this.restaurantRating,
    this.comment,
    required this.customerName,
    required this.createdAt,
  });

  final String id;
  final int restaurantRating;
  final String? comment;
  final String customerName;
  final String createdAt;

  factory ReviewModel.fromJson(Map<String, dynamic> json) => ReviewModel(
        id: json['id'] as String,
        restaurantRating: _asInt(json['restaurantRating'], 5),
        comment: json['comment'] as String?,
        customerName:
            ((json['customer'] as Map<String, dynamic>?)?['fullName'] ??
                'Customer') as String,
        createdAt: (json['createdAt'] ?? '') as String,
      );
}

class NotificationModel {
  const NotificationModel({
    required this.id,
    required this.title,
    required this.body,
    required this.isRead,
    required this.createdAt,
  });

  final String id;
  final String title;
  final String body;
  final bool isRead;
  final String createdAt;

  factory NotificationModel.fromJson(Map<String, dynamic> json) =>
      NotificationModel(
        id: json['id'] as String,
        title: (json['title'] ?? '') as String,
        body: (json['body'] ?? '') as String,
        isRead: (json['isRead'] ?? false) as bool,
        createdAt: (json['createdAt'] ?? '') as String,
      );
}
