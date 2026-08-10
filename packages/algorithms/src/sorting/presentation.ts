import type {
  AlgorithmEvent,
  AlgorithmExecutionTrace,
  ArrayAlgorithmSnapshot,
} from "@alp/algorithm-engine";
import type { NumericArrayInput } from "./input";
import type { AlgorithmSourceBlock, AlgorithmSourceLine } from "./source";

export type LearnerEventPresentation = {
  title: string;
  actionLabel: string;
  summary: string;
  why: string;
  codeLine?: string;
  codeExplanation?: string;
  whyItMatters: string;
};

export type SourceLinePresentation = {
  blockTitle: string;
  lineNumber: number;
  code: string;
  explanation?: string;
};

export function formatPlaybackStatus(status: string): string {
  switch (status) {
    case "ready":
      return "Ready";
    case "playing":
      return "Playing";
    case "paused":
      return "Paused";
    case "completed":
      return "Complete";
    case "idle":
      return "Idle";
    default:
      return "Ready";
  }
}

export function resolveSourceLine(
  event: AlgorithmEvent | null,
  sourceBlocks: readonly AlgorithmSourceBlock[],
): SourceLinePresentation | undefined {
  if (!event?.source?.blockId || !event.source.lineId) {
    return undefined;
  }
  const block = sourceBlocks.find((candidate) => candidate.id === event.source?.blockId);
  const line = block?.lines.find((candidate) => candidate.id === event.source?.lineId);
  if (!block || !line) {
    return undefined;
  }
  return {
    blockTitle: block.title,
    lineNumber: line.lineNumber,
    code: line.code,
    ...(line.explanation ? { explanation: line.explanation } : {}),
  };
}

function eventValues(event: AlgorithmEvent): readonly number[] {
  switch (event.type) {
    case "COMPARE_VALUES":
      return event.values;
    case "SWAP_VALUES":
      return event.valuesBefore;
    case "READ_VALUE":
      return [event.value];
    case "WRITE_VALUE":
      return [event.previousValue, event.value];
    case "COPY_VALUE":
      return [event.value];
    case "EXECUTION_COMPLETED":
      return event.result;
    case "MARK_RANGE":
    case "SET_VARIABLE":
    case "PHASE_CHANGED":
      return [];
  }
}

