export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  in_stock: boolean;
  is_location_offer?: boolean;
  is_rental?: boolean;
  is_eco_friendly?: boolean;
  co2_rating?: string;
  category?: Category;
  brand?: Brand;
  product_image?: ProductImage;
}

export interface Category {
  id: string;
  name: string;
  slug?: string;
  parent_id?: string | null;
}

export interface Brand {
  id: string;
  name: string;
  slug?: string;
}

export interface ProductImage {
  id: string;
  file_name: string;
  title: string;
}

export interface PaginatedResponse<T> {
  current_page: number;
  data: T[];
  from: number;
  last_page: number;
  per_page: number;
  to: number;
  total: number;
}
