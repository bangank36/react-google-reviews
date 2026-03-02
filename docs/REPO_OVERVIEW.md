# Repository Overview

This repository publishes the `react-google-reviews` package, a React component library for rendering Google reviews in `badge`, `carousel`, or `custom` layouts.

## High-level layout

- `src/index.ts` — public package exports.
- `src/components/` — UI components (`ReactGoogleReviews`, `Badge`, `Carousel`, `ReviewCard`, etc.).
- `src/lib/` — server-side helper utilities (`dangerouslyFetchPlaceReviews`).
- `src/types/` — shared TypeScript types for reviews and style props.
- `src/utils/` — data transformation and display helpers.
- `src/css/` — bundled styles.
- `example/` and `src/app/` — local demo app wiring.
- `public/` — static assets used in docs/examples.

## Main entry points

- Public exports are defined in `src/index.ts`:
  - `ReactGoogleReviews`
  - `dangerouslyFetchPlaceReviews`
  - `ReactGoogleReview` type alias (`GoogleReview`)
  - `FeaturableAPIResponse` type

- Main runtime component: `src/components/ReactGoogleReviews/ReactGoogleReviews.tsx`
  - Accepts either:
    - `featurableId` (fetches reviews client-side from Featurable API)
    - `reviews` (caller provides reviews manually, often from server-side Google Places fetch)
  - Handles loading/error state and renders selected layout.

## Build and dev commands

From `package.json`:

- `npm run start` — starts webpack dev server for local example.
- `npm run dev` — rollup watch build.
- `npm run build` — production rollup build.

## Where to look first

- Feature behavior and props: `src/components/ReactGoogleReviews/ReactGoogleReviews.tsx`
- Review rendering details: `src/components/ReviewCard/ReviewCard.tsx`
- Response compatibility (v2 -> v1): `src/utils/apiTransformers.ts`
- Review model definitions: `src/types/review.ts`
- Google Places fetch helper: `src/lib/fetchPlaceReviews.ts`
- Squarespace fetch helper: `src/lib/fetchSquarespaceReviews.ts`
