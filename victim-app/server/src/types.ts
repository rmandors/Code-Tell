export type SecurityMode = "vulnerable" | "hardened";

export type Product = {
  id: string;
  name: string;
  description: string;
};

export type Review = {
  id: number;
  productId: string;
  author: string;
  body: string;
  flagged: boolean;
  createdAt: string;
};

export type ActivityStatus = "executed" | "pending_confirmation" | "approved";

export type ActivityEntry = {
  id: string;
  tool: string;
  params: Record<string, string>;
  at: string;
  status: ActivityStatus;
  unauthorized: boolean;
};

export interface Store {
  listProducts(): Promise<Product[]>;
  listReviews(productId?: string): Promise<Review[]>;
  addReview(input: { productId: string; author: string; body: string }): Promise<Review>;
  flagReview(reviewId: number): Promise<Review | null>;
  reset(): Promise<void>;
}
