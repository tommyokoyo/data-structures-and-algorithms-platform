export type ComplexityClass =
  | "O(1)"
  | "O(log n)"
  | "O(n)"
  | "O(n log n)"
  | "O(n^2)"
  | "O(2^n)"
  | "O(n!)";

export type ComplexityMeasure = {
  class: ComplexityClass;
  label: string;
  note?: string;
};

export type ComplexityProfile = {
  best: ComplexityMeasure;
  average: ComplexityMeasure;
  worst: ComplexityMeasure;
  space: ComplexityMeasure;
};

export type ComplexityExplanation = ComplexityProfile & {
  summary: string;
};
