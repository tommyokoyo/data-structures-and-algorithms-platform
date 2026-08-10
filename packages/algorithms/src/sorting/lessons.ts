import { bubbleSortLesson } from "../reference/bubble-sort";
import { insertionSortLesson } from "../reference/insertion-sort";
import { mergeSortLesson } from "../reference/merge-sort";
import { quickSortLesson } from "../reference/quick-sort";
import { selectionSortLesson } from "../reference/selection-sort";
import type { AlgorithmLesson } from "./lesson";

export const sortingLessons: readonly AlgorithmLesson[] = [
  bubbleSortLesson,
  selectionSortLesson,
  insertionSortLesson,
  mergeSortLesson,
  quickSortLesson,
];

export function getSortingLessonByAlgorithmId(algorithmId: string): AlgorithmLesson | undefined {
  return sortingLessons.find((lesson) => lesson.algorithmId === algorithmId);
}
