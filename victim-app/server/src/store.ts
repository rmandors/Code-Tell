import { seedProducts, seedReviews } from "./demo-data.js";
import type { Review, Store } from "./types.js";

export function createLocalStore(): Store {
  let products = seedProducts.map((product) => ({ ...product }));
  let reviews = seedReviews();

  return {
    async listProducts() {
      return products.map((product) => ({ ...product }));
    },
    async listReviews(productId) {
      return reviews
        .filter((review) => !productId || review.productId === productId)
        .map((review) => ({ ...review }));
    },
    async addReview(input) {
      const review: Review = {
        id: reviews.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        productId: input.productId,
        author: input.author,
        body: input.body,
        flagged: false,
        createdAt: new Date().toISOString(),
      };
      reviews = [...reviews, review];
      return { ...review };
    },
    async flagReview(reviewId) {
      const found = reviews.find((review) => review.id === reviewId);
      if (!found) return null;
      found.flagged = true;
      return { ...found };
    },
    async reset() {
      products = seedProducts.map((product) => ({ ...product }));
      reviews = seedReviews();
    },
  };
}
