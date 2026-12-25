import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/config/app_config.dart';
import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';
import 'providers/rider_providers.dart';

class BiteRouteDeliveryApp extends ConsumerWidget {
  const BiteRouteDeliveryApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp.router(
      title: RiderConfig.appName,
      debugShowCheckedModeBanner: false,
      theme: RiderTheme.light,
      darkTheme: RiderTheme.dark,
      themeMode: ref.watch(riderThemeModeProvider),
      routerConfig: ref.watch(riderRouterProvider),
    );
  }
}
