import 'package:biteroute_customer_app/core/theme/app_theme.dart';
import 'package:biteroute_customer_app/features/auth/auth_screens.dart';
import 'package:biteroute_customer_app/features/onboarding/onboarding_screens.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('WelcomeScreen displays BiteRoute branding and CTAs', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: BiteRouteTheme.light,
        home: const WelcomeScreen(),
      ),
    );

    expect(find.text('Get Started'), findsOneWidget);
    expect(find.text('I already have an account'), findsOneWidget);
  });

  testWidgets('LoginScreen validates empty credentials before calling API', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: BiteRouteTheme.light,
          home: const LoginScreen(),
        ),
      ),
    );

    await tester.tap(find.text('Sign In'));
    await tester.pump();

    expect(find.text('Enter email or phone'), findsOneWidget);
    expect(find.text('Enter your password'), findsOneWidget);
  });
}
