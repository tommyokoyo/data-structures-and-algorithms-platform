import type { ComplexityProfile } from "./complexity";

export type SortingFamily =
  | "EXCHANGE"
  | "SELECTION"
  | "INSERTION"
  | "DIVIDE_AND_CONQUER"
  | "HEAP"
  | "DISTRIBUTION";

export type SortingAlgorithmMetadata = {
  id: string;
  name: string;
  shortDescription: string;
  family: SortingFamily;
  stable: boolean;
  inPlace: boolean;
  adaptive: boolean;
  comparisonBased: boolean;
  complexity: ComplexityProfile;
  commonUseCases: readonly string[];
  majorWeaknesses: readonly string[];
  prerequisiteConcepts: readonly string[];
};
