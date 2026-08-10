import type { AlgorithmEvent } from "@alp/algorithm-engine";
import type { ComplexityExplanation } from "./complexity";
import type { AlgorithmSourceBlock, SemanticSourceReference } from "./source";

export type LessonSection = {
  title: string;
  body: readonly string[];
};

export type CommonMistake = {
  id: string;
  title: string;
  correction: string;
};

export type PredictionTrigger =
  | {
      type: "BEFORE_EVENT_TYPE";
      eventType: AlgorithmEvent["type"];
      occurrence?: number;
    }
  | {
      type: "BEFORE_SEQUENCE";
      sequence: number;
    }
  | {
      type: "WHEN_CONDITION";
      conditionId: string;
    };

export type PredictionOption = {
  id: string;
  label: string;
};

export type LearnerPrediction = {
  id: string;
  prompt: string;
  trigger: PredictionTrigger;
  options: readonly PredictionOption[];
  correctOptionId: string;
  explanation: string;
  concept: string;
};

export type ReviewQuestion = {
  id: string;
  prompt: string;
  answer: string;
};

export type AlgorithmLesson = {
  id: string;
  algorithmId: string;
  title: string;
  summary: string;
  learningObjectives: readonly string[];
  prerequisites: readonly string[];
  intuition: LessonSection;
  mechanics: LessonSection;
  interviewReasoning: LessonSection;
  sourceBlocks: readonly AlgorithmSourceBlock[];
  sourceMap?: readonly SemanticSourceReference[];
  complexity: ComplexityExplanation;
  commonMistakes: readonly CommonMistake[];
  predictions: readonly LearnerPrediction[];
  reviewQuestions: readonly ReviewQuestion[];
};
