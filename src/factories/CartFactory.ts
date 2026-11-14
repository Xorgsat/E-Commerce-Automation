import { GuestInvoicePayload, PaymentMethod } from '@models/invoice.types';
import { AddressFactory } from './AddressFactory';
import { CustomerFactory } from './CustomerFactory';

export class CartFactory {
  /**
   * Generates payment details appropriate for the specified payment method.
   */
  static createPaymentDetails(method: PaymentMethod): Record<string, unknown> {
    switch (method) {
      case 'bank-transfer':
        return {
          bank_name: 'Toolshop Demo Bank',
          account_name: 'Test Customer',
          account_number: 'NL99BANK0123456789'
        };
      case 'credit-card':
        return {
          credit_card_number: '4111111111111111',
          expiration_date: '12/28',
          cvv: '123',
          card_holder_name: 'Test Customer'
        };
      case 'buy-now-pay-later':
        return {
          monthly_installments: '3'
        };
      case 'gift-card':
        return {
          gift_card_number: 'GC-1234-5678-9012',
          validation_code: '1234'
        };
      case 'cash-on-delivery':
      default:
        return {};
    }
  }

  /**
   * Generates a complete guest invoice payload for fast API-driven checkout testing.
   */
  static createGuestInvoicePayload(cartId: string, method: PaymentMethod = 'cash-on-delivery'): GuestInvoicePayload {
    const address = AddressFactory.createValidAddress('NL');
    const guest = CustomerFactory.createGuestCustomer();

    return {
      cart_id: cartId,
      billing_street: address.street,
      billing_city: address.city,
      billing_state: address.state,
      billing_country: address.country,
      billing_postal_code: address.postal_code,
      payment_method: method,
      payment_details: this.createPaymentDetails(method),
      guest_email: guest.email,
      guest_first_name: guest.firstName,
      guest_last_name: guest.lastName
    };
  }
}
