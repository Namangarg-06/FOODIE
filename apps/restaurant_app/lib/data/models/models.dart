double _d(dynamic v) {
  if (v == null) return 0;
  if (v is num) return v.toDouble();
  return double.tryParse(v.toString()) ?? 0;
}

int _i(dynamic v) {
  if (v == null) return 0;
  if (v is int) return v;
  if (v is num) return v.toInt();
  return int.tryParse(v.toString()) ?? 0;
}

class PartnerDashboardModel {
  const PartnerDashboardModel({
    required this.approvalStatus,
    required this.todayOrders,
    required this.pendingOrders,
    required this.completedOrders,
    required this.cancelledOrders,
    required this.estimatedGrossSales,
    required this.averageOrderValue,
    required this.confirmedPayoutTotal,
    required this.avgRating,
    required this.restaurantCount,
  });

  final String approvalStatus;
  final int todayOrders;
  final int pendingOrders;
  final int completedOrders;
  final int cancelledOrders;
  final double estimatedGrossSales;
  final double averageOrderValue;
  final double confirmedPayoutTotal;
  final double avgRating;
  final int restaurantCount;

  factory PartnerDashboardModel.fromJson(Map<String, dynamic> j) =>
      PartnerDashboardModel(
        approvalStatus: (j['approvalStatus'] ?? 'PENDING').toString(),
        todayOrders: _i(j['todayOrders']),
        pendingOrders: _i(j['pendingOrders']),
        completedOrders: _i(j['completedOrders']),
        cancelledOrders: _i(j['cancelledOrders']),
        estimatedGrossSales: _d(j['estimatedGrossSales']),
        averageOrderValue: _d(j['averageOrderValue']),
        confirmedPayoutTotal: _d(j['confirmedPayoutTotal']),
        avgRating: _d(j['avgRating']),
        restaurantCount: _i(j['restaurantCount']),
      );
}

class PartnerProfileModel {
  const PartnerProfileModel({
    required this.id,
    required this.businessName,
    required this.approvalStatus,
    this.rejectionReason,
    this.ownerPanNumber,
    this.gstNumber,
    this.fssaiNumber,
    this.bankAccountName,
    this.bankAccountNumberMasked,
    this.bankIfscCode,
    this.bankName,
    this.upiId,
    required this.documents,
  });

  final String id;
  final String businessName;
  final String approvalStatus;
  final String? rejectionReason;
  final String? ownerPanNumber;
  final String? gstNumber;
  final String? fssaiNumber;
  final String? bankAccountName;
  final String? bankAccountNumberMasked;
  final String? bankIfscCode;
  final String? bankName;
  final String? upiId;
  final List<PartnerDocModel> documents;

