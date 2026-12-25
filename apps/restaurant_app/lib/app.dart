import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/config/app_config.dart';
import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';

class BiteRoutePartnerApp extends ConsumerWidget {
  const BiteRoutePartnerApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp.router(
      title: PartnerConfig.appName,
      debugShowCheckedModeBanner: false,
      theme: PartnerTheme.light,
      routerConfig: ref.watch(partnerRouterProvider),
    );
  }
}
