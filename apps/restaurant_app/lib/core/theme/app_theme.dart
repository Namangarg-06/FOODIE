import 'package:flutter/material.dart';

class PartnerColors {
  PartnerColors._();

  static const Color primary = Color(0xFF1E3A5F);
  static const Color primarySoft = Color(0xFFE2EBF5);
  static const Color accent = Color(0xFF64748B);
  static const Color accentSoft = Color(0xFFE2E8F0);
  static const Color bg = Color(0xFFEDF2F7);
  static const Color card = Color(0xFFFFFFFF);
  static const Color border = Color(0xFFCBD5E1);
  static const Color text = Color(0xFF0F172A);
  static const Color muted = Color(0xFF475569);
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
