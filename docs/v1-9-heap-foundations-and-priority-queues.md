# V1.9 Heap Foundations and Priority Queues

## Scope

V1.9 adds `/learn/data-structures/heaps` as a Heap Foundations lesson. It teaches binary heap structure and priority-queue operations: build heap, insert, peek, and remove root. Heap Sort is previewed but not implemented.

## Heap Model

- A heap is represented as a zero-based array-backed complete binary tree.
- Parent index: `Math.floor((index - 1) / 2)`.
- Left child: `2 * index + 1`.
- Right child: `2 * index + 2`.
- Final non-leaf index: `Math.floor(length / 2) - 1`.

The domain supports both `max` and `min` heaps. Max heaps prefer larger parent values; min heaps prefer smaller parent values. Equal values are valid in both modes.

## Validation

`validateHeapState` checks each parent against its children inside the active heap size. It reports whether the heap is valid plus the first local parent-child violation for learner feedback.

## Operations

- Build heap: starts at the final non-leaf node and sifts down toward index 0.
- Insert: appends the value, then sifts up while the new value has higher priority than its parent.
- Peek: reads the root without changing the heap.
- Remove root: stores the root, moves the final heap value to index 0, shrinks the heap, then sifts down.

## Counters

Heap traces track comparisons, swaps, array writes, sift-up levels, sift-down levels, and nodes heapified. These counters are exposed in the Operation State panel and covered by package tests.

## Trace Semantics

The heap implementation reuses generic algorithm events from `@alp/algorithm-engine`. Heap meaning is carried through snapshots, semantic source IDs, educational copy, and the heap presenter. This avoids adding engine-level heap-only event types.

## UI Contract

The lesson renders synchronized tree and array views, an index explorer, operation controls, min/max selection, presets, source tabs, current action copy, prediction cards, and priority-queue explanation panels. It uses the shared `LearningShell` and catalog progression without heap-specific shell branches.

## Source And Predictions

Source blocks are available for Pseudocode, TypeScript, JavaScript, Python, and Java. Prediction cards ask about heapify direction, insert bubbling, peek behavior, and remove-root repair.

## Accessibility And Responsiveness

The page keeps controls labeled, tree/array nodes button-selectable, source tabs keyboard-addressable, and page width contained on mobile. The e2e journey verifies the mobile navigation drawer and horizontal overflow guard.

## Heap Sort Readiness

Heap Sort can reuse heapify and sift-down concepts later. It still needs a dedicated extraction loop, sorted suffix visualization, operation-specific metrics, and separate learner copy, so it remains out of V1.9 scope.
