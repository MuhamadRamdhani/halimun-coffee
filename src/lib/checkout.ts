// State returned by the placeOrder server action
export type PlaceOrderState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  token?: string;
  priceChanged?: boolean;
};
