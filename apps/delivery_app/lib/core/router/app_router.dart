import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../features/active/active_delivery_screen.dart';
import '../../features/auth/rider_auth_screens.dart';
import '../../features/dashboard/rider_dashboard_screen.dart';
import '../../features/earnings/rider_earnings_screen.dart';
import '../../features/history/rider_history_screen.dart';
import '../../features/profile/rider_profile_screen.dart';
import '../../features/support/rider_support_notifications_screens.dart';

final riderRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => const RiderWelcomeScreen()),
      GoRoute(path: '/login', builder: (_, __) => const RiderLoginScreen()),
      GoRoute(path: '/signup', builder: (_, __) => const RiderSignupScreen()),
      GoRoute(
        path: '/dashboard',
        builder: (_, __) => const RiderDashboardScreen(),
      ),
      GoRoute(
        path: '/active',
        builder: (_, __) => const ActiveDeliveryScreen(),
      ),
      GoRoute(
        path: '/earnings',
        builder: (_, __) => const RiderEarningsScreen(),
      ),
      GoRoute(
        path: '/history',
        builder: (_, __) => const RiderHistoryScreen(),
      ),
      GoRoute(
        path: '/profile',
        builder: (_, __) => const RiderProfileScreen(),
      ),
      GoRoute(
        path: '/notifications',
        builder: (_, __) => const RiderNotificationsScreen(),
      ),
      GoRoute(
        path: '/support',
        builder: (_, __) => const RiderSupportScreen(),
      ),
    ],
  );
});
