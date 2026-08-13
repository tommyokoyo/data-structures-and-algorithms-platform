# V1.9.1 Introduction Onboarding Audit

## Reusable without change

- `packages/algorithms/src/learning/catalog.ts` already owns learning groups, sidebar items, route metadata, and progression ordering.
- `LearningShell` renders catalog-derived desktop navigation, mobile drawer navigation, active link state, and progression links without route-specific branching.
- Theme tokens in `apps/web/app/globals.css` support light, dark, and system preferences through semantic CSS variables.
- Sorting registry and exported sorting metadata provide canonical algorithm titles, descriptions, and complexity profiles.
- Existing content patterns use rounded cards, semantic headings, descriptive links, accessible buttons, and text labels in addition to color.

## Requires onboarding extension

- The catalog needed a new `Start Here` group and an `Introduction` concept entry at `/learn/introduction`.
- Progression needed a first item before Bubble Sort, making Introduction previous-less and Bubble Sort's previous lesson Introduction.
- The web app needed a dedicated Introduction route and feature composition because the page is orientation-driven, not trace-driven.

## Content-shell requirement

- The shared `LearningShell` is sufficient for navigation and progression.
- Introduction should use a standalone content shell inside `LearningShell`, with sections for definitions, examples, complexity intuition, platform usage, visual semantics, and the suggested path.
- The page should avoid the sorting playback store because it does not execute a sorting algorithm.

## Navigation change

- New conceptual navigation order: Start Here, Fundamentals, Data Structures, Sorting.
- Sidebar item label is exactly `Introduction`.
- Route is `/learn/introduction`.
- The learning path derives from catalog progression rather than duplicated sidebar JSX.

## Interactive teaching opportunity

- A small maximum-value walkthrough fits onboarding better than the full algorithm playback engine.
- The demo can be local React state with deterministic previous, next, and restart controls.
- It should show current value, best value so far, comparison, and decision for `4, 9, 2, 7`.

## Mobile concern

- The Introduction page includes several dense sections, so tables and grids need wrapping or `overflow-x-auto`.
- The maximum demo values need fixed minimum dimensions and wrapping.
- The theme control sits fixed at the lower-left; bottom CTAs need enough page space and should not rely on full-width fixed controls.
- The existing drawer should continue to show grouped navigation and active Introduction state.

## Deferred concern

- No generic CMS or reusable onboarding-content architecture is needed for one conceptual page.
- No Introduction presenter registry entry is required unless future conceptual lessons need a shared presenter contract.
- Heap Sort remains upcoming and should not be linked as an available route.
- Binary Search, Dijkstra's Algorithm, recurrence solving, proofs, accounts, progress tracking, and persistent quizzes remain out of scope.
