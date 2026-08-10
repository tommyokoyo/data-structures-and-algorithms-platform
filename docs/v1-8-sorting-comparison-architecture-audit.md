# V1.8 Sorting Comparison Architecture Audit

## Reusable without change

- `sortingAlgorithmRegistry` already exposes the five available sorting definitions in learner-facing order.
- Each sorting definition exposes deterministic `execute(input)` trace generation, version metadata, a reducer, and a final result.
- `NumericArrayInput`, `parseNumericArrayInput`, and `validateNumericArrayInput` provide canonical input parsing and validation.
- `getCurrentRunMetrics` already derives current-run evidence from traces and final snapshots.
- Learning catalog and shell support grouped navigation and progression without route-specific branches.
- Existing lesson routes can regenerate a deterministic trace from an `input` query parameter.
- Theme tokens and shell layout can support the comparison page without a new design system.

## Requires comparison adapter

- Existing metrics use lesson-friendly field names and zero values for some non-applicable operations.
- Comparison needs `null` for non-applicable operations, separated swaps/shifts/temporary writes, and metadata attached to each result.
- Recursive algorithms expose counters through specialized snapshots, so adapters isolate those snapshot policies from React.

## Metric incompatibility

- Bubble, Selection, and Quick Sort use swaps; Insertion Sort uses shifts and key placements; Merge Sort uses buffer copies and array write-back.
- Trace steps are educational events and are not equivalent to comparisons.
- Quick Sort self-swaps are visible in traces but are not counted as physical swaps by the existing reducer.

## Registry metadata gap

- `AlgorithmDefinition.metadata` contains source/complexity lesson metadata, not sorting metadata such as stability and adaptiveness.
- V1.8 uses the existing sorting metadata exports as the source of truth for stability, adaptiveness, in-place behavior, and theoretical complexity.

## Potential performance risk

- Five traces can be generated for one input. The comparison runtime caps educational comparisons at 16 values and warns at 12 values.
- No wall-clock timing is reported because educational trace instrumentation is not a benchmark.

## UI composition requirement

- The comparison route is a laboratory, not a normal playback lesson.
- It composes `LearningShell`, summary panels, tables, CSS bar charts, insights, and question cards without embedding five playback visualizers.
- Review actions link to existing lesson routes with the compared input encoded in the query string.

## Deferred concern

- No record-identity traces exist yet, so stability is metadata-driven rather than directly measured.
- No persisted comparison history, Web Worker trace generation, generic charting library, or benchmark mode is included.
