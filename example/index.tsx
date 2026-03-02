import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ReactGoogleReviews } from "../src";
import { GoogleReview } from "../src/types/review";

type ReviewSource = "attribute" | "squarespace" | "featurable";

type SquarespaceReview = {
    id: string;
    reviewDate?: string;
    starRating?: number;
    text?: string;
    userFirstName?: string;
    userLastName?: string;
    visible?: boolean;
};

type SquarespaceReviewsResponse = {
    productReviews?: SquarespaceReview[];
    nextPage?: number | null;
};

type SquarespaceSummaryResponse = {
    numberOfReviews?: number;
    averageReviewRating?: number;
};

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

const parsePositiveInteger = (
    value: string | undefined
): number | null => {
    if (!value) return null;

    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) return null;

    return parsed;
};

const clampStarRating = (rating?: number): number => {
    if (typeof rating !== "number" || Number.isNaN(rating)) {
        return 5;
    }

    return Math.max(1, Math.min(5, rating));
};

const toDisplayName = (
    firstName?: string,
    lastName?: string
): string => {
    const fullName = `${firstName?.trim() ?? ""} ${
        lastName?.trim() ?? ""
    }`.trim();

    return fullName || "Anonymous";
};

const mapSquarespaceReview = (
    review: SquarespaceReview,
    index: number
): GoogleReview => {
    const displayName = toDisplayName(
        review.userFirstName,
        review.userLastName
    );

    return {
        reviewId: review.id ?? String(index + 1),
        reviewer: {
            displayName,
            profilePhotoUrl: "",
            isAnonymous: displayName === "Anonymous",
        },
        comment: review.text ?? "",
        starRating: clampStarRating(review.starRating),
        createTime: review.reviewDate ?? new Date().toISOString(),
        updateTime: review.reviewDate ?? new Date().toISOString(),
    };
};

const fetchSquarespacePage = async (
    apiUrl: string,
    page: number
): Promise<SquarespaceReviewsResponse> => {
    const requestUrl = new URL(apiUrl);
    requestUrl.searchParams.set("page", String(page));

    const res = await fetch(requestUrl.toString(), {
        method: "GET",
    });

    if (!res.ok) {
        throw new Error(
            `Failed to fetch Squarespace reviews page ${page} (HTTP ${res.status}).`
        );
    }

    return (await res.json()) as SquarespaceReviewsResponse;
};

const fetchSquarespaceSummary = async (
    summaryUrl: string
): Promise<SquarespaceSummaryResponse> => {
    const res = await fetch(summaryUrl, {
        method: "GET",
    });

    if (!res.ok) {
        throw new Error(
            `Failed to fetch Squarespace reviews summary (HTTP ${res.status}).`
        );
    }

    return (await res.json()) as SquarespaceSummaryResponse;
};

const rootElement = document.getElementById("root");
const configuredSource =
    (rootElement?.dataset.reviewSource as ReviewSource | undefined) ??
    (rootElement?.dataset.reviewItems ? "attribute" : "featurable");
const configuredReviewItems = parseReviewItems(
    rootElement?.dataset.reviewItems
);
const configuredReviewSourceUrl = rootElement?.dataset.reviewSourceUrl;
const configuredReviewSummaryUrl =
    rootElement?.dataset.reviewSummaryUrl;
const configuredReviewLimit = parsePositiveInteger(
    rootElement?.dataset.reviewLimit
);

