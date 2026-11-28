import { CartData } from "@/types/cart";

export const MOCK_CART: CartData = {
  shippingFee: 0,
  discount: 200000,
  items: [
    {
      id: "iphone-15-pro",
      name: "iPhone 15 Pro",
      variant: "Titan Tự nhiên · 256 GB",
      sku: "SKU: IP15P-256-NAT",
      image: "/images/iphone-xr.png",
      price: 27490000,
      quantity: 1,
      inStock: true,
    },
    {
      id: "galaxy-s24",
      name: "Samsung Galaxy S24",
      variant: "Xám Than · 256 GB",
      sku: "SKU: SGS24-256-GRAY",
      image: "/images/ecommerce-phone.webp",
      price: 19800000,
      quantity: 1,
      inStock: true,
    },
    {
      id: "xiaomi-14",
      name: "Xiaomi 14",
      variant: "Trắng · 256 GB",
      sku: "SKU: XM14-256-WHT",
      image: "/images/ecommerce-mobile.jpg",
      price: 22000000,
      quantity: 1,
      inStock: true,
    },
  ],
};
