import 'package:biteroute_restaurant_app/core/theme/app_theme.dart';
import 'package:biteroute_restaurant_app/data/models/models.dart';
import 'package:biteroute_restaurant_app/features/auth/partner_auth_screens.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('PartnerDashboardModel keeps estimated sales separate from confirmed payouts', () {
    final model = PartnerDashboardModel.fromJson({
      'approvalStatus': 'PENDING',
      'todayOrders': 4,
      'pendingOrders': 1,
      'completedOrders': 3,
      'cancelledOrders': 0,
      'estimatedGrossSales': '1250.50',
      'averageOrderValue': '416.83',
      'confirmedPayoutTotal': '0.00',
      'avgRating': '4.60',
      'restaurantCount': 1,
    });

    expect(model.approvalStatus, 'PENDING');
    expect(model.estimatedGrossSales, 1250.50);
    expect(model.confirmedPayoutTotal, 0.0);
  });

  testWidgets('PartnerLoginScreen validates empty credentials', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: PartnerTheme.light,
          home: const PartnerLoginScreen(),
        ),
      ),
    );

    await tester.tap(find.text('Sign In'));
    await tester.pump();

    expect(find.text('Required'), findsNWidgets(2));
  });
}
