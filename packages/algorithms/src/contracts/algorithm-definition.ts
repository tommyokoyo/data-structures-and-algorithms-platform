import type { AlgorithmExecutionTrace, SnapshotReducer } from "@alp/algorithm-engine";
import type { ComplexityProfile } from "../sorting/complexity";
import {
  validateSemanticSourceReferences,
  validateStableSourceLineIds,
  type AlgorithmSourceBlock,
  type SemanticSourceReference,
} from "../sorting/source";

export type AlgorithmCategory = "sorting" | "searching" | "data-structure" | "graph";

export type AlgorithmValidationIssue = {
  code: string;
  message: string;
};

export type AlgorithmInputContract<TInput> = {
  defaultInput: TInput;
  validate: (input: Readonly<TInput>) => readonly AlgorithmValidationIssue[];
};

export type AlgorithmMetadata = {
  concepts: readonly string[];
  complexity: ComplexityProfile;
  sourceBlocks: readonly AlgorithmSourceBlock[];
  semanticSourceMap?: readonly SemanticSourceReference[];
};

export type AlgorithmDefinition<TInput, TResult, TEvent, TSnapshot> = {
  id: string;
  version: string;
  category: AlgorithmCategory;
  name: string;
  description: string;
  input: AlgorithmInputContract<TInput>;
  execute: (input: Readonly<TInput>) => AlgorithmExecutionTrace<TInput, TResult, TSnapshot>;
  reducer: SnapshotReducer<TSnapshot, TEvent>;
  createInitialSnapshot: (input: Readonly<TInput>) => TSnapshot;
  metadata: AlgorithmMetadata;
};

export function isSemanticVersion(version: string): boolean {
  return /^\d+\.\d+\.\d+$/.test(version);
}

export function validateAlgorithmDefinition(
  definition: Pick<
    AlgorithmDefinition<unknown, unknown, unknown, unknown>,
    "id" | "version" | "name" | "metadata"
  >,
): readonly AlgorithmValidationIssue[] {
  const issues: AlgorithmValidationIssue[] = [];
  if (definition.id.trim().length === 0) {
    issues.push({ code: "ALGORITHM_ID_REQUIRED", message: "Algorithm id is required." });
  }
  if (!isSemanticVersion(definition.version)) {
    issues.push({ code: "INVALID_VERSION", message: "Algorithm version must use semantic versioning." });
  }
  if (definition.name.trim().length === 0) {
    issues.push({ code: "ALGORITHM_NAME_REQUIRED", message: "Algorithm name is required." });
  }
  if (definition.metadata.sourceBlocks.length === 0) {
    issues.push({ code: "SOURCE_REQUIRED", message: "At least one source block is required." });
  }
  for (const sourceIssue of validateStableSourceLineIds(definition.metadata.sourceBlocks)) {
    issues.push({ code: "INVALID_SOURCE", message: sourceIssue });
  }
  for (const sourceIssue of validateSemanticSourceReferences(
    definition.metadata.sourceBlocks,
    definition.metadata.semanticSourceMap ?? [],
  )) {
    issues.push({ code: "INVALID_SOURCE_MAP", message: sourceIssue });
  }
  return issues;
}
