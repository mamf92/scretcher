import type { Review } from '@/types/product';
import { Rating } from '@/components/ui/product-info';

export function CustomerReviewsList({ reviews }: { reviews: Review[] }) {
  return (
    <section
      id="reviews"
      className="border-line mt-10 border-t pt-8 md:mt-16 md:grid md:grid-cols-3 md:gap-6 md:pt-12"
    >
      <h2 className="section-title mb-6">Customer reviews</h2>
      <div className="divide-line col-span-2 divide-y">
        {reviews.length === 0 ? (
          <p className="text-muted">No reviews yet.</p>
        ) : (
          reviews.map((review) => (
            <article key={review.id} className="pb-6 not-first:pt-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="font-semibold">{review.username}</h3>
                <Rating rating={review.rating} />
              </div>
              <p className="text-muted max-w-prose leading-7">{review.description}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