export function presentAlgorithmEvent(
  event: AlgorithmEvent | null,
  snapshot: Readonly<ArrayAlgorithmSnapshot>,
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  sourceBlocks: readonly AlgorithmSourceBlock[],
): LearnerEventPresentation {
  const source = resolveSourceLine(event, sourceBlocks);
  if (trace.algorithmId === "merge-sort") {
    const codeFields = {
      ...(source?.code ? { codeLine: source.code } : {}),
      ...(source?.explanation ? { codeExplanation: source.explanation } : {}),
    };
    if (!event) {
      return {
        title: "Ready to divide",
        actionLabel: "Initial array",
        summary: "The trace is loaded with the full range as the root problem.",
        why: "Step forward to watch Merge Sort split ranges, return from base cases, and merge sorted halves.",
        ...codeFields,
        whyItMatters: "Merge Sort combines recursion state and array state in one replay.",
      };
    }
    return {
      title: event.source?.label ?? event.education?.concept ?? "Merge Sort step",
      actionLabel: event.education?.concept ?? event.type.replaceAll("_", " ").toLowerCase(),
      summary: event.education?.explanation ?? "The Merge Sort trace advanced.",
      why: event.education?.reason ?? "This step keeps the recursive range and merge workspace synchronized.",
      ...codeFields,
      whyItMatters:
        event.type === "COPY_VALUE"
          ? "Merge Sort copies into temporary storage and writes back; it does not swap neighboring values."
          : "This connects divide-and-conquer control flow to the concrete array state.",
    };
  }
  if (trace.algorithmId === "quick-sort") {
    const codeFields = {
      ...(source?.code ? { codeLine: source.code } : {}),
      ...(source?.explanation ? { codeExplanation: source.explanation } : {}),
    };
    if (!event) {
      return {
        title: "Ready to partition",
        actionLabel: "Initial array",
        summary: "The trace is loaded with the full array as the root range.",
        why: "Step forward to watch Quick Sort choose a pivot, partition the range, and recursively sort both sides.",
        ...codeFields,
        whyItMatters: "Quick Sort's key idea is that partitioning finalizes the pivot, not the whole range.",
      };
    }
    if (event.type === "PHASE_CHANGED") {
      const label = quickSortPhaseLabel(event.phase);
      return {
        title: label,
        actionLabel: label,
        summary: event.education?.explanation ?? "The Quick Sort trace advanced.",
        why: event.education?.reason ?? "This keeps the pivot, boundary, scan pointer, and recursive range synchronized.",
        ...codeFields,
        whyItMatters:
          event.phase === "partition-complete"
            ? "A partitioned range is not necessarily sorted; only the pivot is guaranteed final."
            : "The partition invariant explains why every boundary movement is valid.",
      };
    }
    if (event.type === "COMPARE_VALUES") {
      return {
        title: "Comparing with the pivot",
        actionLabel: "Pivot comparison",
        summary: event.education?.explanation ?? `${event.values[0]} is compared with pivot ${event.values[1]}.`,
        why: event.education?.reason ?? "The comparison decides whether the scanned value joins the lower partition.",
        ...codeFields,
        whyItMatters: "Lomuto partitioning grows the lower partition one accepted scan value at a time.",
      };
    }
    if (event.type === "SWAP_VALUES") {
      const selfSwap = event.indices[0] === event.indices[1];
      return {
        title: event.source?.semanticStepId === "place-pivot" ? "Placing the pivot" : selfSwap ? "No movement is required" : "Moving the value left of the pivot",
        actionLabel: event.source?.semanticStepId === "place-pivot" ? "Pivot placement" : "Partition swap",
        summary: event.education?.explanation ?? "Values exchange positions.",
        why: event.education?.reason ?? "The array state changes to preserve the partition invariant.",
        ...codeFields,
        whyItMatters: selfSwap
          ? "Self-swaps are shown for clarity but do not count as physical swaps."
          : "Only actual exchanges of distinct indices count as swaps in this lesson.",
      };
    }
    if (event.type === "SET_VARIABLE") {
      return {
        title:
          event.name === "pivotIndex"
            ? "Choosing the pivot"
            : event.name === "boundaryIndex"
              ? "Tracking the partition boundary"
              : event.name === "scanIndex"
                ? "Scanning the next value"
                : event.name === "finalPivotIndex"
                  ? "Recording the finalized pivot"
                  : `Tracking ${event.name}`,
        actionLabel: "Updating algorithm state",
        summary: event.education?.explanation ?? `${event.name} is now ${String(event.value)}.`,
        why: event.education?.reason ?? "These variables make the partition mechanics visible.",
        ...codeFields,
        whyItMatters: "Pivot, boundary, and scan state are the heart of Lomuto partitioning.",
      };
    }
    if (event.type === "MARK_RANGE") {
      return {
        title:
          event.role === "finalized-pivot"
            ? "The pivot is finalized"
            : event.role === "base-case"
              ? "This range is already sorted"
              : event.label ?? "Marking a recursive range",
        actionLabel: event.role === "finalized-pivot" ? "Finalize pivot" : "Range state",
        summary: event.education?.explanation ?? `Positions ${event.start} through ${event.end} are marked.`,
        why: event.education?.reason ?? "Range markings connect partitioning to recursive control flow.",
        ...codeFields,
        whyItMatters:
          event.role === "finalized-pivot"
            ? "The finalized pivot is excluded from both recursive child ranges."
            : "Quick Sort progresses by shrinking responsibility to smaller ranges.",
      };
    }
    if (event.type === "EXECUTION_COMPLETED") {
      return {
        title: "Sorting complete",
        actionLabel: "Completed",
        summary: event.education?.explanation ?? "The array is sorted.",
        why: event.education?.reason ?? "All recursive ranges have returned.",
        ...codeFields,
        whyItMatters: "The final snapshot proves replay reconstructed the sorted result.",
      };
    }
    return {
      title: event.source?.label ?? "Quick Sort step",
      actionLabel: event.education?.concept ?? event.type.replaceAll("_", " ").toLowerCase(),
      summary: event.education?.explanation ?? "The Quick Sort trace advanced.",
      why: event.education?.reason ?? "The replay state remains synchronized.",
      ...codeFields,
      whyItMatters: "Each semantic step reinforces pivot partitioning.",
    };
  }
  if (trace.algorithmId === "selection-sort") {
    return presentSelectionSortEvent(event, snapshot, trace, source);
  }
  if (trace.algorithmId === "insertion-sort") {
    return presentInsertionSortEvent(event, snapshot, trace, source);
  }
  if (!event) {
    return {
      title: "Ready to begin",
      actionLabel: "Initial array",
      summary: "The trace is loaded and the original input is visible.",
      why: "Step forward to watch bubble sort compare adjacent values.",
      ...(source?.code ? { codeLine: source.code } : {}),
      ...(source?.explanation ? { codeExplanation: source.explanation } : {}),
      whyItMatters: "The algorithm will generate snapshots from semantic events instead of rerunning on every step.",
    };
  }

  const values = eventValues(event);
  const codeFields = {
    ...(source?.code ? { codeLine: source.code } : {}),
    ...(source?.explanation ? { codeExplanation: source.explanation } : {}),
  };

  switch (event.type) {
    case "COMPARE_VALUES":
      return {
        title: `Comparing ${event.values[0]} and ${event.values[1]}`,
        actionLabel: "Comparing adjacent values",
        summary: event.education?.explanation ?? "Two adjacent values are being compared.",
        why: event.education?.reason ?? "Bubble sort checks whether adjacent values are out of order.",
        ...codeFields,
        whyItMatters: "Each comparison contributes to the work that creates quadratic growth.",
      };
    case "SWAP_VALUES":
      return {
        title: `Swapping ${event.valuesBefore[0]} and ${event.valuesBefore[1]}`,
        actionLabel: "Swapping values",
        summary: event.education?.explanation ?? "The adjacent values exchange positions.",
        why: event.education?.reason ?? "The larger value needs to move toward the sorted suffix.",
        ...codeFields,
        whyItMatters: "A swap proves the current pass found an inversion, so another pass may still be needed.",
      };
    case "SET_VARIABLE":
      if (event.name === "swapped" && event.value === true) {
        return {
          title: "A swap occurred in this pass",
          actionLabel: "Updating algorithm state",
          summary: "The swapped flag is set to true.",
          why: "The algorithm records that the pass changed the array.",
          ...codeFields,
          whyItMatters: "The flag prevents an early exit while work may remain.",
        };
      }
      if (event.name === "swapped" && event.value === false) {
        return {
          title: "Checking whether this pass changes anything",
          actionLabel: "Updating algorithm state",
          summary: "The swapped flag is reset before the pass begins.",
          why: "A clean pass with no swaps proves the remaining values are already sorted.",
          ...codeFields,
          whyItMatters: "This is what gives optimized bubble sort its linear best case.",
        };
      }
      return {
        title: `Tracking ${event.name}`,
        actionLabel: "Updating algorithm state",
        summary: event.education?.explanation ?? `${event.name} is now ${String(event.value)}.`,
        why: event.education?.reason ?? "Variables make the nested-loop state inspectable.",
        ...codeFields,
        whyItMatters: "Tracking variables helps connect source code to execution state.",
      };
    case "MARK_RANGE":
      return {
        title: event.start === 0 && event.end === trace.input.values.length - 1
          ? "The whole array is finalized"
          : "Marking the sorted region",
        actionLabel: "Marking finalized values",
        summary: event.education?.explanation ?? `Positions ${event.start} through ${event.end} are finalized.`,
        why: event.education?.reason ?? "The largest unsorted value has reached its final position.",
        ...codeFields,
        whyItMatters: "The unsorted boundary shrinks after each pass.",
      };
    case "PHASE_CHANGED":
      return {
        title: event.phase === "early-exit" ? "Stopping early" : "Starting a pass",
        actionLabel: event.phase === "early-exit" ? "Early exit" : "Changing phase",
        summary: event.education?.explanation ?? `The algorithm moved to ${event.phase}.`,
        why: event.education?.reason ?? "Phases identify where the algorithm is in its control flow.",
        ...codeFields,
        whyItMatters: event.phase === "early-exit"
          ? "Early exit avoids unnecessary comparisons on sorted input."
          : "The pass structure is the source of bubble sort's repeated work.",
      };
    case "READ_VALUE":
      return {
        title: `Reading ${values[0] ?? "a value"}`,
        actionLabel: "Reading a value",
        summary: event.education?.explanation ?? "The algorithm reads an array value.",
        why: event.education?.reason ?? "Reads expose what data the algorithm inspects.",
        ...codeFields,
        whyItMatters: "Reads help connect memory access to execution.",
      };
    case "WRITE_VALUE":
      return {
        title: "Writing a value",
        actionLabel: "Writing a value",
        summary: event.education?.explanation ?? `Position ${event.index} is updated.`,
        why: event.education?.reason ?? "Writes change the array state.",
        ...codeFields,
        whyItMatters: "Writes are counted separately from comparisons.",
      };
    case "COPY_VALUE":
      return {
        title: "Copying a value",
        actionLabel: "Copy value",
        summary: event.education?.explanation ?? "A value is copied.",
        why: event.education?.reason ?? "Copy events expose data movement.",
        ...codeFields,
        whyItMatters: "Copying is tracked separately from comparisons and swaps.",
      };
    case "EXECUTION_COMPLETED":
      return {
        title: "Sorting complete",
        actionLabel: "Completed",
        summary: event.education?.explanation ?? "The array is sorted.",
        why: event.education?.reason ?? "No unsorted adjacent inversions remain.",
        ...codeFields,
        whyItMatters: "The final snapshot proves replay reconstructed the sorted result.",
      };
  }
}

