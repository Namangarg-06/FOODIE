import 'package:flutter/material.dart';

/// Original BiteRoute visual identity (Grey + Steel Blue Theme):
/// - Primary: Deep Steel Slate Blue (#1E3A5F) — crisp, trustworthy, modern
/// - Accent:  Cool Slate Grey (#64748B) — subtle balanced highlights
/// - Neutral: Soft Grey-Blue Canvas (#EDF2F7) & Deep Slate-Blue Dark Mode
class BiteRouteColors {
  BiteRouteColors._();

  static const Color primary = Color(0xFF1E3A5F);
  static const Color primaryDark = Color(0xFF0F172A);
  static const Color primarySoft = Color(0xFFE2EBF5);
  static const Color accent = Color(0xFF64748B);
  static const Color accentSoft = Color(0xFFE2E8F0);

  static const Color lightBg = Color(0xFFEDF2F7);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightBorder = Color(0xFFCBD5E1);
  static const Color lightText = Color(0xFF0F172A);
  static const Color lightTextMuted = Color(0xFF475569);

  static const Color darkBg = Color(0xFF0F172A);
  static const Color darkSurface = Color(0xFF1E293B);
  static const Color darkBorder = Color(0xFF334155);
  static const Color darkText = Color(0xFFF1F5F9);
  static const Color darkTextMuted = Color(0xFF94A3B8);

  static const Color vegGreen = Color(0xFF1E8E3E);
  static const Color nonVegRed = Color(0xFFC62828);
  static const Color eggAmber = Color(0xFFEF8C00);
  static const Color danger = Color(0xFFD93025);
}

class BiteRouteTheme {
  BiteRouteTheme._();

  static ThemeData get light {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: BiteRouteColors.primary,
      primary: BiteRouteColors.primary,
      secondary: BiteRouteColors.accent,
      surface: BiteRouteColors.lightBg,
      brightness: Brightness.light,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: BiteRouteColors.lightBg,
      appBarTheme: const AppBarTheme(
        backgroundColor: BiteRouteColors.lightBg,
        foregroundColor: BiteRouteColors.lightText,
        elevation: 0,
        scrolledUnderElevation: 0.5,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        color: BiteRouteColors.lightBg,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: BiteRouteColors.lightBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: BiteRouteColors.lightSurface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: BiteRouteColors.lightBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: BiteRouteColors.lightBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: BiteRouteColors.primary, width: 1.5),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: BiteRouteColors.primary,
          foregroundColor: Colors.white,
          elevation: 0,
          minimumSize: const Size.fromHeight(50),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: BiteRouteColors.primary,
          minimumSize: const Size.fromHeight(48),
          side: const BorderSide(color: BiteRouteColors.primary),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: BiteRouteColors.lightBg,
        indicatorColor: BiteRouteColors.primarySoft,
        elevation: 4,
        labelTextStyle: WidgetStateProperty.all(
          const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
        ),
      ),
    );
  }

  static ThemeData get dark {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: BiteRouteColors.primary,
      primary: const Color(0xFFD4D4D8),
      secondary: BiteRouteColors.accent,
      surface: BiteRouteColors.darkSurface,
      brightness: Brightness.dark,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: BiteRouteColors.darkBg,
      appBarTheme: const AppBarTheme(
        backgroundColor: BiteRouteColors.darkBg,
        foregroundColor: BiteRouteColors.darkText,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        color: BiteRouteColors.darkSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: BiteRouteColors.darkBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: BiteRouteColors.darkSurface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: BiteRouteColors.darkBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: BiteRouteColors.darkBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: Color(0xFFD4D4D8), width: 1.5),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: const Color(0xFFD4D4D8),
          foregroundColor: BiteRouteColors.darkBg,
          elevation: 0,
          minimumSize: const Size.fromHeight(50),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
        ),
      ),
    );
  }
}
