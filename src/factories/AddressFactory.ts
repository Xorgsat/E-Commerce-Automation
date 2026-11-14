import { UserAddress } from '@models/auth.types';

export class AddressFactory {
  /**
   * Verified address presets satisfying backend AddressMatchesCountry validation.
   */
  private static readonly PRESETS: Record<string, UserAddress> = {
    NL: {
      street: 'Autarboulevard 147',
      city: 'Stroe',
      state: 'Groningen',
      country: 'NL',
      postal_code: '1011AB'
    },
    US: {
      street: '100 Rodeo Drive',
      city: 'Beverly Hills',
      state: 'CA',
      country: 'US',
      postal_code: '90210'
    }
  };

  /**
   * Generates a valid address guaranteed to pass postcode-lookup cross-checks.
   */
  static createValidAddress(country: 'NL' | 'US' = 'NL', overrides?: Partial<UserAddress>): UserAddress {
    const base: UserAddress = this.PRESETS[country] || {
      street: 'Autarboulevard 147',
      city: 'Stroe',
      state: 'Groningen',
      country: 'NL',
      postal_code: '1011AB'
    };
    return {
      street: overrides?.street ?? base.street,
      city: overrides?.city ?? base.city,
      country: overrides?.country ?? base.country,
      state: overrides?.state ?? base.state,
      postal_code: overrides?.postal_code ?? base.postal_code,
      house_number: overrides?.house_number ?? base.house_number
    };
  }

  /**
   * Generates an intentionally invalid address with mismatched country/city
   * to test backend validation rules (HTTP 422).
   */
  static createMismatchedAddress(): UserAddress {
    return {
      street: 'Piccadilly Circus 1',
      city: 'London', // Mismatch for NL
      state: 'Groningen',
      country: 'NL',
      postal_code: '1011AB'
    };
  }
}
