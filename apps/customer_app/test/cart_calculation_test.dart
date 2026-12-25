import 'package:biteroute_customer_app/data/models/models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('CartSummaryModel.calculateBill', () {
    test('calculates subtotal, GST, delivery fee, platform fee & total', () {
      final bill = CartSummaryModel.calculateBill(
        items: const [
          CartItemModel(
            id: '1',
            menuItemId: 'm1',
            name: 'Paneer Bowl',
            foodType: 'VEG',
            isAvailable: true,
            quantity: 2,
            unitPrice: 200,
            lineTotal: 400,
            selectedOptionNames: [],
          ),
        ],
        discountAmount: 50,
      );

      expect(bill.subtotal, 400);
      expect(bill.discountAmount, 50);
      expect(bill.taxAmount, 17.5); // 5% of 350
      expect(bill.deliveryFee, 30); // under 499 threshold
      expect(bill.platformFee, 5);
      expect(bill.totalAmount, 402.5);
    });

    test('waives delivery fee when discounted subtotal meets threshold', () {
      final bill = CartSummaryModel.calculateBill(
        items: const [
          CartItemModel(
            id: '1',
            menuItemId: 'm1',
            name: 'Family Thali',
            foodType: 'VEG',
            isAvailable: true,
            quantity: 2,
            unitPrice: 300,
            lineTotal: 600,
            selectedOptionNames: [],
          ),
        ],
      );

      expect(bill.deliveryFee, 0);
      expect(bill.totalAmount, 635); // 600 + 30 GST + 5 platform
    });
  });
}
