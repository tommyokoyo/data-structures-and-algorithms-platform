# V1.9 Heap Foundations Architecture Audit

## Reusable Without Change

- The generic trace execution model can replay heap operations without new engine events.
- `produceSnapshots`, `transitionPlayback`, and the existing source-tab UI model work for heap traces.
- The learning catalog and grouped navigation support a new Data Structures group without shell branching.
- Theme persistence, mobile drawer behavior, and progression links are reusable as-is.

## Requires Data-Structure Extension

- Heap snapshots need tree-index state: parent, children, selected child, heap size, inserted index, removed value, peeked value, and heap counters.
- Validation requires local parent-child heap-order checks rather than sortedness checks.
- Heap operation inputs need `kind: "max" | "min"` and operation-specific payloads for insert.

## Tree-Renderer Reuse

- The recursion tree renderer is not reused. It represents call frames and recursive ranges, while heap rendering is an array-derived complete binary tree.
- The heap page uses a heap-specific renderer that maps array indices to levels and preserves parent/child selection.
- The renderer is intentionally local to the Heap Foundations lesson until another complete-tree data structure needs it.

## Heap-Specific Presenter Requirement

- Generic event names such as `COMPARE_VALUES` and `SWAP_VALUES` are not exposed directly to learners.
- `presentHeapAction` translates generic trace events into heap vocabulary: sift up, sift down, heapify, selected child, root removal, and priority.
- Source mapping is semantic-step based so each language tab highlights heap concepts rather than raw event enums.

## Priority-Queue Requirement

- The lesson covers build heap, insert, peek, and remove root as priority-queue operations.
- Complexity messaging is operation-specific: build heap is O(n), peek is O(1), insert and remove root are O(log n), arbitrary search is O(n).
- The UI states that heaps are not fully sorted and frames Heap Sort only as a future extension.

## Potential Generic-Shell Leakage

- No heap-specific conditional branches were added to the shared learning shell.
- The shell only receives `currentId="heap-foundations"` and renders catalog-derived navigation.
- Heap-specific state stays in `HeapFoundationsLesson` and `packages/algorithms/src/heap/foundations.ts`.

## Deferred Concern

- Heap Sort is intentionally not implemented in V1.9.
- A future Heap Sort lesson can reuse build-heap and sift-down internals but will need an extraction phase, shrinking sorted suffix state, and sort-specific source/prediction copy.
- A shared complete-binary-tree renderer can be extracted later if another lesson needs it.
