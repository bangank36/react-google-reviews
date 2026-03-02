import React from "react";
import { createRoot } from "react-dom/client";
import { ReactGoogleReviews } from "../src";
import { GoogleReview } from "../src/types/review";

const parseReviewItems = (
    value: string | undefined
): GoogleReview[] | null => {
    if (!value) return null;

    try {
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed) || parsed.length === 0) return null;

        return parsed.map((item, index) => {
            const review = item as Partial<GoogleReview>;
            const reviewer = review.reviewer ?? {
                displayName: "Anonymous",
                profilePhotoUrl: "",
                isAnonymous: true,
            };

            return {
                reviewId: review.reviewId ?? String(index + 1),
                reviewer: {
                    displayName: reviewer.displayName ?? "Anonymous",
                    profilePhotoUrl: reviewer.profilePhotoUrl ?? "",
                    isAnonymous: reviewer.isAnonymous ?? !reviewer.displayName,
                },
                comment: review.comment ?? "",
                starRating: Math.max(
                    1,
                    Math.min(5, review.starRating ?? 5)
                ),
                createTime: review.createTime ?? new Date().toISOString(),
                updateTime: review.updateTime ?? new Date().toISOString(),
            };
        });
    } catch {
        return null;
    }
};

const App: React.FC<{}> = () => {
    const rootElement = document.getElementById("root");
    const reviewItems = parseReviewItems(
        rootElement?.dataset.reviewItems
    );
    const averageRating =
        reviewItems && reviewItems.length > 0
            ? reviewItems.reduce(
                  (sum, review) => sum + review.starRating,
                  0
              ) / reviewItems.length
            : null;

    return (
        <div>
            <h1>React Google Reviews Example</h1>
            {reviewItems ? (
                <>
                    <ReactGoogleReviews
                        layout="carousel"
                        reviews={reviewItems}
                    />
                    <ReactGoogleReviews
                        layout="badge"
                        reviews={reviewItems}
                        totalReviewCount={reviewItems.length}
                        averageRating={averageRating ?? 5}
                    />
                </>
            ) : (
                <>
                    <ReactGoogleReviews
                        layout="carousel"
                        featurableId="example"
                    />
                    <ReactGoogleReviews
                        layout="badge"
                        featurableId="example"
                    />
                </>
            )}
        </div>
    );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);
