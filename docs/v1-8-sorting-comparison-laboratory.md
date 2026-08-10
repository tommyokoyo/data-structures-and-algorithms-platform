# V1.8 Sorting Comparison Laboratory

## Architecture

The comparison runtime lives in `packages/algorithms/src/sorting/comparison.ts`. It accepts one `NumericArrayInput`, resolves selected definitions from `sortingAlgorithmRegistry`, generates one trace per algorithm, validates sorted output and multiset preservation, then extracts normalized metrics through registered adapters.

The web route is `apps/web/app/learn/sorting/compare/page.tsx`. It uses a dedicated `SortingComparisonLab` presenter instead of adding comparison branches to the generic playback lesson.

## Normalized Metrics

`NormalizedSortingMetrics` separates:

- comparisons: control-flow comparisons only.
- swaps: exchanges of two distinct array positions, or `null` when not applicable.
- shifts: Insertion Sort right-shift writes, or `null`.
- temporaryWrites: auxiliary storage writes, currently Merge Sort, or `null`.
- arrayWrites: writes into the working array.
- keyPlacements and pivotPlacements: algorithm-specific placement operations.
- passes, partitions, merges, functionCalls, maximumRecursionDepth: `null` unless conceptually applicable.
- traceSteps: all educational events, not comparison count.
- auxiliarySpaceClass: metadata-derived complexity class.

Null means “not applicable.” Zero means the operation applies and happened zero times.

## Adapters

Five adapters are registered:

- Bubble Sort: comparisons, swaps, writes, passes, early exit.
- Selection Sort: comparisons, swaps, writes, passes.
- Insertion Sort: comparisons, shifts, writes, key placements, passes.
- Merge Sort: merge comparisons, temporary writes, array writes, merges, calls, maximum depth.
- Quick Sort: pivot comparisons, physical swaps, partitions, pivot placements, calls, maximum depth.

Adapters are deterministic, framework-independent, and avoid mutating snapshots.

## Scenarios And Classification

Presets include already sorted, nearly sorted, reverse sorted, many duplicates, all equal, balanced Quick Sort, deterministic random, small, and larger input. The classifier uses simple deterministic rules: all equal, sorted, reverse sorted, duplicate ratio, low inversion ratio, then general.

## Insights And Questions

The insight resolver produces deterministic, tie-aware conclusions for the current run. It reports findings such as fewest comparisons, fewest writes, stable selected algorithms, adaptive selected algorithms, worst-case guarantees, and input-shape observations. It never declares one algorithm best overall.

Questions derive from selected algorithms and metadata. Answers remain hidden until submission.

## UI Behavior

The laboratory shows shared input controls, algorithm checkboxes, presets, large-trace warnings, summary cards, CSS bar charts, a responsive table, mobile result cards, current-input insights, write-cost guidance, guided reasoning cards, and theoretical behavior cards.

Review links open existing algorithm lessons with `?input=` so the lesson regenerates a deterministic trace for the compared input.

## Performance And Benchmarking

Comparison input is capped at 16 values and warns at 12 values. The page does not report browser execution time. Operation counts are trace-derived educational evidence, not production benchmark claims.

## Accessibility

Controls use labeled inputs and buttons, charts include numeric labels, tables use headers, null values render as “Not applicable,” status messages use live regions, and the learning shell keeps `aria-current` navigation support.

## Known Limitations

- Stability is metadata-driven because inputs are primitive numbers.
- No Heap Sort, Web Workers, timing benchmarks, persisted history, record-bearing traces, or custom algorithms are included.
- Charting is intentionally lightweight CSS rather than a reusable charting platform.