  factory PartnerProfileModel.fromJson(Map<String, dynamic> j) =>
      PartnerProfileModel(
        id: j['id'] as String,
        businessName: (j['businessName'] ?? '').toString(),
        approvalStatus: (j['approvalStatus'] ?? 'PENDING').toString(),
        rejectionReason: j['rejectionReason'] as String?,
        ownerPanNumber: j['ownerPanNumber'] as String?,
        gstNumber: j['gstNumber'] as String?,
        fssaiNumber: j['fssaiNumber'] as String?,
        bankAccountName: j['bankAccountName'] as String?,
        bankAccountNumberMasked: j['bankAccountNumber'] as String?,
        bankIfscCode: j['bankIfscCode'] as String?,
        bankName: j['bankName'] as String?,
        upiId: j['upiId'] as String?,
        documents: (j['documents'] as List<dynamic>? ?? [])
            .map((e) => PartnerDocModel.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class PartnerDocModel {
  const PartnerDocModel({
    required this.id,
    required this.docType,
    required this.status,
    required this.fileUrl,
    this.rejectionReason,
  });

  final String id;
  final String docType;
  final String status;
  final String fileUrl;
  final String? rejectionReason;

  factory PartnerDocModel.fromJson(Map<String, dynamic> j) => PartnerDocModel(
        id: j['id'] as String,
        docType: (j['docType'] ?? '').toString(),
        status: (j['status'] ?? 'PENDING').toString(),
        fileUrl: (j['fileUrl'] ?? '').toString(),
        rejectionReason: j['rejectionReason'] as String?,
      );
}

class PartnerRestaurantModel {
  const PartnerRestaurantModel({
    required this.id,
    required this.name,
    required this.restaurantType,
    required this.approvalStatus,
    required this.isPureVeg,
    required this.isDeliveryEnabled,
    required this.isTemporarilyClosed,
    required this.prepTimeMins,
    required this.minimumOrderAmount,
    this.description,
    this.logoUrl,
    this.bannerUrl,
    this.isOpen = false,
    this.opensAt,
    this.closesAt,
  });

  final String id;
  final String name;
  final String restaurantType;
  final String approvalStatus;
  final bool isPureVeg;
  final bool isDeliveryEnabled;
  final bool isTemporarilyClosed;
  final int prepTimeMins;
  final double minimumOrderAmount;
  final String? description;
  final String? logoUrl;
  final String? bannerUrl;
  final bool isOpen;
  final String? opensAt;
  final String? closesAt;

  factory PartnerRestaurantModel.fromJson(Map<String, dynamic> j) {
    final branches = j['branches'] as List<dynamic>? ?? [];
    final primary =
        branches.isNotEmpty ? branches.first as Map<String, dynamic> : null;
    return PartnerRestaurantModel(
      id: j['id'] as String,
      name: (j['name'] ?? '').toString(),
      restaurantType: (j['restaurantType'] ?? 'RESTAURANT').toString(),
      approvalStatus: (j['approvalStatus'] ?? 'PENDING').toString(),
      isPureVeg: (j['isPureVeg'] ?? false) as bool,
      isDeliveryEnabled: (j['isDeliveryEnabled'] ?? true) as bool,
      isTemporarilyClosed: (j['isTemporarilyClosed'] ?? false) as bool,
      prepTimeMins: _i(j['prepTimeMins']),
      minimumOrderAmount: _d(j['minimumOrderAmount']),
      description: j['description'] as String?,
      logoUrl: j['logoUrl'] as String?,
      bannerUrl: j['bannerUrl'] as String?,
      isOpen: (primary?['isOpen'] ?? false) as bool,
      opensAt: primary?['opensAt'] as String?,
      closesAt: primary?['closesAt'] as String?,
    );
  }
}

class PartnerOrderModel {
  const PartnerOrderModel({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.totalAmount,
    required this.customerName,
    required this.itemSummary,
    this.estimatedPrepMins,
  });

  final String id;
  final String orderNumber;
  final String status;
  final double totalAmount;
  final String customerName;
  final String itemSummary;
  final int? estimatedPrepMins;

  factory PartnerOrderModel.fromJson(Map<String, dynamic> j) {
    final items = (j['items'] as List<dynamic>? ?? [])
        .map((e) {
          final m = e as Map<String, dynamic>;
          return '${m['quantity']}x ${m['itemNameSnapshot']}';
        })
        .join(', ');
    final customer = j['customer'] as Map<String, dynamic>?;
    return PartnerOrderModel(
      id: j['id'] as String,
      orderNumber: (j['orderNumber'] ?? '').toString(),
      status: (j['status'] ?? '').toString(),
      totalAmount: _d(j['totalAmount']),
      customerName: (customer?['fullName'] ?? 'Customer').toString(),
      itemSummary: items,
      estimatedPrepMins: j['estimatedPrepMins'] as int?,
    );
  }
}

class PartnerCategoryModel {
  const PartnerCategoryModel({
    required this.id,
    required this.name,
    required this.items,
  });

  final String id;
  final String name;
  final List<PartnerMenuItemModel> items;

  factory PartnerCategoryModel.fromJson(Map<String, dynamic> j) =>
      PartnerCategoryModel(
        id: j['id'] as String,
        name: (j['name'] ?? '').toString(),
        items: (j['menuItems'] as List<dynamic>? ?? [])
            .map((e) => PartnerMenuItemModel.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class PartnerMenuItemModel {
  const PartnerMenuItemModel({
    required this.id,
    required this.name,
    required this.basePrice,
    required this.foodType,
    required this.isAvailable,
    required this.isRecommended,
    this.description,
    this.imageUrl,
  });

  final String id;
  final String name;
  final double basePrice;
  final String foodType;
  final bool isAvailable;
  final bool isRecommended;
  final String? description;
  final String? imageUrl;

  factory PartnerMenuItemModel.fromJson(Map<String, dynamic> j) =>
      PartnerMenuItemModel(
        id: j['id'] as String,
        name: (j['name'] ?? '').toString(),
        basePrice: _d(j['basePrice']),
        foodType: (j['foodType'] ?? 'VEG').toString(),
        isAvailable: (j['isAvailable'] ?? true) as bool,
        isRecommended: (j['isRecommended'] ?? false) as bool,
        description: j['description'] as String?,
        imageUrl: j['imageUrl'] as String?,
      );
}

class SalesReportModel {
  const SalesReportModel({
    required this.range,
    required this.grossSales,
    required this.estimatedCommission,
    required this.estimatedNetAfterCommission,
    required this.note,
    required this.rows,
  });

  final String range;
  final double grossSales;
  final double estimatedCommission;
  final double estimatedNetAfterCommission;
  final String note;
  final List<Map<String, dynamic>> rows;

  factory SalesReportModel.fromJson(Map<String, dynamic> j) => SalesReportModel(
        range: (j['range'] ?? 'weekly').toString(),
        grossSales: _d(j['grossSales']),
        estimatedCommission: _d(j['estimatedCommission']),
        estimatedNetAfterCommission: _d(j['estimatedNetAfterCommission']),
        note: (j['note'] ?? '').toString(),
        rows: (j['orders'] as List<dynamic>? ?? [])
            .map((e) => e as Map<String, dynamic>)
            .toList(),
      );
}

class PayoutSettlementModel {
  const PayoutSettlementModel({
    required this.id,
    required this.periodStart,
    required this.periodEnd,
    required this.grossSales,
    required this.commissionAmount,
    required this.netPayoutAmount,
    required this.status,
    this.referenceNumber,
  });

  final String id;
  final String periodStart;
  final String periodEnd;
  final double grossSales;
  final double commissionAmount;
  final double netPayoutAmount;
  final String status;
  final String? referenceNumber;

  factory PayoutSettlementModel.fromJson(Map<String, dynamic> j) =>
      PayoutSettlementModel(
        id: j['id'] as String,
        periodStart: j['periodStart'].toString().split('T').first,
        periodEnd: j['periodEnd'].toString().split('T').first,
        grossSales: _d(j['grossSales']),
        commissionAmount: _d(j['commissionAmount']),
        netPayoutAmount: _d(j['netPayoutAmount']),
        status: (j['status'] ?? 'PENDING').toString(),
        referenceNumber: j['referenceNumber'] as String?,
      );
}

class PartnerOfferModel {
  const PartnerOfferModel({
    required this.id,
    required this.code,
    required this.title,
    required this.discountType,
    required this.discountValue,
    required this.isActive,
  });

  final String id;
  final String code;
  final String title;
  final String discountType;
  final double discountValue;
  final bool isActive;

  factory PartnerOfferModel.fromJson(Map<String, dynamic> j) =>
      PartnerOfferModel(
        id: j['id'] as String,
        code: (j['code'] ?? '').toString(),
        title: (j['title'] ?? '').toString(),
        discountType: (j['discountType'] ?? 'PERCENTAGE').toString(),
        discountValue: _d(j['discountValue']),
        isActive: (j['isActive'] ?? true) as bool,
      );
}

class MessProviderPartnerModel {
  const MessProviderPartnerModel({
    required this.id,
    required this.name,
    required this.city,
    required this.approvalStatus,
    required this.subscriptionCapacity,
    required this.mealPlans,
    required this.subscriptionPlans,
  });

  final String id;
  final String name;
  final String city;
  final String approvalStatus;
  final int subscriptionCapacity;
  final List<Map<String, dynamic>> mealPlans;
  final List<Map<String, dynamic>> subscriptionPlans;

  factory MessProviderPartnerModel.fromJson(Map<String, dynamic> j) =>
      MessProviderPartnerModel(
        id: j['id'] as String,
        name: (j['name'] ?? '').toString(),
        city: (j['city'] ?? '').toString(),
        approvalStatus: (j['approvalStatus'] ?? 'PENDING').toString(),
        subscriptionCapacity: _i(j['subscriptionCapacity']),
        mealPlans: (j['mealPlans'] as List<dynamic>? ?? [])
            .map((e) => e as Map<String, dynamic>)
            .toList(),
        subscriptionPlans: (j['subscriptionPlans'] as List<dynamic>? ?? [])
            .map((e) => e as Map<String, dynamic>)
            .toList(),
      );
}
