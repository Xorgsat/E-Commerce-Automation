export type PaymentMethod =
  | 'bank-transfer'
  | 'cash-on-delivery'
  | 'credit-card'
  | 'buy-now-pay-later'
  | 'gift-card';

export interface InvoiceLine {
  id?: string;
  invoice_id?: string;
  product_id: string;
  unit_price: number;
  quantity: number;
  discount_percentage?: number | null;
  discounted_price?: number | null;
}

export interface Invoice {
  id: string;
  user_id?: string | null;
  invoice_number: string;
  invoice_date: string;
  status: string | null;
  total: number;
  subtotal?: number;
  billing_street: string;
  billing_city: string;
  billing_state?: string;
  billing_country: string;
  billing_postal_code?: string;
  additional_discount_percentage?: number | null;
  additional_discount_amount?: number | null;
  eco_discount_percentage?: number | null;
  eco_discount_amount?: number | null;
  invoicelines?: InvoiceLine[];
}

export interface GuestInvoicePayload {
  billing_street: string;
  billing_city: string;
  billing_state?: string;
  billing_country: string;
  billing_postal_code?: string;
  payment_method: PaymentMethod;
  payment_details: Record<string, unknown>;
  cart_id: string;
  guest_email: string;
  guest_first_name: string;
  guest_last_name: string;
}

export interface AuthInvoicePayload {
  billing_street: string;
  billing_city: string;
  billing_state?: string;
  billing_country: string;
  billing_postal_code?: string;
  payment_method: PaymentMethod;
  payment_details: Record<string, unknown>;
  cart_id: string;
}

export interface PdfStatusResponse {
  status: 'INITIATED' | 'IN_PROGRESS' | 'COMPLETED' | 'NOT_INITIATED';
}
