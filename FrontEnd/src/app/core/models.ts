export type CategoryKey = 'sarees' | 'bridal' | 'lehengas' | 'suits' | 'kurtis';
export type Occasion = 'wedding' | 'festive' | 'party' | 'daily';
export type FabricType = 'Silk' | 'Banarasi' | 'Tissue' | 'Cotton' | 'Georgette' | 'Chanderi';
export type ProductTag = 'new' | 'bestseller' | 'sale';

export interface Category {
  key: CategoryKey;
  label: string;
  blurb: string;
  image: string;
  crop?: string;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: number;
  name: string;
  category: CategoryKey;
  occasions: Occasion[];
  fabricType: FabricType;
  price: number;
  mrp: number;
  rating: number;
  reviews: number;
  /** Unsplash photo id, or a full URL / `/products/...` path for your own photos. */
  image: string;
  /** Optional extra image params (e.g. a zoomed crop) for Unsplash photos. */
  crop?: string | null;
  colors: ProductColor[];
  sizes: string[];
  tags: ProductTag[];
  description: string;
  fabric: string;
  /** Units available (from the API). */
  stock?: number;
  isActive?: boolean;
}

export interface CartItem {
  productId: number;
  size: string;
  color: string;
  qty: number;
}

export interface CartLine extends CartItem {
  product: Product;
  lineTotal: number;
}
