import { createAlgorithmRegistry } from "../contracts/registry";
import { bubbleSortDefinition } from "../reference/bubble-sort";
import { insertionSortDefinition } from "../reference/insertion-sort";
import { mergeSortDefinition } from "../reference/merge-sort";
import { quickSortDefinition } from "../reference/quick-sort";
import { selectionSortDefinition } from "../reference/selection-sort";

export const sortingAlgorithmRegistry = createAlgorithmRegistry([
  bubbleSortDefinition,
  selectionSortDefinition,
  insertionSortDefinition,
  mergeSortDefinition,
  quickSortDefinition,
]);
