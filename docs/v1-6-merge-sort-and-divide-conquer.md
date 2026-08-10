# V1.6 Merge Sort and Divide-and-Conquer

Merge Sort is implemented as the first sorting lesson that uses the recursion foundation. It teaches:

1. divide the active range,
2. recursively sort the left half,
3. recursively sort the right half,
4. merge the sorted halves,
5. return the completed range.

## Recursive sorting integration

The implementation combines sorting events with recursive frame metadata. It does not create merge-sort-specific event names. Instead it uses generic events such as `PHASE_CHANGED`, `MARK_RANGE`, `SET_VARIABLE`, `COMPARE_VALUES`, `COPY_VALUE`, and `EXECUTION_COMPLETED`.

## Range convention

All ranges are inclusive: `start` through `end`. For `start = 0` and `end = 7`, the midpoint is `3`, the left range is `0..3`, and the right range is `4..7`.

## Stack frames and recursion tree

Each frame carries `start`, `end`, optional `middle`, completion flags, depth, active phase, and caller relationship. The call stack shows only the current unfinished path. The recursion tree shows all subproblems created during execution.

## Merge workspace

The snapshot tracks a reusable auxiliary buffer, left pointer, right pointer, write pointer, selected value, and exhausted side. Merge operations copy values into temporary output and then copy the completed range back into the working array.

## Stability and memory

The merge comparison uses `<=`, so equal values from the left half are selected before equal values from the right half. This preserves stable ordering conceptually. The implementation is not in-place because it uses an auxiliary buffer proportional to `n`.

## Counters

The run tracks function calls, base-case checks, range splits, merge comparisons, temporary writes, array writes, completed merges, maximum recursion depth, and trace steps. Pointer movement is not counted as a write.

## Guided predictions

Merge Sort generates four distributed checkpoints: midpoint choice near the beginning, base-case reasoning during descent, merge-choice reasoning in the middle, and final-root-merge reasoning near the end.

## Complexity experience

The lesson explains that each recursion level performs about `O(n)` total merge work. Balanced splitting creates about `log2(n)` merge levels, so the total time is `O(n log n)` in best, average, and worst cases. Auxiliary storage is `O(n)` and recursive stack space is `O(log n)`.

## Responsive behavior

The visual layout keeps the working array first, then shows recursion tree, call stack, and merge workspace. The tree and source panels scroll internally on narrow screens, while the mobile drawer remains shared through the learning shell.

## Trace safeguards

The lesson reuses the existing numeric input validation and interactive maximum. The default input is `8, 3, 5, 4, 7, 6, 1, 2`, which produces a balanced recursion tree without creating an oversized trace.

## Known limitations

- Record-based stability tests are deferred until the sorting contracts support identity-bearing values.
- The sorting lesson page still contains localized visual branches for Merge Sort; a later presenter registry could make this fully data-driven.
- Quick Sort, Heap Sort, bottom-up Merge Sort, and recurrence-solving lessons remain out of scope for V1.6.
