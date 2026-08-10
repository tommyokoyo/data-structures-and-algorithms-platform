# V1.3 Selection Sort Learning Experience

## Architecture Audit

Selection Sort reused the algorithm definition contract, semantic trace model, immutable snapshots, playback engine, sorting registry, source representation model, and responsive lesson shell. The reusable boundary changes were limited to presentation, metrics, predictions, and route-level algorithm selection.

## Algorithm Invariant

After pass `p` completes, positions `0` through `p` contain the smallest `p + 1` values in their final sorted positions.

Learner wording: after each pass, the smallest value remaining in the unsorted region is placed at the next position in the sorted prefix.

## Semantic Event Usage

Selection Sort uses existing generic events:

- `SET_VARIABLE` for `passIndex`, `scanIndex`, and `minimumIndex`.
- `COMPARE_VALUES` for remembered-minimum versus scanned-value comparisons.
- `SWAP_VALUES` for pass-ending placement swaps.
- `MARK_RANGE` with `finalized prefix` for sorted-prefix growth.
- `PHASE_CHANGED` for learner-meaningful phases.
- `EXECUTION_COMPLETED` for the final sorted result.

No new event type or ADR was needed.

## Snapshot Semantics

The visual state is available through generic snapshot fields:

- `variables.passIndex`: current pass position.
- `variables.scanIndex`: current scan position.
- `variables.minimumIndex`: remembered minimum.
- `comparedIndices`: active minimum/scan comparison.
- `swappedIndices`: recently placed values.
- `markedRanges` labeled `finalized prefix`: sorted prefix.
- `operationCounters`: comparisons, swaps, writes, reads.
- `phase`: learner-meaningful execution phase.

## Source Semantic Steps

The Selection Sort source map covers `copy-input`, `start-pass`, `initialize-minimum`, `start-scan`, `compare-with-minimum`, `update-minimum`, `finish-scan`, `check-placement`, `swap-minimum`, `mark-sorted-position`, and `return-result` across pseudocode, TypeScript, JavaScript, Python, and Java.

## Guided Predictions

Prediction checkpoints are trace-derived and distributed across beginning, middle, and ending regions. Question categories include initial minimum, minimum update, remembered minimum, pass placement, swap required, sorted prefix, and comparison reasoning.

## Complexity Metrics

The current-run panel shows array length, expected comparisons, actual comparisons, swaps, writes, completed passes, and trace steps. Selection Sort comparisons are fixed at `n(n - 1) / 2`; already sorted input still performs the full scan. Swaps are at most one per pass, so writes are counted as two per swap.

## Generic Shell Changes

The web shell accepts an `algorithmId`, resolves lesson and metadata from package data, and initializes playback through the sorting registry. Bubble Sort and Selection Sort now share the same route component implementation.

## Accessibility

Selection Sort state is not color-only: cells expose text labels such as `next sorted`, `minimum`, `scanning`, `swapped`, and `finalized`. Prediction controls remain buttons, source views remain keyboard-reachable tabs, and autoplay disables live announcements.

## Responsive Behavior

The existing wrapping array layout, overflow-safe source viewer, stacked current-action panel, and compact metric grid continue to serve narrow and wide widths. Selection Sort adds text labels without changing fixed cell dimensions.

## Known Limitations

- The internal shell component name remains `ReferenceDemo`.
- Visual semantics are inferred from well-known snapshot variables; a formal adapter may be useful for Insertion Sort if more roles appear.
- No additional algorithms, editable code, backend services, persistence, or benchmarking were added.
