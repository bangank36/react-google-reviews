import { createRoot } from 'react-dom/client';
import { ReactGoogleReviews } from '../components';
import { GoogleReview } from '../types/review';

const parseReviewItems = (value: string | undefined): GoogleReview[] | null => {
    if (!value) return null;

    try {
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed) || parsed.length === 0) return null;

        return parsed.map((item, index) => {
            const review = item as Partial<GoogleReview>;
            const reviewer = review.reviewer ?? {
                displayName: 'Anonymous',
                profilePhotoUrl: '',
                isAnonymous: true,
            };

            return {
                reviewId: review.reviewId ?? String(index + 1),
                reviewer: {
                    displayName: reviewer.displayName ?? 'Anonymous',
                    profilePhotoUrl: reviewer.profilePhotoUrl ?? '',
                    isAnonymous: reviewer.isAnonymous ?? !reviewer.displayName,
                },
                starRating: Math.max(1, Math.min(5, review.starRating ?? 5)),
                comment: review.comment ?? '',
                createTime: review.createTime ?? new Date().toISOString(),
                updateTime: review.updateTime ?? new Date().toISOString(),
            };
        });
    } catch {
        return null;
    }
};

const container = document.getElementById('root')!;
const root = createRoot(container);
const reviewItems = parseReviewItems(container.dataset.reviewItems);
const averageRating =
    reviewItems && reviewItems.length > 0
        ? reviewItems.reduce((sum, review) => sum + review.starRating, 0) / reviewItems.length
        : null;

root.render(
    <div>
        <h1>react-google-reviews</h1>

        {reviewItems ? (
            <>
                <h2>Carousel from data-review-items:</h2>
                <ReactGoogleReviews layout="carousel" reviews={reviewItems} />

                <h2>Badge from data-review-items:</h2>
                <ReactGoogleReviews
                    layout="badge"
                    reviews={reviewItems}
                    totalReviewCount={reviewItems.length}
                    averageRating={averageRating ?? 5}
                />
            </>
        ) : (
            <>
                <h2>Carousel v1:</h2>
                <ReactGoogleReviews featurableId="example" layout="carousel" widgetVersion="v1" />

                <h2>Badge v1:</h2>
                <ReactGoogleReviews featurableId="example" layout="badge" widgetVersion="v1" />

                <h2>Carousel v2:</h2>
                <ReactGoogleReviews featurableId="example" layout="carousel" widgetVersion="v2" />

                <h2>Badge v2:</h2>
                <ReactGoogleReviews featurableId="example" layout="badge" widgetVersion="v2" />
            </>
        )}
    </div>
);
