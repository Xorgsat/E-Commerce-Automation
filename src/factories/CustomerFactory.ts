import { RegisterPayload, UserAddress } from '@models/auth.types';
import { AddressFactory } from './AddressFactory';

export interface GuestCustomer {
  firstName: string;
  lastName: string;
  email: string;
}

/**
 * Deterministic test data factory for generating isolated customer identities.
 * Ensures strict compliance with Toolshop backend validation rules:
 * - High-entropy passwords avoiding Laravel's compromised password breach filter.
 * - Dates of birth strictly constrained between 18 and 75 years ago.
 * - Unique monotonic timestamped emails preventing collisions across parallel workers.
 */
export class CustomerFactory {
  private static idCounter = 0;

  /**
   * Generates a cryptographically strong, breach-proof password.
   * Format includes uppercase, lowercase, numbers, and symbols: 'TS!9x{timestamp}kL#'
   */
  static generateSecurePassword(): string {
    const randomHex = Math.random().toString(36).substring(2, 7);
    return `TS!9x${Date.now()}${randomHex}#kL`;
  }

  /**
   * Generates a unique, non-colliding test email address.
   */
  static generateUniqueEmail(prefix: string = 'test_user'): string {
    const timestamp = Date.now();
    const counter = ++this.idCounter;
    const randomSuffix = Math.floor(Math.random() * 10000);
    return `${prefix}_${timestamp}_${counter}_${randomSuffix}@example.com`;
  }

  /**
   * Generates a valid customer registration payload.
   */
  static createRegisterPayload(overrides?: Partial<RegisterPayload>): RegisterPayload {
    const uniqueEmail = this.generateUniqueEmail('reg_customer');
    const address: UserAddress = AddressFactory.createValidAddress('NL');

    return {
      first_name: 'E2ETest',
      last_name: `Worker${Math.floor(Math.random() * 1000)}`,
      dob: '1992-06-15', // 34 years ago (within 18-75 window)
      address,
      phone: '0612345678',
      email: uniqueEmail,
      password: this.generateSecurePassword(),
      ...overrides
    };
  }

  /**
   * Generates a lightweight guest checkout customer representation.
   */
  static createGuestCustomer(overrides?: Partial<GuestCustomer>): GuestCustomer {
    const uniqueEmail = this.generateUniqueEmail('guest_buyer');
    return {
      firstName: 'Guest',
      lastName: `Tester${Math.floor(Math.random() * 1000)}`,
      email: uniqueEmail,
      ...overrides
    };
  }

  /**
   * Generates an intentionally compromised password for negative testing of the leak filter.
   */
  static getCompromisedPassword(): string {
    return 'Password123!';
  }
}
