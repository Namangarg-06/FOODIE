import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/network/api_client.dart';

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

class RiderDashboardModel {
  const RiderDashboardModel({
    required this.approvalStatus,
    required this.isOnline,
    required this.locationConsentGranted,
    required this.todayCompletedCount,
    required this.todayEstimatedEarnings,
    required this.weeklyEstimatedEarnings,
    required this.confirmedPayoutTotal,
    required this.availableRequestsCount,
    required this.avgRating,
    this.activeDelivery,
  });

  final String approvalStatus;
  final bool isOnline;
  final bool locationConsentGranted;
  final int todayCompletedCount;
  final double todayEstimatedEarnings;
  final double weeklyEstimatedEarnings;
  final double confirmedPayoutTotal;
  final int availableRequestsCount;
  final double avgRating;
  final Map<String, dynamic>? activeDelivery;

  factory RiderDashboardModel.fromJson(Map<String, dynamic> j) =>
      RiderDashboardModel(
        approvalStatus: (j['approvalStatus'] ?? 'PENDING').toString(),
        isOnline: (j['isOnline'] ?? false) as bool,
        locationConsentGranted: (j['locationConsentGranted'] ?? false) as bool,
        todayCompletedCount: _i(j['todayCompletedCount']),
        todayEstimatedEarnings: _d(j['todayEstimatedEarnings']),
        weeklyEstimatedEarnings: _d(j['weeklyEstimatedEarnings']),
        confirmedPayoutTotal: _d(j['confirmedPayoutTotal']),
        availableRequestsCount: _i(j['availableRequestsCount']),
        avgRating: _d(j['avgRating']),
        activeDelivery: j['activeDelivery'] as Map<String, dynamic>?,
      );
}

class RiderEarningsModel {
  const RiderEarningsModel({
    required this.range,
    required this.completedCount,
    required this.baseEarnings,
    required this.tipsTotal,
    required this.incentivesTotal,
    required this.estimatedTotal,
    required this.confirmedPayoutTotal,
    required this.settlements,
  });

  final String range;
  final int completedCount;
  final double baseEarnings;
  final double tipsTotal;
  final double incentivesTotal;
  final double estimatedTotal;
  final double confirmedPayoutTotal;
  final List<Map<String, dynamic>> settlements;

  factory RiderEarningsModel.fromJson(Map<String, dynamic> j) =>
      RiderEarningsModel(
        range: (j['range'] ?? 'weekly').toString(),
        completedCount: _i(j['completedCount']),
        baseEarnings: _d(j['baseEarnings']),
        tipsTotal: _d(j['tipsTotal']),
        incentivesTotal: _d(j['incentivesTotal']),
        estimatedTotal: _d(j['estimatedTotal']),
        confirmedPayoutTotal: _d(j['confirmedPayoutTotal']),
        settlements: (j['settlements'] as List<dynamic>? ?? [])
            .map((e) => e as Map<String, dynamic>)
            .toList(),
      );
}

final riderTokensProvider = Provider((ref) => RiderTokenStorage());
final riderApiProvider = Provider(
  (ref) => RiderApiClient(ref.watch(riderTokensProvider)),
);
final riderThemeModeProvider = StateProvider<ThemeMode>((ref) => ThemeMode.light);

final riderDashboardProvider = FutureProvider<RiderDashboardModel>((ref) async {
  final data = await ref.watch(riderApiProvider).get('/delivery/dashboard')
      as Map<String, dynamic>;
  return RiderDashboardModel.fromJson(data);
});

final riderOffersProvider = FutureProvider<List<Map<String, dynamic>>>((ref) async {
  final data = await ref.watch(riderApiProvider).get('/delivery/offers') as List;
  return data.map((e) => e as Map<String, dynamic>).toList();
});

final riderHistoryProvider = FutureProvider<List<Map<String, dynamic>>>((ref) async {
  final data =
      await ref.watch(riderApiProvider).get('/delivery/assignments') as List;
  return data.map((e) => e as Map<String, dynamic>).toList();
});

final riderProfileProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  return await ref.watch(riderApiProvider).get('/delivery/profile')
      as Map<String, dynamic>;
});

final riderEarningsProvider =
    FutureProvider.family<RiderEarningsModel, String>((ref, range) async {
  final data = await ref
      .watch(riderApiProvider)
      .get('/delivery/earnings', query: {'range': range}) as Map<String, dynamic>;
  return RiderEarningsModel.fromJson(data);
});