function quickSortPhaseLabel(phase: string): string {
  switch (phase) {
    case "entering-range":
      return "Opening a sorting range";
    case "checking-base-case":
      return "Checking whether the range needs work";
    case "choosing-pivot":
      return "Choosing the pivot";
    case "initializing-partition":
      return "Starting the partition";
    case "scanning-value":
      return "Scanning the next value";
    case "comparing-to-pivot":
      return "Comparing with the pivot";
    case "expanding-lower-partition":
      return "Growing the lower partition";
    case "swapping-into-lower-partition":
      return "Moving a value left of the pivot";
    case "keeping-value-in-upper-region":
      return "Keeping a value in the upper region";
    case "placing-pivot":
      return "Placing the pivot";
    case "partition-complete":
      return "Partition complete";
    case "sorting-left-partition":
      return "Sorting the lower region";
    case "sorting-right-partition":
      return "Sorting the upper region";
    case "completed":
      return "Sorting complete";
    default:
      return "Quick Sort step";
  }
}

function insertionPhaseLabel(phase: string): string {
  switch (phase) {
    case "selecting-key":
      return "Choosing the next value";
    case "scanning-sorted-prefix":
      return "Searching for its position";
    case "shifting-value":
      return "Shifting a larger value";
    case "placing-key":
      return "Inserting the key";
    case "growing-sorted-prefix":
      return "Growing the sorted prefix";
    case "complete":
    case "completed":
      return "Sorting complete";
    default:
      return "Changing phase";
  }
}

