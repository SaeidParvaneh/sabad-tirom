
export enum BasketType {
  G_BLACK = "گ.مشکی",
  G_BLUE = "گ.آبی",
  HP_WHITE = "اچ پی سفید",
  HP_RED = "اچ پی قرمز",
  HP_GREEN = "اچ پی سبز",
  K_GREEN = "ک.سبز",
  CONVERTED_GREEN = "تبدیلی سبز",
  CONVERTED_BLACK = "تبدیلی مشکی",
  CUSTOMER_BASKET = "سبد مشتری"
}

export enum MovementType {
  OUT = "خروجی (اجاره)",
  IN = "ورودی (برگشتی)"
}

export interface BasketQuantities {
  [key: string]: number;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  customerId: string;
  type: MovementType;
  date: string;
  quantities: BasketQuantities;
  totalCount: number;
}

export interface BasketBalance {
  basketType: string;
  out: number;
  in: number;
  remaining: number;
}

export interface CustomerSummary {
  customerName: string;
  totalOut: number;
  totalIn: number;
  totalRemaining: number;
  balances: BasketBalance[];
}
