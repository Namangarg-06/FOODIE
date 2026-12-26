import 'package:flutter/material.dart';

class RiderColors {
  RiderColors._();

  static const Color primary = Color(0xFF374151);
  static const Color accent = Color(0xFF6B7280);
  static const Color soft = Color(0xFFF3F4F6);
  static const Color danger = Color(0xFFD93025);
  static const Color success = Color(0xFF1E8E3E);
  static const Color warning = Color(0xFFEF8C00);
}

class RiderTheme {
  RiderTheme._();

  static ThemeData get light => ThemeData(
        useMaterial3: true,
        brightness: Brightness.light,
        colorScheme: ColorScheme.fromSeed(
          seedColor: RiderColors.primary,
          primary: RiderColors.primary,
          secondary: RiderColors.accent,
        ),
        scaffoldBackgroundColor: const Color(0xFFF4F4F5),
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            backgroundColor: RiderColors.primary,
            foregroundColor: Colors.white,
            minimumSize: const Size.fromHeight(52),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          ),
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white,
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
        ),
      );

  static ThemeData get dark => ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        colorScheme: ColorScheme.fromSeed(
          seedColor: RiderColors.primary,
          primary: const Color(0xFFD4D4D8),
          secondary: RiderColors.accent,
          brightness: Brightness.dark,
        ),
        scaffoldBackgroundColor: const Color(0xFF111113),
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            backgroundColor: const Color(0xFFD4D4D8),
            foregroundColor: const Color(0xFF111113),
            minimumSize: const Size.fromHeight(52),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          ),
        ),
      );
}
