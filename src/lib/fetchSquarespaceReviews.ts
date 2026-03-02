import { GoogleReview } from "../types/review";

class FetchSquarespaceReviewsError extends Error {
    constructor(message: string, public code?: string) {
        super(message);
        this.name = "FetchSquarespaceReviewsError";
    }
}

interface SquarespaceProductReview {
    id: string;
    reviewDate?: string;
    starRating?: number;
    text?: string;
    visible?: boolean;
    userFirstName?: string;
    userLastName?: string;
}

interface SquarespaceReviewsAPIResponse {
    productReviews?: SquarespaceProductReview[];
    nextPage?: number | null;
}

interface FetchSquarespaceReviewsBaseResponse {
    success: boolean;
}

interface FetchSquarespaceReviewsSuccessResponse extends FetchSquarespaceReviewsBaseResponse {
    success: true;
    reviews: GoogleReview[];
    nextPage: number | null;
}

interface FetchSquarespaceReviewsErrorResponse extends FetchSquarespaceReviewsBaseResponse {
    success: false;
    error: FetchSquarespaceReviewsError;
}

type FetchSquarespaceReviewsResponse =
    | FetchSquarespaceReviewsSuccessResponse
    | FetchSquarespaceReviewsErrorResponse;

const getDisplayName = (firstName?: string, lastName?: string): string => {
    const first = firstName?.trim() ?? "";
    const last = lastName?.trim() ?? "";
    const fullName = `${first} ${last}`.trim();
    return fullName || "Anonymous";
};

const clampStarRating = (value?: number): number => {
    if (typeof value !== "number" || Number.isNaN(value)) {
        return 5;
    }

    return Math.max(1, Math.min(5, value));
};

export const dangerouslyFetchSquarespaceReviews = async (
    apiUrl: string
): Promise<FetchSquarespaceReviewsResponse> => {
    if (typeof window !== "undefined") {
        console.warn(
            "dangerouslyFetchSquarespaceReviews should only be called server-side to avoid exposing private API details."
        );
        return {
            success: false,
            error: new FetchSquarespaceReviewsError(
                "dangerouslyFetchSquarespaceReviews should only be called server-side to avoid exposing private API details."
            ),
        };
    }

    try {
        const res = await fetch(apiUrl, {
            method: "GET",
        });

        if (!res.ok) {
            throw new FetchSquarespaceReviewsError(
                `Failed to fetch Squarespace reviews (HTTP ${res.status})`,
                String(res.status)
            );
        }

        const data = (await res.json()) as SquarespaceReviewsAPIResponse;
        const rawReviews = Array.isArray(data.productReviews)
            ? data.productReviews
            : [];

        const reviews: GoogleReview[] = rawReviews
            .filter((review) => review.visible !== false)
            .map((review) => {
                const displayName = getDisplayName(
                    review.userFirstName,
                    review.userLastName
                );

                return {
                    reviewId: review.id ?? null,
                    reviewer: {
                        isAnonymous: displayName === "Anonymous",
                        displayName,
                        profilePhotoUrl: "",
                    },
                    starRating: clampStarRating(review.starRating),
                    createTime: review.reviewDate ?? null,
                    updateTime: review.reviewDate ?? null,
                    comment: review.text ?? "",
                };
            });

        return {
            success: true,
            reviews,
            nextPage:
                typeof data.nextPage === "number"
                    ? data.nextPage
                    : null,
        };
    } catch (err) {
        if (err instanceof FetchSquarespaceReviewsError) {
            console.error(
                `Error fetching Squarespace reviews: ${err.message} (status: ${err.code})`
            );
            return {
                success: false,
                error: err,
            };
        }

        console.error("Unexpected error occurred:", err);
        return {
            success: false,
            error: new FetchSquarespaceReviewsError(
                "Unexpected error occurred",
                "UNKNOWN"
            ),
        };
    }
};
