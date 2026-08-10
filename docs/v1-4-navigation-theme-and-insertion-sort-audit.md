# V1.4 Navigation, Theme, and Insertion Sort Audit

## Reusable without change

- Sorting lesson routes are thin wrappers around `ReferenceDemo`, so Bubble Sort, Selection Sort, and new sorting lessons can share one lesson shell.
- The sorting registry preserves algorithm order through `createAlgorithmRegistry([...])`.
- The engine already supports `READ_VALUE`, `COMPARE_VALUES`, `WRITE_VALUE`, `SET_VARIABLE`, `MARK_RANGE`, `PHASE_CHANGED`, and `EXECUTION_COMPLETED`.
- Source blocks and semantic source maps already support five representations with stable line ids.
- Playback state, source language state, and guided prediction state are client-local and are not coupled to page theme state.

## Requires generic extension

- Registry-derived previous/next and sibling navigation needed a small route-agnostic utility.
- Sorting overview cards needed to use registered metadata for all visible algorithms.
- Current-run metrics needed insertion-specific `shifts` and `keyPlacements` while preserving existing comparison, swap, write, pass, and trace-step metrics.
- Event presentation needed an insertion-specific adapter for saved keys, shifts, insertion positions, and no-shift passes.
- Prediction generation needed an insertion-specific trace-derived checkpoint path.

## Hardcoded algorithm navigation

- Before V1.4, learners had overview links but no direct lesson-to-lesson navigation.
- The overview had planned placeholder cards, including Insertion Sort, outside the registry-backed lesson list.

## Hardcoded color or theme assumption

- The app used light-only hex colors in the shell, overview, visual cells, source viewer, warnings, and controls.
- `globals.css` declared only a light color scheme.
- Source active lines and visualizer state relied on light backgrounds.

## Insertion Sort requirement

- Insertion Sort requires a saved key value that remains visible even when its original array slot is overwritten.
- Shifts must be represented as single array writes, not `SWAP_VALUES`.
- Sorted region semantics are a growing prefix, with the first element as the base sorted prefix.
- Counters must distinguish comparisons, shifts, writes, key placements, completed passes, and trace steps.

## Potential hydration risk

- Theme preference requires browser APIs: `localStorage` and `matchMedia`.
- Rendering the selected system theme on the server would risk mismatch, so the provider starts with a stable `system` preference and applies root attributes after mount.
- The application is not hidden during mount; the documented tradeoff is that the first paint can use light tokens before the stored or system preference is applied.

## Deferred concern

- The CSS conversion introduced semantic tokens and updated the shared lesson shell, but some legacy Tailwind border utility values remain in low-risk structural places.
- Playwright visual contrast checks are still limited to functional assertions rather than pixel-level contrast measurement.
- Future algorithm families should reuse the navigation utility with category-specific route mapping rather than depending on sorting route helpers.
