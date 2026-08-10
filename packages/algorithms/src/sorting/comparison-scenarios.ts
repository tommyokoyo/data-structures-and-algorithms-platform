import type { NumericArrayInput } from "./input";

export type SortingInputShape =
  | "already-sorted"
  | "reverse-sorted"
  | "nearly-sorted"
  | "many-duplicates"
  | "all-equal"
  | "general";

export type SortingComparisonPreset = {
  id: string;
  label: string;
  input: NumericArrayInput;
  explanation: string;
};

export const sortingComparisonPresets: readonly SortingComparisonPreset[] = [
  {
    id: "already-sorted",
    label: "Already sorted",
    input: { values: [1, 2, 3, 4, 5, 6, 7, 8] },
    explanation: "Shows adaptive algorithms doing less work and last-element Quick Sort creating uneven partitions.",
  },
  {
    id: "nearly-sorted",
    label: "Nearly sorted",
    input: { values: [1, 2, 3, 5, 4, 6, 7, 8] },
    explanation: "Highlights Insertion Sort and optimized Bubble Sort benefiting from existing order.",
  },
  {
    id: "reverse-sorted",
    label: "Reverse sorted",
    input: { values: [8, 7, 6, 5, 4, 3, 2, 1] },
    explanation: "Shows high movement for simple quadratic sorts and deep recursion for the current Quick Sort pivot policy.",
  },
  {
    id: "many-duplicates",
    label: "Many duplicates",
    input: { values: [5, 3, 5, 2, 5, 1, 4, 5] },
    explanation: "Makes stability metadata and duplicate-sensitive partition behavior worth discussing.",
  },
  {
    id: "all-equal",
    label: "All equal",
    input: { values: [4, 4, 4, 4, 4, 4, 4, 4] },
    explanation: "Shows stable algorithms conceptually and the current Lomuto <= policy creating unbalanced Quick Sort recursion.",
  },
  {
    id: "balanced-quick-sort",
    label: "Balanced Quick Sort example",
    input: { values: [4, 2, 6, 1, 3, 5, 7] },
    explanation: "Gives last-element Quick Sort useful pivot placements and shallower recursion.",
  },
  {
    id: "random-deterministic",
    label: "Random deterministic",
    input: { values: [8, 3, 5, 4, 7, 6, 1, 2] },
    explanation: "A reproducible mixed input for comparing general behavior.",
  },
  {
    id: "small-input",
    label: "Small input",
    input: { values: [3, 1, 2] },
    explanation: "Keeps traces tiny for first comparisons.",
  },
  {
    id: "larger-input",
    label: "Larger input",
    input: { values: [12, 5, 9, 1, 10, 3, 8, 2, 11, 4, 7, 6] },
    explanation: "Stretches trace volume while staying inside the comparison limit.",
  },
];

export function countInversions(values: readonly number[]): number {
  let inversions = 0;
  for (let left = 0; left < values.length; left += 1) {
    for (let right = left + 1; right < values.length; right += 1) {
      if ((values[left] as number) > (values[right] as number)) {
        inversions += 1;
      }
    }
  }
  return inversions;
}

export function classifySortingInput(values: readonly number[]): SortingInputShape {
  const distinct = new Set(values);
  if (distinct.size <= 1) return "all-equal";
  if (values.every((value, index) => index === 0 || (values[index - 1] as number) <= value)) {
    return "already-sorted";
  }
  if (values.every((value, index) => index === 0 || (values[index - 1] as number) >= value)) {
    return "reverse-sorted";
  }
  if (distinct.size / Math.max(1, values.length) <= 0.65) return "many-duplicates";
  const maximumInversions = (values.length * (values.length - 1)) / 2;
  if (maximumInversions > 0 && countInversions(values) / maximumInversions <= 0.15) {
    return "nearly-sorted";
  }
  return "general";
}
