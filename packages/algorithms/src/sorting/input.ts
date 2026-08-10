import type { AlgorithmValidationIssue } from "../contracts/algorithm-definition";

export type NumericArrayInput = {
  values: readonly number[];
};

export const sortingInputLimits = {
  minimumVisibleLength: 2,
  recommendedDefaultLength: 8,
  maximumInteractiveLength: 20,
  algorithmCapabilityLength: 200,
} as const;

export const defaultSortingInput: NumericArrayInput = {
  values: [8, 3, 5, 4, 7, 6, 1, 2],
};

export function validateNumericArrayInput(
  input: Readonly<NumericArrayInput>,
): readonly AlgorithmValidationIssue[] {
  const issues: AlgorithmValidationIssue[] = [];
  const values = input.values;
  if (values.length < sortingInputLimits.minimumVisibleLength) {
    issues.push({
      code: "SORTING_INPUT_TOO_SHORT",
      message: `Enter at least ${sortingInputLimits.minimumVisibleLength} values.`,
    });
  }
  if (values.length > sortingInputLimits.maximumInteractiveLength) {
    issues.push({
      code: "SORTING_INPUT_TOO_LONG",
      message: `Use ${sortingInputLimits.maximumInteractiveLength} or fewer values for this visual lesson.`,
    });
  }
  values.forEach((value, index) => {
    if (!Number.isFinite(value)) {
      issues.push({
        code: "SORTING_INPUT_NOT_FINITE",
        message: `Value ${index + 1} must be a finite number.`,
      });
    }
  });
  return issues;
}

export type NumericArrayParseResult =
  | { ok: true; input: NumericArrayInput }
  | { ok: false; issues: readonly AlgorithmValidationIssue[] };

export function parseNumericArrayInput(text: string): NumericArrayParseResult {
  const parts = text.split(",");
  if (parts.some((part) => part.trim() === "")) {
    return {
      ok: false,
      issues: [{ code: "SORTING_INPUT_EMPTY_VALUE", message: "Remove empty comma-separated values." }],
    };
  }
  const values = parts.map((part) => Number(part.trim()));
  const input = { values };
  const issues = validateNumericArrayInput(input);
  return issues.length > 0 ? { ok: false, issues } : { ok: true, input };
}

export const deterministicSortingExamples: readonly NumericArrayInput[] = [
  defaultSortingInput,
  { values: [2, 1, 4, 3, 6, 5, 8, 7] },
  { values: [1, 2, 3, 4, 5, 6, 7, 8] },
];
