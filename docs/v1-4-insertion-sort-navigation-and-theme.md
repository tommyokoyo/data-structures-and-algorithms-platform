# V1.4 Insertion Sort, Navigation, and Theme

## Architecture audit

The existing lesson route architecture was reusable: each sorting route renders `ReferenceDemo` with an algorithm id, while algorithm definitions, lesson content, source maps, metrics, and predictions live in package code. V1.4 extended that architecture instead of copying Bubble Sort or Selection Sort pages.

## Registry-derived lesson navigation

`createAlgorithmLessonNavigation` builds sibling, previous, and next metadata from the ordered registry. The web layer supplies the sorting route mapping. Every lesson now exposes the sorting overview link, a top lesson navigation strip, and bottom previous/next controls. Missing directions are omitted instead of rendered as disabled fake links.

## Theme architecture

The app uses a single layout-level custom `ThemeProvider` with `system`, `light`, and `dark` preferences. Explicit selections are persisted in `localStorage` under `alp-theme`. The provider updates `document.documentElement` with `data-theme-preference`, `data-theme`, and the `dark` class.

Hydration strategy: server render is stable and browser-only state is applied after mount. The app is not hidden. The practical tradeoff is that the very first paint can use light tokens before a stored dark/system preference is applied.

## Semantic design tokens

Global CSS now defines semantic tokens for background, foreground, surface, muted surface, border, primary, accent, success, warning, danger, code background, active item, compared item, current key, and shifted item. The shared shell uses these tokens for overview cards, controls, source viewer, visual cells, prediction panels, and metrics.

## Insertion Sort invariant

The lesson centers this invariant: before each pass begins, the prefix to the left of the current key is already sorted. After the key is inserted, the sorted prefix grows by one value.

## Shift versus swap semantics

Insertion Sort saves the key, shifts larger sorted-prefix values right, and writes the key into the opening. Right shifts emit `WRITE_VALUE` events with semantic step `shift-value-right`; final key placement emits `WRITE_VALUE` with `place-key` only when the key actually moves. No insertion trace emits `SWAP_VALUES`.

## Counter policy

- Each comparison with the key counts as one comparison.
- Each right shift counts as one shift and one array write.
- Each moved key placement counts as one key placement and one array write.
- Saving the key in a local variable is not an array write.
- If the key is already in place, no placement write is emitted.

## Source synchronization

Insertion Sort has pseudocode, TypeScript, JavaScript, Python, and Java source blocks. Semantic mappings cover copy input, sorted-prefix initialization, pass start, key save, comparison-index initialization, key comparison, shift, move-left, insertion-position detection, key placement, prefix marking, and return.

## Guided predictions

Insertion predictions are derived from the trace and distributed across beginning, middle-a, middle-b, and ending checkpoints. Covered categories include key selection, shift decision, insertion position, shift count, prefix state, and adaptiveness.

## Responsive and accessibility verification

Navigation uses real links with `aria-current="page"` for the active lesson. Theme controls are radio inputs with text labels. Insertion visual cells use labels such as `current key`, `shifting`, and `insert here`, not color alone. Source code scrolls internally.

## Verification summary

Verified with typecheck, lint, algorithms unit tests, and web unit tests during implementation. E2E/build/full workspace verification results are reported in the final response for this phase.
