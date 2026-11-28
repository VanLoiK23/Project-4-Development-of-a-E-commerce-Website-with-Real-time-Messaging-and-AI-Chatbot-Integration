export interface CartItem {
  id: string;
  name: string;
  variant: string;
  sku: string;
  image: string;
  price: number;
  quantity: number;
  inStock: boolean;
  stockLabel?: string;
}

export interface CartData {
  items: CartItem[];
  shippingFee: number;
  discount: number;
}