function presentInsertionSortEvent(
  event: AlgorithmEvent | null,
  snapshot: Readonly<ArrayAlgorithmSnapshot>,
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  source?: SourceLinePresentation,
): LearnerEventPresentation {
  const codeFields = {
    ...(source?.code ? { codeLine: source.code } : {}),
    ...(source?.explanation ? { codeExplanation: source.explanation } : {}),
  };
  if (!event) {
    return {
      title: "Ready to begin",
      actionLabel: "Initial array",
      summary: "The trace is loaded and the original input is visible.",
      why: "Step forward to watch Insertion Sort save each key and insert it into the sorted prefix.",
      ...codeFields,
      whyItMatters: "The replay keeps the saved key visible while larger values shift right.",
    };
  }

  const keyValue = snapshot.variables.keyValue;
  switch (event.type) {
    case "READ_VALUE":
      if (event.variable === "keyValue") {
        return {
          title: "Choosing the next value",
          actionLabel: "Selecting the key",
          summary: event.education?.explanation ?? `${event.value} is saved as the key.`,
          why: event.education?.reason ?? "The values to its left already form a sorted prefix.",
          ...codeFields,
          whyItMatters: "Saving the key prevents it from being lost when larger values shift over its original position.",
        };
      }
      return {
        title: "Reading a value",
        actionLabel: "Reading a value",
        summary: event.education?.explanation ?? "The algorithm reads an array value.",
        why: event.education?.reason ?? "Reads expose what data the algorithm inspects.",
        ...codeFields,
        whyItMatters: "Reads are tracked separately from array writes.",
      };
    case "COMPARE_VALUES": {
      const [comparedValue, key] = event.values;
      return {
        title: "Checking the value before the key",
        actionLabel: "Compare with key",
        summary: event.education?.explanation ?? `${comparedValue} is compared with the key, ${key}.`,
        why: event.education?.reason ?? `${comparedValue} either shifts right or stops the scan.`,
        ...codeFields,
        whyItMatters: comparedValue > key
          ? "A larger prefix value must shift right to make room for the saved key."
          : "The first value not greater than the key determines the insertion position.",
      };
    }
    case "WRITE_VALUE":
      if (event.source?.semanticStepId === "shift-value-right") {
        return {
          title: "Making room for the key",
          actionLabel: "Shift right",
          summary: event.education?.explanation ?? `${event.value} shifts one position to the right.`,
          why: event.education?.reason ?? `${event.value} is greater than ${String(keyValue)}, so it moves right.`,
          ...codeFields,
          whyItMatters: "A shift is one array write, not a swap. The saved key is still held outside the array.",
        };
      }
      return {
        title: "Inserting the key",
        actionLabel: "Place key",
        summary: event.education?.explanation ?? `${event.value} is written into the open position.`,
        why: event.education?.reason ?? "After larger values shift right, the saved key fills the opening.",
        ...codeFields,
        whyItMatters: "Only moved keys count as placement writes in this lesson.",
      };
    case "SET_VARIABLE":
      if (event.name === "keyValue") {
        return {
          title: "Choosing the next value",
          actionLabel: "Save key",
          summary: event.education?.explanation ?? `${event.value} is saved as the key.`,
          why: event.education?.reason ?? "The key is kept available while the array shifts.",
          ...codeFields,
          whyItMatters: "The key may no longer be visible at its original index after the first shift.",
        };
      }
      if (event.name === "comparisonIndex") {
        return {
          title: typeof event.value === "number" && event.value >= 0 ? "Searching further left" : "The insertion position was found",
          actionLabel: "Move comparison",
          summary: event.education?.explanation ?? `comparisonIndex is now ${String(event.value)}.`,
          why: event.education?.reason ?? "The scan moves left after each shift.",
          ...codeFields,
          whyItMatters: "The key will be written at comparisonIndex + 1.",
        };
      }
      if (event.name === "insertionIndex") {
        return {
          title: "The insertion position was found",
          actionLabel: "Insertion position",
          summary: event.education?.explanation ?? `The key will be inserted at index ${String(event.value)}.`,
          why: event.education?.reason ?? "All larger values have shifted to the right of the opening.",
          ...codeFields,
          whyItMatters: "This is the position that keeps the prefix sorted.",
        };
      }
      return {
        title: `Tracking ${event.name}`,
        actionLabel: "Updating algorithm state",
        summary: event.education?.explanation ?? `${event.name} is now ${String(event.value)}.`,
        why: event.education?.reason ?? "Variables make the insertion state inspectable.",
        ...codeFields,
        whyItMatters: "Tracking variables connects source code to replay state.",
      };
    case "MARK_RANGE":
      return {
        title: event.end === trace.input.values.length - 1 ? "The whole array is sorted" : "The sorted prefix grows",
        actionLabel: "Mark sorted prefix",
        summary: event.education?.explanation ?? `Positions ${event.start} through ${event.end} are sorted.`,
        why: event.education?.reason ?? "After inserting the key, the sorted prefix grows by one value.",
        ...codeFields,
        whyItMatters: "Before the next pass begins, this prefix is the invariant the algorithm relies on.",
      };
    case "PHASE_CHANGED":
      return {
        title:
          event.education?.concept === "adaptive no-shift pass"
            ? "The key is already in the correct position"
            : insertionPhaseLabel(event.phase),
        actionLabel: insertionPhaseLabel(event.phase),
        summary: event.education?.explanation ?? `The algorithm moved to ${insertionPhaseLabel(event.phase).toLowerCase()}.`,
        why: event.education?.reason ?? "Phases identify key selection, scanning, shifting, placement, and prefix growth.",
        ...codeFields,
        whyItMatters:
          event.education?.concept === "adaptive no-shift pass"
            ? "Nearly sorted input is fast because many passes need no shifts or writes."
            : "Insertion Sort's progress is visible through the expanding sorted prefix.",
      };
    case "EXECUTION_COMPLETED":
      return {
        title: "Sorting complete",
        actionLabel: "Completed",
        summary: event.education?.explanation ?? "The array is sorted.",
        why: event.education?.reason ?? "The sorted prefix covers the full array.",
        ...codeFields,
        whyItMatters: "The final snapshot proves replay reconstructed the sorted result.",
      };
    case "SWAP_VALUES":
      return {
        title: "Unexpected swap",
        actionLabel: "Swap",
        summary: "Insertion Sort should not need swap events in this lesson.",
        why: "The preferred implementation shifts values right and places the saved key.",
        ...codeFields,
        whyItMatters: "This distinction separates Insertion Sort from Bubble Sort.",
      };
    case "COPY_VALUE":
      return {
        title: "Copying a value",
        actionLabel: "Copy value",
        summary: event.education?.explanation ?? "A value is copied.",
        why: event.education?.reason ?? "Copy events expose data movement.",
        ...codeFields,
        whyItMatters: "Copying is tracked separately from swapping.",
      };
  }
}

