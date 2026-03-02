import { ReactGoogleReviews } from "./components";
import "./css/index.css";
import { dangerouslyFetchPlaceReviews } from "./lib/fetchPlaceReviews";
import { dangerouslyFetchSquarespaceReviews } from "./lib/fetchSquarespaceReviews";
import { FeaturableAPIResponse, GoogleReview } from "./types/review";

export {
    dangerouslyFetchPlaceReviews,
    dangerouslyFetchSquarespaceReviews,
    FeaturableAPIResponse,
    GoogleReview as ReactGoogleReview,
    ReactGoogleReviews,
};