const App: React.FC<{}> = () => {
    const [reviews, setReviews] = useState<GoogleReview[] | null>(
        configuredSource === "attribute" ? configuredReviewItems : null
    );
    const [totalReviewCount, setTotalReviewCount] = useState<number | null>(
        configuredSource === "attribute" && configuredReviewItems
            ? configuredReviewItems.length
            : null
    );
    const [averageRating, setAverageRating] = useState<number | null>(
        configuredSource === "attribute" && configuredReviewItems
            ? configuredReviewItems.reduce(
                  (sum, review) => sum + review.starRating,
                  0
              ) / configuredReviewItems.length
            : null
    );
    const [isLoading, setIsLoading] = useState(
        configuredSource === "squarespace"
    );
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (configuredSource !== "squarespace") {
            return;
        }

        if (!configuredReviewSourceUrl) {
            setError(
                "Missing data-review-source-url for squarespace source."
            );
            setIsLoading(false);
            return;
        }

        let cancelled = false;

        const loadSquarespaceReviews = async () => {
            try {
                setIsLoading(true);
                setError(null);

                let summaryTotal: number | null = null;
                let summaryAverage: number | null = null;

                if (configuredReviewSummaryUrl) {
                    const summary = await fetchSquarespaceSummary(
                        configuredReviewSummaryUrl
                    );

                    summaryTotal =
                        typeof summary.numberOfReviews === "number"
                            ? summary.numberOfReviews
                            : null;
                    summaryAverage =
                        typeof summary.averageReviewRating === "number"
                            ? summary.averageReviewRating
                            : null;
                }

                const allReviews: GoogleReview[] = [];
                let page = 0;
                const requestedLimit = configuredReviewLimit;
                const targetCount =
                    requestedLimit ?? Number.POSITIVE_INFINITY;

                while (allReviews.length < targetCount) {
                    const pageData = await fetchSquarespacePage(
                        configuredReviewSourceUrl,
                        page
                    );
                    const pageReviews =
                        pageData.productReviews
                            ?.filter((review) => review.visible !== false)
                            .map((review, index) =>
                                mapSquarespaceReview(
                                    review,
                                    allReviews.length + index
                                )
                            ) ?? [];

                    if (pageReviews.length === 0) {
                        break;
                    }

                    allReviews.push(...pageReviews);

                    const nextPage = pageData.nextPage;
                    if (
                        typeof nextPage !== "number" ||
                        nextPage === page
                    ) {
                        break;
                    }

                    page = nextPage;
                }

                const finalReviews = Number.isFinite(targetCount)
                    ? allReviews.slice(0, targetCount)
                    : allReviews;
                const computedAverage =
                    finalReviews.length > 0
                        ? finalReviews.reduce(
                              (sum, review) =>
                                  sum + review.starRating,
                              0
                          ) / finalReviews.length
                        : 5;

                if (!cancelled) {
                    setReviews(finalReviews);
                    setTotalReviewCount(
                        summaryTotal ?? finalReviews.length
                    );
                    setAverageRating(
                        summaryAverage ?? computedAverage
                    );
                    setIsLoading(false);
                }
            } catch (fetchError) {
                if (!cancelled) {
                    setError(
                        fetchError instanceof Error
                            ? fetchError.message
                            : "Failed to load squarespace reviews."
                    );
                    setIsLoading(false);
                }
            }
        };

        loadSquarespaceReviews();

        return () => {
            cancelled = true;
        };
    }, []);

    const sourceTitle =
        configuredSource === "squarespace"
            ? "Squarespace source"
            : "Attribute source";
    const hasResolvedReviews =
        !!reviews &&
        reviews.length > 0 &&
        totalReviewCount !== null &&
        averageRating !== null;

    return (
        <div>
            <h1>React Google Reviews Example</h1>

            {isLoading && configuredSource === "squarespace" && (
                <p>Loading squarespace reviews...</p>
            )}

            {error && <p>{error}</p>}

            {hasResolvedReviews ? (
                <>
                    <h2>Carousel ({sourceTitle})</h2>
                    <ReactGoogleReviews
                        layout="carousel"
                        reviews={reviews}
                    />
                    <h2>Badge ({sourceTitle})</h2>
                    <ReactGoogleReviews
                        layout="badge"
                        reviews={reviews}
                        totalReviewCount={totalReviewCount}
                        averageRating={averageRating}
                    />
                    <h2>Custom ({sourceTitle})</h2>
                    <ReactGoogleReviews
                        layout="custom"
                        reviews={reviews}
                        renderer={(reviews) => (
                            <ul>
                                {reviews.map((review) => (
                                    <li key={review.reviewId ?? review.comment}>
                                        {review.reviewer.displayName}: {review.comment}
                                    </li>
                                ))}
                            </ul>
                        )}
                    />
                </>
            ) : (
                <>
                    <h2>Carousel (Featurable)</h2>
                    <ReactGoogleReviews
                        layout="carousel"
                        featurableId="example"
                    />
                    <h2>Badge (Featurable)</h2>
                    <ReactGoogleReviews
                        layout="badge"
                        featurableId="example"
                    />
                    <h2>Custom (Featurable)</h2>
                    <ReactGoogleReviews
                        layout="custom"
                        featurableId="example"
                        renderer={(reviews) => (
                            <ul>
                                {reviews.map((review) => (
                                    <li key={review.reviewId ?? review.comment}>
                                        {review.reviewer.displayName}: {review.comment}
                                    </li>
                                ))}
                            </ul>
                        )}
                    />
                </>
            )}
        </div>
    );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);