function phaseLabel(phase: string): string {
  switch (phase) {
    case "starting-pass":
      return "Starting a new pass";
    case "scanning-unsorted-region":
      return "Searching for the smallest value";
    case "updating-minimum":
      return "Remembering a new minimum";
    case "placing-minimum":
      return "Placing the smallest value";
    case "marking-sorted-position":
      return "Growing the sorted prefix";
    case "complete":
    case "completed":
      return "Sorting complete";
    default:
      return "Changing phase";
  }
}

function presentSelectionSortEvent(
  event: AlgorithmEvent | null,
  snapshot: Readonly<ArrayAlgorithmSnapshot>,
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>,
  source?: SourceLinePresentation,
): LearnerEventPresentation {
  const codeFields = {
    ...(source?.code ? { codeLine: source.code } : {}),
    ...(source?.explanation ? { codeExplanation: source.explanation } : {}),
  };
  if (!event) {
    return {
      title: "Ready to begin",
      actionLabel: "Initial array",
      summary: "The trace is loaded and the original input is visible.",
      why: "Step forward to watch Selection Sort scan for the smallest remaining value.",
      ...codeFields,
      whyItMatters: "The replay will show the sorted prefix, scan index, and remembered minimum separately.",
    };
  }

  switch (event.type) {
    case "COMPARE_VALUES": {
      const [minimumValue, scanValue] = event.values;
      return {
        title: "Checking for a smaller value",
        actionLabel: "Compare with current minimum",
        summary: event.education?.explanation ?? `${scanValue} is compared with the current minimum, ${minimumValue}.`,
        why: event.education?.reason ?? `${scanValue} either replaces the remembered minimum or the current minimum remains.`,
        ...codeFields,
        whyItMatters: "Selection Sort must scan the rest of the unsorted region because a still smaller value may appear later.",
      };
    }
    case "SWAP_VALUES":
      return {
        title: "Placing the smallest value",
        actionLabel: "Placement swap",
        summary: event.education?.explanation ?? `${event.valuesBefore[1]} is the smallest value in the unsorted region.`,
        why: event.education?.reason ?? `It swaps with ${event.valuesBefore[0]} and enters its final position.`,
        ...codeFields,
        whyItMatters: "Selection Sort separates searching from placement, so each pass performs at most one swap.",
      };
    case "SET_VARIABLE":
      if (event.name === "passIndex") {
        return {
          title: "Starting the next sorted position",
          actionLabel: "Start pass",
          summary: event.education?.explanation ?? `The next sorted position is index ${event.value}.`,
          why: event.education?.reason ?? "The algorithm will search the unsorted region for its smallest value.",
          ...codeFields,
          whyItMatters: "This index is where the pass-ending minimum will be placed.",
        };
      }
      if (event.name === "minimumIndex") {
        const value = typeof event.value === "number" ? snapshot.values[event.value] : undefined;
        const previousMinimumIndex = trace.events
          .slice(0, event.sequence)
          .reverse()
          .find((candidate) => candidate.type === "SET_VARIABLE" && candidate.name === "minimumIndex");
        const initializing = !previousMinimumIndex || previousMinimumIndex.type !== "SET_VARIABLE";
        return {
          title: initializing ? "Assuming the first unsorted value is smallest" : "A new minimum was found",
          actionLabel: "Remember minimum",
          summary: event.education?.explanation ?? (
            value === undefined ? `Index ${event.value} is remembered as the minimum.` : `${value} is remembered as the current minimum.`
          ),
          why: event.education?.reason ?? "The minimum candidate records the smallest value seen in this pass so far.",
          ...codeFields,
          whyItMatters: "The remembered minimum is the value that will be placed when the scan finishes.",
        };
      }
      if (event.name === "scanIndex") {
        return {
          title: "Scanning the unsorted region",
          actionLabel: "Advance scan",
          summary: event.education?.explanation ?? `The scan moves to index ${event.value}.`,
          why: event.education?.reason ?? "Every remaining value is checked against the remembered minimum.",
          ...codeFields,
          whyItMatters: "This is why Selection Sort's best case still performs quadratic comparisons.",
        };
      }
      return {
        title: `Tracking ${event.name}`,
        actionLabel: "Updating algorithm state",
        summary: event.education?.explanation ?? `${event.name} is now ${String(event.value)}.`,
        why: event.education?.reason ?? "Variables make the scan state inspectable.",
        ...codeFields,
        whyItMatters: "Tracking variables helps connect source code to execution state.",
      };
    case "MARK_RANGE":
      return {
        title: event.end === trace.input.values.length - 1 ? "The whole array is finalized" : "The sorted prefix grows",
        actionLabel: "Mark sorted prefix",
        summary: event.education?.explanation ?? `Positions ${event.start} through ${event.end} are final.`,
        why: event.education?.reason ?? "This position now holds the smallest value remaining from the unsorted region.",
        ...codeFields,
        whyItMatters: "After pass p, positions 0 through p contain the smallest p + 1 values in final order.",
      };
    case "PHASE_CHANGED":
      return {
        title:
          event.phase === "placing-minimum" && event.education?.concept === "no-op placement"
            ? "The minimum is already in position"
            : phaseLabel(event.phase),
        actionLabel: phaseLabel(event.phase),
        summary: event.education?.explanation ?? `The algorithm moved to ${phaseLabel(event.phase).toLowerCase()}.`,
        why: event.education?.reason ?? "Phases identify the pass, scan, placement, and prefix-growth moments.",
        ...codeFields,
        whyItMatters:
          event.education?.concept === "no-op placement"
            ? "No writes are counted when the smallest remaining value is already at the pass position."
            : "Selection Sort's invariant becomes visible one completed pass at a time.",
      };
    case "EXECUTION_COMPLETED":
      return {
        title: "Sorting complete",
        actionLabel: "Completed",
        summary: event.education?.explanation ?? "The array is sorted.",
        why: event.education?.reason ?? "The sorted prefix covers the full array.",
        ...codeFields,
        whyItMatters: "The final snapshot proves replay reconstructed the sorted result.",
      };
    case "READ_VALUE":
    case "WRITE_VALUE":
    case "COPY_VALUE":
      return {
        title: event.type === "READ_VALUE" ? "Reading a value" : event.type === "COPY_VALUE" ? "Copying a value" : "Writing a value",
        actionLabel: event.type === "READ_VALUE" ? "Reading a value" : event.type === "COPY_VALUE" ? "Copying a value" : "Writing a value",
        summary: event.education?.explanation ?? "The algorithm touches an array value.",
        why: event.education?.reason ?? "Memory operations are tracked separately from comparisons.",
        ...codeFields,
        whyItMatters: "Selection Sort minimizes writes by waiting until placement.",
      };
  }
}
