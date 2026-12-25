import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../features/auth/auth_screens.dart';
import '../../features/cart/cart_screen.dart';
import '../../features/home/home_screen.dart';
import '../../features/onboarding/onboarding_screens.dart';
import '../../features/orders/orders_screens.dart';
import '../../features/profile/profile_screens.dart';
import '../../features/restaurant/restaurant_detail_screen.dart';
import '../../features/search/search_screen.dart';
import '../../features/subscriptions/mess_discovery_screen.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => const SplashScreen()),
      GoRoute(path: '/welcome', builder: (_, __) => const WelcomeScreen()),
      GoRoute(path: '/onboarding', builder: (_, __) => const OnboardingScreen()),
      GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/signup', builder: (_, __) => const SignupScreen()),
      GoRoute(
        path: '/verify-otp',
        builder: (_, state) => OtpVerificationScreen(
          target: state.uri.queryParameters['target'] ?? '',
          purpose: state.uri.queryParameters['purpose'] ?? 'EMAIL_VERIFICATION',
        ),
      ),
      GoRoute(
        path: '/forgot-password',
        builder: (_, __) => const ForgotPasswordScreen(),
      ),
      GoRoute(
        path: '/reset-password',
        builder: (_, state) => ResetPasswordScreen(
          identifier: state.uri.queryParameters['identifier'] ?? '',
        ),
      ),
      GoRoute(path: '/home', builder: (_, __) => const HomeShell()),
      GoRoute(
        path: '/search',
        builder: (_, state) => SearchScreen(
          initialQuery: state.uri.queryParameters['q'] ?? '',
        ),
      ),
      GoRoute(
        path: '/restaurant/:id',
        builder: (_, state) => RestaurantDetailScreen(
          restaurantId: state.pathParameters['id'] ?? '',
        ),
      ),
      GoRoute(path: '/cart', builder: (_, __) => const CartScreen()),
      GoRoute(path: '/orders', builder: (_, __) => const OrdersListScreen()),
      GoRoute(
        path: '/orders/:id',
        builder: (_, state) => OrderDetailScreen(
          orderId: state.pathParameters['id'] ?? '',
          showConfirmed: state.uri.queryParameters['confirmed'] == 'true',
        ),
      ),
      GoRoute(path: '/tiffins', builder: (_, __) => const MessDiscoveryScreen()),
      GoRoute(path: '/profile', builder: (_, __) => const ProfileScreen()),
      GoRoute(path: '/addresses', builder: (_, __) => const AddressesScreen()),
      GoRoute(path: '/coupons', builder: (_, __) => const CouponsScreen()),
      GoRoute(
        path: '/notifications',
        builder: (_, __) => const NotificationsScreen(),
      ),
      GoRoute(path: '/support', builder: (_, __) => const SupportScreen()),
    ],
  );
});
