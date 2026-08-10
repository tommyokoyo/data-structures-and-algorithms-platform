# V1.6 Merge Sort Architecture Audit

## Reusable without change

- The algorithm registry can register Merge Sort under the existing `sorting` category.
- The learning catalog and grouped navigation derive sidebar entries from the registry.
- Playback state, snapshot production, and trace validation are deterministic and reusable.
- Source block and semantic source mapping contracts support all five language views.
- Guided prediction questions already attach to trace sequence positions.
- Theme tokens, mobile drawer, and lesson shell are shared by all learning pages.

## Requires generic extension

- `AlgorithmEvent` needed a generic `COPY_VALUE` event so Merge Sort can teach copying into a buffer and writing back without pretending those operations are swaps.
- `MARK_RANGE` needed optional semantic metadata (`role`, `frameId`, `parentFrameId`, `depth`) so recursive range ownership can drive tree and stack projections.
- `SET_VARIABLE` needed optional `frameId` so frame-local values such as `middle`, `leftComplete`, and merge pointers can be attributed to a recursive call.
- The web playback store previously assumed `ArrayAlgorithmSnapshot`; it now replays with the selected algorithm definition's reducer.

## Recursion-specific reusable foundation

- `CallStackFrame` is reusable as a frame contract: function name, depth, status, parameters, locals, return value, and caller relationship all apply to Merge Sort.
- Factorial's call-stack reducer remains useful as proof of the frame lifecycle, but Merge Sort needs a combined snapshot rather than a call-stack-only snapshot.
- The existing source and prediction machinery can synchronize recursive events without knowing about factorial.

## Sorting-specific reusable foundation

- Numeric input parsing and validation are reused.
- Sorting metadata covers stability, in-place status, adaptiveness, comparison basis, and complexity.
- The sorting overview, route shape, and lesson presentation shell are reused.
- Existing array visual states remain useful, but Merge Sort adds range, tree, and buffer state.

## Merge Sort requirement

- Merge Sort uses inclusive `start` and inclusive `end` ranges throughout engine, source, lesson text, and tests.
- The public `mergeSort(input)` accepts readonly input and returns a sorted copy.
- The trace exposes divide, left recursive call, right recursive call, merge pointers, temporary writes, write-back, and return.
- The snapshot includes working array values, auxiliary values, frames, active range, child ranges, recursion tree nodes, merge pointer state, counters, and completion status.

## Potential abstraction leak

- Factorial-specific counter logic in `callStackSnapshotReducer` still counts base cases by checking `condition === "n <= 1"`. Merge Sort avoids that reducer and projects counters from generic phases.
- The sorting UI still contains some algorithm-aware presentation choices. V1.6 keeps them localized; a future presenter registry could move them fully into algorithm definitions.

## Deferred concern

- Stability is demonstrated with primitive equal values by proving the left equal value is copied first. A generic record-based sorting contract would allow identity-bearing stability tests.
- Trace estimation is simple and based on input length; very large traces remain blocked by existing validation rather than virtualized.
