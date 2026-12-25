import 'package:flutter/material.dart';

/// Original BiteRoute visual identity:
/// - Primary: Deep Emerald Teal (#0E7C66) — fresh, trustworthy, distinct from red/orange apps
/// - Accent:  Warm Saffron Gold (#F4A236) — appetizing highlights & offers
/// - Neutral: Crisp White & Deep Slate Charcoal
class BiteRouteColors {
  BiteRouteColors._();

  static const Color primary = Color(0xFF0E7C66);
  static const Color primaryDark = Color(0xFF0A5C4B);
  static const Color primarySoft = Color(0xFFE6F4F1);
  static const Color accent = Color(0xFFF4A236);
  static const Color accentSoft = Color(0xFFFFF4E3);

  static const Color lightBg = Color(0xFFFFFFFF);
  static const Color lightSurface = Color(0xFFF6F8F7);
  static const Color lightBorder = Color(0xFFE4EAE8);
  static const Color lightText = Color(0xFF171A19);
  static const Color lightTextMuted = Color(0xFF5D6A66);

  static const Color darkBg = Color(0xFF101413);
  static const Color darkSurface = Color(0xFF181F1D);
  static const Color darkBorder = Color(0xFF283330);
  static const Color darkText = Color(0xFFF2F6F5);
  static const Color darkTextMuted = Color(0xFF9AA8A3);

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
      primary: const Color(0xFF28B598),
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
          borderSide: const BorderSide(color: Color(0xFF28B598), width: 1.5),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: const Color(0xFF28B598),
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
