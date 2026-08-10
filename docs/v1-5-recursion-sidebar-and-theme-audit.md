# V1.5 Audit: Recursion, Sidebar Navigation, and Theme Control

## Reusable without change

- The pnpm workspace already separates `apps/web`, `packages/algorithms`, and `packages/algorithm-engine`.
- Sorting algorithm behavior and metadata remain registry-owned in `sortingAlgorithmRegistry`.
- Source language contracts, semantic source mappings, prediction evaluation, and playback state transitions were reusable.
- The theme provider already persisted `system`, `light`, and `dark` in `localStorage` and applied root attributes.

## Requires generic extension

- `AlgorithmExecutionTrace` needed a generic event type so non-array traces can use replay helpers.
- Learning navigation needed a higher-level catalog that can combine concepts and algorithms without moving algorithm behavior.
- Progression links needed catalog order instead of sorting sibling order.

## Current horizontal-navigation dependency

- `ReferenceDemo` rendered `LessonNavigation` with sorting-only siblings near the top of each lesson.
- V1.5 retires that top navigation in favor of `LearningShell`, which renders grouped navigation from catalog metadata.

## Theme-control migration requirement

- `ThemeControl` was mounted inside the global header as radio inputs.
- V1.5 moves it after page content as a fixed bottom-left SVG-triggered menu.

## Mobile risk

- The previous horizontal nav could overflow on small screens.
- The new shell uses a persistent desktop sidebar and a mobile drawer with Escape handling, focus containment, and body scroll control.
- Source blocks still require horizontal scrolling for long code lines.

## Recursion engine requirement

- Array snapshots were too specific for recursion.
- V1.5 adds reusable call-stack events, stack-frame snapshots, counters, active/waiting/returning states, and deterministic frame IDs.

## Potential layout conflict

- A viewport-fixed theme control can overlap sidebar content.
- The final CSS keeps it bottom-left with high z-index and mobile safe-area insets; the sidebar content scrolls independently.

## Deferred concern

- Merge Sort, tree traversal, DFS, backtracking, arbitrary code execution, and animation frameworks remain out of scope.
- More advanced drawer focus behavior may later move to a shared dialog primitive if the app grows more overlays.
