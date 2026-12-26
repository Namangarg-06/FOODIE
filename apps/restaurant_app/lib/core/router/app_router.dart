import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../features/auth/partner_auth_screens.dart';
import '../../features/dashboard/dashboard_screen.dart';
import '../../features/menu/menu_management_screen.dart';
import '../../features/mess/mess_management_screen.dart';
import '../../features/orders/partner_orders_screen.dart';
import '../../features/profile/partner_profile_screen.dart';
import '../../features/reports/reports_screen.dart';
import '../../features/reviews/partner_reviews_screen.dart';

final partnerRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => const PartnerWelcomeScreen()),
      GoRoute(path: '/login', builder: (_, __) => const PartnerLoginScreen()),
      GoRoute(path: '/signup', builder: (_, __) => const PartnerSignupScreen()),
      GoRoute(
        path: '/application-status',
        builder: (_, __) => const ApplicationStatusScreen(),
      ),
      GoRoute(
        path: '/dashboard',
        builder: (_, __) => const PartnerDashboardScreen(),
      ),
      GoRoute(
        path: '/orders',
        builder: (_, __) => const PartnerOrdersScreen(),
      ),
      GoRoute(path: '/menu', builder: (_, __) => const MenuManagementScreen()),
      GoRoute(path: '/mess', builder: (_, __) => const MessManagementScreen()),
      GoRoute(path: '/reports', builder: (_, __) => const ReportsScreen()),
      GoRoute(
        path: '/reviews',
        builder: (_, __) => const PartnerReviewsScreen(),
      ),
      GoRoute(
        path: '/profile',
        builder: (_, __) => const PartnerProfileScreen(),
      ),
    ],
  );
});
