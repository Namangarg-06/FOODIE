import 'package:flutter/material.dart';

class PartnerColors {
  PartnerColors._();

  static const Color primary = Color(0xFF0E7C66);
  static const Color primarySoft = Color(0xFFE6F4F1);
  static const Color accent = Color(0xFFF4A236);
  static const Color accentSoft = Color(0xFFFFF4E3);
  static const Color bg = Color(0xFFF6F8F7);
  static const Color card = Color(0xFFFFFFFF);
  static const Color border = Color(0xFFE2E9E6);
  static const Color text = Color(0xFF171A19);
  static const Color muted = Color(0xFF5D6A66);
  static const Color danger = Color(0xFFD93025);
  static const Color success = Color(0xFF1E8E3E);
  static const Color warning = Color(0xFFEF8C00);
}

class PartnerTheme {
  PartnerTheme._();

  static ThemeData get light => ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: PartnerColors.primary,
          primary: PartnerColors.primary,
          secondary: PartnerColors.accent,
          surface: PartnerColors.card,
        ),
        scaffoldBackgroundColor: PartnerColors.bg,
        appBarTheme: const AppBarTheme(
          backgroundColor: PartnerColors.card,
          foregroundColor: PartnerColors.text,
          elevation: 0,
          scrolledUnderElevation: 0.5,
        ),
        cardTheme: CardThemeData(
          color: PartnerColors.card,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: PartnerColors.border),
          ),
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: PartnerColors.border),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: PartnerColors.border),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: PartnerColors.primary, width: 1.5),
          ),
        ),
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            backgroundColor: PartnerColors.primary,
            foregroundColor: Colors.white,
            minimumSize: const Size.fromHeight(48),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            textStyle: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
      );
}
