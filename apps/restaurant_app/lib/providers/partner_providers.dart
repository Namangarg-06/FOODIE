import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/network/api_client.dart';
import '../data/models/models.dart';

final partnerTokensProvider = Provider((ref) => PartnerTokenStorage());
final partnerApiProvider = Provider(
  (ref) => PartnerApiClient(ref.watch(partnerTokensProvider)),
);

final partnerAuthProvider = StateProvider<bool>((ref) => false);

final partnerDashboardProvider =
    FutureProvider<PartnerDashboardModel>((ref) async {
  final data = await ref.watch(partnerApiProvider).get('/partner/dashboard')
      as Map<String, dynamic>;
  return PartnerDashboardModel.fromJson(data);
});

final partnerProfileProvider = FutureProvider<PartnerProfileModel>((ref) async {
  final data = await ref.watch(partnerApiProvider).get('/partner/profile')
      as Map<String, dynamic>;
  return PartnerProfileModel.fromJson(data);
});

final partnerRestaurantsProvider =
    FutureProvider<List<PartnerRestaurantModel>>((ref) async {
  final data =
      await ref.watch(partnerApiProvider).get('/partner/restaurants') as List;
  return data
      .map((e) => PartnerRestaurantModel.fromJson(e as Map<String, dynamic>))
      .toList();
});

final partnerOrdersProvider =
    FutureProvider<List<PartnerOrderModel>>((ref) async {
  final data =
      await ref.watch(partnerApiProvider).get('/partner/orders') as List;
  return data
      .map((e) => PartnerOrderModel.fromJson(e as Map<String, dynamic>))
      .toList();
});

final partnerOffersProvider =
    FutureProvider<List<PartnerOfferModel>>((ref) async {
  final data =
      await ref.watch(partnerApiProvider).get('/partner/offers') as List;
  return data
      .map((e) => PartnerOfferModel.fromJson(e as Map<String, dynamic>))
      .toList();
});

final partnerMessProvider =
    FutureProvider<List<MessProviderPartnerModel>>((ref) async {
  final data =
      await ref.watch(partnerApiProvider).get('/partner/mess-providers') as List;
  return data
      .map((e) => MessProviderPartnerModel.fromJson(e as Map<String, dynamic>))
      .toList();
});

final partnerPayoutsProvider =
    FutureProvider<List<PayoutSettlementModel>>((ref) async {
  final data =
      await ref.watch(partnerApiProvider).get('/partner/payouts') as List;
  return data
      .map((e) => PayoutSettlementModel.fromJson(e as Map<String, dynamic>))
      .toList();
});

final salesReportProvider =
    FutureProvider.family<SalesReportModel, String>((ref, range) async {
  final data = await ref
      .watch(partnerApiProvider)
      .get('/partner/reports/sales', query: {'range': range}) as Map<String, dynamic>;
  return SalesReportModel.fromJson(data);
});
