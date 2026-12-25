import 'package:biteroute_delivery_app/core/theme/app_theme.dart';
import 'package:biteroute_delivery_app/features/auth/rider_auth_screens.dart';
import 'package:biteroute_delivery_app/providers/rider_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('RiderEarningsModel separates estimated total from confirmed payouts', () {
    final model = RiderEarningsModel.fromJson({
      'range': 'weekly',
      'completedCount': 5,
      'baseEarnings': '250.00',
      'tipsTotal': '40.00',
      'incentivesTotal': '60.00',
      'estimatedTotal': '350.00',
      'confirmedPayoutTotal': '0.00',
      'settlements': [],
    });

    expect(model.estimatedTotal, 350.0);
    expect(model.confirmedPayoutTotal, 0.0);
  });

  testWidgets('RiderLoginScreen validates empty credentials', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: RiderTheme.light,
          home: const RiderLoginScreen(),
        ),
      ),
    );

    await tester.tap(find.text('Sign In'));
    await tester.pump();

    expect(find.text('Required'), findsNWidgets(2));
  });
}
