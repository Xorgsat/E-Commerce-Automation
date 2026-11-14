import { Product } from './product.types';

export interface CartItem {
  id?: string;
  cart_id?: string;
  product_id: string;
  quantity: number;
  discount_percentage?: number | null;
  product?: Product;
}

export interface Cart {
  id: string;
  additional_discount_percentage?: number | null;
  lat?: number | null;
  lng?: number | null;
  cart_items: CartItem[];
}

export interface AddItemToCartPayload {
  product_id: string;
  quantity: number;
}
