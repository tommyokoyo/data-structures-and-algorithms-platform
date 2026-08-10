# V1.7 Quick Sort Architecture Audit

## Reusable without change

- Algorithm definitions already support custom event reducers and custom snapshots through `AlgorithmDefinition`.
- The execution trace contract already supports deterministic event sequences, replay validation, source references, and final snapshots.
- Generic semantic events are sufficient for Quick Sort: `PHASE_CHANGED`, `MARK_RANGE`, `SET_VARIABLE`, `COMPARE_VALUES`, `SWAP_VALUES`, and `EXECUTION_COMPLETED`.
- Source blocks and semantic source maps already support one semantic step mapping to multiple lines across Pseudocode, TypeScript, JavaScript, Python, and Java.
- Registry-driven sorting navigation can add Quick Sort by registering a new definition and lesson.
- The learning shell remains algorithm-agnostic. No `if (algorithmId === "quick-sort")` branch was added to `apps/web/features/learning/learning-shell.tsx`.

## Requires generic extension

- Current run metrics needed optional Quick Sort counters: partitions, pivot selections, pivot placements, finalized pivots, and maximum recursion depth.
- Playback store snapshot typing needed to include a second recursive custom snapshot shape in addition to Merge Sort.
- The shared reference demo needed recursive rendering generalized from Merge-only to recursive snapshots with tree nodes and stack frames.

## Recursive presenter reuse

- Merge Sort established the pattern for recursive snapshots with frames, active frame id, active range, recursion tree nodes, and maximum depth.
- Quick Sort reuses that pattern with different node statuses and partition metadata.
- The same UI areas render the recursion tree and call stack for both Merge Sort and Quick Sort.

## Partition presenter requirement

- Merge Sort's workspace is merge-specific and cannot truthfully represent pivot partitioning.
- Quick Sort adds a partition workspace showing pivot value/index, boundary, scan index, lower partition, inspected greater region, uninspected region, recent swap, final pivot index, and finalized pivots.
- The workspace uses text labels as well as visual states so meaning is not color-only.

## Quick Sort-specific requirement

- Quick Sort needs a snapshot-level partition model: pivot index/value, boundary index, scan index, compared index, final pivot index, recent swap, and finalized pivot indices.
- Quick Sort needs a self-swap policy because Lomuto often compares an item that already sits at the next boundary position.
- Quick Sort needs worst-case teaching for sorted, reverse-sorted, and all-equal inputs under the last-element pivot policy.

## Generic-shell leakage

- `LearningShell` has no Quick Sort-specific behavior.
- The existing `ReferenceDemo` component is still the presenter surface and already contained algorithm-specific rendering for Merge Sort, Selection Sort, and Insertion Sort. Quick Sort follows that existing presenter style.
- A future presenter registry could move `ReferenceDemo` branches into declaration objects, but this phase does not require a shell-level Quick Sort branch.

## Potential correctness risk

- Last-element Lomuto creates deep traces for sorted, reverse-sorted, and all-equal input. The existing interactive input cap of 20 values remains the browser-freeze safeguard.
- Empty and one-value arrays are supported by the public `quickSort` function. Interactive traces still use the existing lesson validator requiring at least two visible values.
- `<= pivot` places equal values in the lower partition but does not make Quick Sort stable.

## Deferred concern

- Hoare partitioning, randomized pivots, median-of-three, three-way partitioning, Quickselect, and iterative Quick Sort remain non-goals.
- A formal partition visualization contract or ADR would be useful if more partition-based lessons are added.
- The learning catalog does not yet contain a standalone Divide and Conquer concept route, so progression currently moves from Recursion Foundations to Merge Sort to Quick Sort.
