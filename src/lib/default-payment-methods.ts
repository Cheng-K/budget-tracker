export interface DefaultPaymentMethod {
  name: string;
  sortOrder: number;
  isCreditCard: boolean;
}

/**
 * Seeded for every new user on first sign-in.
 * Mirrors the historical fixed enum labels so existing exports keep reading the same.
 */
export const DEFAULT_PAYMENT_METHODS: DefaultPaymentMethod[] = [
  { name: "Cash", sortOrder: 0, isCreditCard: false },
  { name: "Credit Card", sortOrder: 1, isCreditCard: true },
  { name: "Debit Card", sortOrder: 2, isCreditCard: false },
  { name: "Bank Transfer", sortOrder: 3, isCreditCard: false },
  { name: "Digital Wallet", sortOrder: 4, isCreditCard: false },
  { name: "Other", sortOrder: 5, isCreditCard: false },
];
