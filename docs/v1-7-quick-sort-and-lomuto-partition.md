# V1.7 Quick Sort and Lomuto Partition

## Selected Variant

V1.7 implements recursive ascending Quick Sort with inclusive `start` and `end` ranges. The public function copies caller input once, sorts the working copy in place, and returns the sorted copy.

The lesson uses Lomuto partitioning with the final value in each active range as the pivot.

## Partition Invariant

During scanning:

- `start..boundary` contains values less than or equal to the pivot.
- `boundary + 1..scan - 1` contains inspected values greater than the pivot.
- `scan..end - 1` is uninspected.
- `end` holds the pivot until final placement.

Values equal to the pivot join the lower partition. Quick Sort is still not stable because swaps may reorder equal values.

## Frame And Snapshot Model

Each frame tracks `start`, `end`, pivot index/value, boundary index, scan index, final pivot index, recursion depth, and caller relationship.

Each snapshot tracks values, frames, active frame, active range, partition state, recent swap, finalized pivot indices, recursion tree nodes, maximum depth, phase, and counters.

## Finalized Pivots

After partitioning, the pivot is in its final sorted position. The left and right regions are only partitioned, not fully sorted. Quick Sort recursively sorts `start..pivotIndex - 1` and `pivotIndex + 1..end`, excluding the finalized pivot.

## Partition Workspace

The web lesson includes a dedicated partition workspace for:

- pivot value and index,
- boundary and scan pointers,
- lower partition,
- inspected greater-than-pivot region,
- uninspected values,
- recent swaps,
- final pivot position,
- finalized pivots from earlier recursive calls.

Self-swaps are emitted for learner clarity but do not increment physical swap counters.

## Counters

Quick Sort reports:

- function calls,
- base-case checks,
- partitions,
- pivot selections,
- pivot comparisons,
- physical swaps,
- pivot placements,
- finalized pivots,
- maximum recursion depth,
- trace steps.

Pivot placements are counted even when the pivot is already in its destination. Physical swaps count only distinct-index exchanges.

## Complexity

Each partition scans its active range in linear time.

Balanced partitions create about `log2(n)` levels, so the expected lesson path is `O(n log n)`.

Highly uneven partitions create one empty side and one side of size `n - 1`, so the work becomes `n + (n - 1) + ...`, which is `O(n^2)`.

Stack space is `O(log n)` for balanced recursion and `O(n)` in the worst case.

## Sources And Predictions

Synchronized source blocks exist for Pseudocode, TypeScript, JavaScript, Python, and Java. Guided predictions are distributed across pivot choice, boundary movement, final pivot placement, and recursion balance.

## Responsive, Theme, And Accessibility Notes

The workspace stacks into compact columns on smaller screens. Pivot, boundary, scan, lower partition, inspected upper region, uninspected region, recent swap, and finalized pivots all have text labels in addition to color.

## Trace Safeguards

The existing sorting input validator caps interactive lessons at 20 values. This is important for last-element Lomuto because sorted, reverse-sorted, and all-equal inputs can generate deep recursion and long traces.

## Known Limitations

- No Hoare partitioning.
- No randomized or median-of-three pivot.
- No three-way partitioning.
- No iterative Quick Sort or tail-recursion optimization.
- Interactive trace validation still requires at least two values, while the public `quickSort` function supports empty and one-value arrays.
