# Review Data Flow

This document explains where review data comes from, how it is normalized, and what schema the UI consumes.

## Canonical review schema used by UI

Defined in `src/types/review.ts`:

```ts
type GoogleReview = {
  reviewId: string | null;
  reviewer: {
    profilePhotoUrl: string;
    displayName: string;
    isAnonymous: boolean;
  };
  starRating: number;
  comment: string;
  createTime: string | null;
  updateTime: string | null;
};
```

This is the shape consumed by `ReactGoogleReviews` and child UI components like `ReviewCard`.

## Alternative schema from Featurable v2

Also defined in `src/types/review.ts` as `GoogleReviewV2`.

Highlights:
- `id`, `platform`
- nested `author`
- nested `rating` object (`value`, `max`)
- `text`, `originalText`
- `publishedAt`, `updatedAt`, `createdAt`

When using widget API version `v2`, responses are transformed into `GoogleReview` for backwards compatibility.

## Review sources

### 0) HTML attribute (`data-review-items`)

In app/example bootstraps, if the root element contains `data-review-items` (JSON array), that data is parsed into `GoogleReview[]` and used directly.

Current bootstrap files supporting this:
- `src/app/index.tsx`
- `example/index.tsx`

Behavior:
- If `data-review-items` exists and parses to a non-empty array, widget renders from that data.
- If attribute is missing/invalid/empty, widget falls back to `featurableId` API fetch flow.

### 1) Featurable API (client-side fetch)

In `src/components/ReactGoogleReviews/ReactGoogleReviews.tsx`, when `featurableId` is provided:
- Builds URL: `https://featurable.com/api/${version}/widgets/${featurableId}`
- Fetches response in `useEffect`
- If `version === 'v2'`, normalizes via `transformV2ResponseToV1`
- Sets:
  - `reviews`
  - `profileUrl`
  - `totalReviewCount`
  - `averageRating`

### 2) Google Places API helper (server-side)

In `src/lib/fetchPlaceReviews.ts`:
- `dangerouslyFetchPlaceReviews(placeId, apiKey)`
- Calls Google Place Details endpoint with `fields=reviews`
- Maps Google raw review payload to `GoogleReview[]`
- Returns `{ success: true, reviews }` or `{ success: false, error }`

> Important: this helper warns/fails in browser contexts to avoid exposing API keys.

### 3) Squarespace product reviews API helper (server-side)

In `src/lib/fetchSquarespaceReviews.ts`:
- `dangerouslyFetchSquarespaceReviews(apiUrl)`
- Calls your Squarespace product reviews endpoint
- Maps Squarespace payload into `GoogleReview[]`
  - `id` -> `reviewId`
  - `reviewDate` -> `createTime` and `updateTime`
  - `text` -> `comment`
  - `starRating` -> `starRating`
  - `userFirstName` + `userLastName` -> `reviewer.displayName`
- Returns `{ success: true, reviews, nextPage }` or `{ success: false, error }`

This helper supports responses like:

```json
{
  "productReviews": [
    {
      "id": "69a37fdaf8e0de60b556df9e",
      "reviewDate": "2026-02-28T23:52:58.055Z",
      "starRating": 5,
      "text": "...",
      "userFirstName": "Marina",
      "userLastName": "Reardigan"
    }
  ],
  "nextPage": 1
}
```

## Normalization path

`src/utils/apiTransformers.ts` contains:
- `transformV2ReviewToV1(reviewV2)`
- `transformV2ResponseToV1(responseV2)`
- `isV2Response(response)` type guard

This keeps UI rendering logic largely stable while supporting both Featurable v1 and v2.

## Final review processing before render

Inside `ReactGoogleReviews.tsx`, reviews may be additionally processed by props:
- `hideEmptyReviews` — filters out blank comments
- `disableTranslation` — strips translation markers in comment text

The processed `GoogleReview[]` is passed to:
- `Carousel` (layout `carousel`)
- `Badge` (layout `badge`, plus aggregate metrics)
- `renderer` callback (layout `custom`)
