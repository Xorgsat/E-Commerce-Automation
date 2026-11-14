export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface UserAddress {
  street: string;
  house_number?: string;
  city: string;
  state?: string;
  country: string;
  postal_code?: string;
}

export interface UserProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  dob?: string;
  phone?: string;
  address?: UserAddress;
  role?: string | null;
}

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  dob: string;
  address: UserAddress;
  phone: string;
  email: string;
  password: string;
}
