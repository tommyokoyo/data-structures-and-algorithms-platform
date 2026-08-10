import {
  callStackSnapshotReducer,
  createCallStackSnapshot,
  type AlgorithmExecutionTrace,
  type CallStackEvent,
  type CallStackFrame,
  type CallStackSnapshot,
} from "@alp/algorithm-engine";
import { createStableId } from "@alp/shared";
import type { AlgorithmSourceBlock, SemanticSourceReference } from "../sorting/source";
import type { PredictionQuestion } from "../sorting/prediction-runtime";

export type FactorialInput = {
  n: number;
};

export const factorialMetadata = {
  conceptId: "recursion",
  version: "1.5.0",
} as const;

const semanticSteps = [
  "enter-function",
  "check-base-case",
  "return-base-value",
  "prepare-smaller-input",
  "call-recursively",
  "wait-for-result",
  "resume-caller",
  "combine-result",
  "return-result",
  "complete-execution",
] as const;

function source(semanticStepId: (typeof semanticSteps)[number], lineId: string, line: number, label: string) {
  return {
    semanticStepId,
    blockId: "factorial-pseudocode",
    lineId,
    line,
    label,
  };
}

function eventId(sequence: number): string {
  return createStableId("factorial", sequence);
}

type CallStackEventDraft = CallStackEvent extends infer TEvent
  ? TEvent extends CallStackEvent
    ? Omit<TEvent, "id" | "sequence">
    : never
  : never;

function emit(events: CallStackEvent[], event: CallStackEventDraft): void {
  const sequence = events.length;
  events.push({ ...event, id: eventId(sequence), sequence } as CallStackEvent);
}

function frame(n: number, depth: number, callerFrameId?: string): CallStackFrame {
  return {
    id: `factorial-${n}-depth-${depth}`,
    functionName: "factorial",
    depth,
    status: "active",
    parameters: { n },
    locals: n > 1 ? { smallerInput: n - 1 } : {},
    ...(callerFrameId ? { callerFrameId } : {}),
  };
}

export function validateFactorialInput(input: Readonly<FactorialInput>): readonly string[] {
  const issues: string[] = [];
  if (!Number.isInteger(input.n)) {
    issues.push("Factorial input must be a whole number.");
  }
  if (input.n < 0) {
    issues.push("This lesson does not allow negative factorial input.");
  }
  if (input.n > 8) {
    issues.push("Use a value from 0 through 8 so the educational trace remains readable.");
  }
  return issues;
}

export function factorialValue(n: number): number {
  let result = 1;
  for (let value = 2; value <= n; value += 1) {
    result *= value;
  }
  return result;
}

export function createFactorialTraceEvents(input: Readonly<FactorialInput>): readonly CallStackEvent[] {
  const issues = validateFactorialInput(input);
  if (issues.length > 0) {
    throw new Error(issues.join(" "));
  }

  const events: CallStackEvent[] = [];
  const frames: CallStackFrame[] = [];

  for (let current = input.n, depth = 1; current > 1; current -= 1, depth += 1) {
    const caller = frames.at(-1);
    const currentFrame = frame(current, depth, caller?.id);
    emit(events, {
      type: "CALL_FUNCTION",
      frame: currentFrame,
      recursive: depth > 1,
      source: source("enter-function", "function", 1, `Call factorial(${current})`),
      education: {
        explanation: `Calling factorial(${current}).`,
        reason: "Each call receives its own parameter value and stack frame.",
        concept: "recursive function",
      },
    });
    emit(events, {
      type: "PUSH_STACK_FRAME",
      frame: currentFrame,
      pendingOperation: current > 1 ? `${current} * factorial(${current - 1})` : undefined,
      source: source("enter-function", "function", 1, "Create stack frame"),
      education: {
        explanation: "A stack frame is created for this function call. This frame stores its own value of n.",
        concept: "stack frame",
      },
    });
    emit(events, {
      type: "CHECK_CONDITION",
      frameId: currentFrame.id,
      condition: "n <= 1",
      result: false,
      source: source("check-base-case", "base-check", 2, "Check base case"),
      education: {
        explanation: `n is ${current}, so the base case is false.`,
        reason: "The function must reduce the problem before it can finish.",
        concept: "base case",
      },
    });
    emit(events, {
      type: "CHECK_CONDITION",
      frameId: currentFrame.id,
      condition: `next input is ${current - 1}`,
      result: true,
      source: source("prepare-smaller-input", "smaller-result", 5, "Prepare smaller input"),
      education: {
        explanation: `factorial(${current}) needs factorial(${current - 1}).`,
        reason: "The input shrinks, moving execution toward the base case.",
        concept: "shrinking input",
      },
    });
    emit(events, {
      type: "CHECK_CONDITION",
      frameId: currentFrame.id,
      condition: "caller waits for smaller result",
      result: true,
      source: source("wait-for-result", "smaller-result", 5, "Wait for result"),
      education: {
        explanation: "The current frame waits while a new call begins.",
        reason: "It cannot multiply until the smaller call returns a value.",
        concept: "call phase",
      },
    });
    frames.push(currentFrame);
  }

  const baseN = input.n <= 1 ? input.n : 1;
  const baseDepth = input.n <= 1 ? 1 : input.n;
  const baseCaller = frames.at(-1);
  const baseFrame = frame(baseN, baseDepth, baseCaller?.id);
  emit(events, {
    type: "CALL_FUNCTION",
    frame: baseFrame,
    recursive: Boolean(baseCaller),
    source: source("enter-function", "function", 1, `Call factorial(${baseN})`),
    education: {
      explanation: `Calling factorial(${baseN}).`,
      reason: "This call also receives its own stack frame.",
      concept: "recursive function",
    },
  });
  emit(events, {
    type: "PUSH_STACK_FRAME",
    frame: baseFrame,
    source: source("enter-function", "function", 1, "Create base-case frame"),
    education: {
      explanation: "A stack frame is created for the base-case call.",
      concept: "stack frame",
    },
  });
  emit(events, {
    type: "CHECK_CONDITION",
    frameId: baseFrame.id,
    condition: "n <= 1",
    result: true,
    source: source("check-base-case", "base-check", 2, "Check base case"),
    education: {
      explanation: `n is ${baseN}, so this call can return 1 immediately.`,
      reason: "The base case stops further recursive calls.",
      concept: "termination",
    },
  });
  emit(events, {
    type: "RETURN_VALUE",
    frameId: baseFrame.id,
    value: 1,
    source: source("return-base-value", "base-return", 3, "Return base value"),
    education: {
      explanation: "The recursion can stop descending.",
      reason: "The smallest version of the problem has a known answer.",
      concept: "return phase",
    },
  });
  emit(events, {
    type: "POP_STACK_FRAME",
    frameId: baseFrame.id,
    source: source("return-base-value", "base-return", 3, "Pop base frame"),
    education: {
      explanation: "The base-case frame is removed from the call stack.",
      concept: "stack frame",
    },
  });

  let returnedValue = 1;
  for (let index = frames.length - 1; index >= 0; index -= 1) {
    const currentFrame = frames[index];
    if (!currentFrame) continue;
    const n = currentFrame.parameters.n as number;
    emit(events, {
      type: "RESUME_FRAME",
      frameId: currentFrame.id,
      returnedFromFrameId: index === frames.length - 1 ? baseFrame.id : frames[index + 1]?.id ?? baseFrame.id,
      receivedValue: returnedValue,
      pendingOperation: `${n} * ${returnedValue}`,
      source: source("resume-caller", "smaller-result", 5, "Resume caller"),
      education: {
        explanation: `factorial(${n}) receives ${returnedValue} from factorial(${n - 1}).`,
        reason: "Its waiting stack frame becomes active again.",
        concept: "return phase",
      },
    });
    const nextValue = n * returnedValue;
    emit(events, {
      type: "RETURN_VALUE",
      frameId: currentFrame.id,
      value: nextValue,
      source: source("combine-result", "combine-return", 6, "Combine returned value"),
      education: {
        explanation: `factorial(${n}) calculates ${n} * ${returnedValue} and returns ${nextValue}.`,
        reason: "The caller finishes its pending multiplication after the smaller result returns.",
        concept: "pending work",
      },
    });
    emit(events, {
      type: "POP_STACK_FRAME",
      frameId: currentFrame.id,
      source: source("return-result", "combine-return", 6, "Pop completed frame"),
      education: {
        explanation: `The factorial(${n}) frame is removed after returning ${nextValue}.`,
        concept: "stack frame",
      },
    });
    returnedValue = nextValue;
  }

  emit(events, {
    type: "EXECUTION_COMPLETED",
    result: returnedValue,
    source: source("complete-execution", "combine-return", 6, "Complete execution"),
    education: {
      explanation: `factorial(${input.n}) evaluates to ${returnedValue}. The call stack is empty.`,
      reason: "All calls have returned to their callers.",
      concept: "termination",
    },
  });

  return events;
}

export function createFactorialExecutionTrace(
  input: Readonly<FactorialInput>,
): AlgorithmExecutionTrace<FactorialInput, number, CallStackSnapshot, CallStackEvent> {
  const normalizedInput = { n: input.n };
  const initialSnapshot = createCallStackSnapshot();
  const events = createFactorialTraceEvents(normalizedInput);
  const finalSnapshot = events.reduce(callStackSnapshotReducer, initialSnapshot);
  return {
    executionId: `factorial:${normalizedInput.n}`,
    algorithmId: factorialMetadata.conceptId,
    algorithmVersion: factorialMetadata.version,
    input: normalizedInput,
    initialSnapshot,
    events,
    finalSnapshot,
    result: factorialValue(normalizedInput.n),
    metadata: {
      eventCount: events.length,
    },
  };
}

function block(id: string, language: AlgorithmSourceBlock["language"], title: string, lines: AlgorithmSourceBlock["lines"]): AlgorithmSourceBlock {
  return { id, language, title, lines };
}

export const factorialSourceBlocks: readonly AlgorithmSourceBlock[] = [
  block("factorial-pseudocode", "pseudocode", "Factorial Pseudocode", [
    { id: "function", lineNumber: 1, code: "function factorial(n)", indentation: 0 },
    { id: "base-check", lineNumber: 2, code: "if n is 0 or 1", indentation: 1 },
    { id: "base-return", lineNumber: 3, code: "return 1", indentation: 2 },
    { id: "blank", lineNumber: 4, code: "", indentation: 0 },
    { id: "smaller-result", lineNumber: 5, code: "smaller result = factorial(n - 1)", indentation: 1 },
    { id: "combine-return", lineNumber: 6, code: "return n * smaller result", indentation: 1 },
  ]),
  block("factorial-typescript", "typescript", "Factorial TypeScript", [
    { id: "function", lineNumber: 1, code: "export function factorial(n: number): number {", indentation: 0 },
    { id: "base-check", lineNumber: 2, code: "if (n <= 1) {", indentation: 1 },
    { id: "base-return", lineNumber: 3, code: "return 1;", indentation: 2 },
    { id: "close-if", lineNumber: 4, code: "}", indentation: 1 },
    { id: "blank", lineNumber: 5, code: "", indentation: 0 },
    { id: "smaller-result", lineNumber: 6, code: "const smallerResult = factorial(n - 1);", indentation: 1 },
    { id: "combine-return", lineNumber: 7, code: "return n * smallerResult;", indentation: 1 },
    { id: "close-function", lineNumber: 8, code: "}", indentation: 0 },
  ]),
  block("factorial-javascript", "javascript", "Factorial JavaScript", [
    { id: "function", lineNumber: 1, code: "function factorial(n) {", indentation: 0 },
    { id: "base-check", lineNumber: 2, code: "if (n <= 1) {", indentation: 1 },
    { id: "base-return", lineNumber: 3, code: "return 1;", indentation: 2 },
    { id: "close-if", lineNumber: 4, code: "}", indentation: 1 },
    { id: "blank", lineNumber: 5, code: "", indentation: 0 },
    { id: "smaller-result", lineNumber: 6, code: "const smallerResult = factorial(n - 1);", indentation: 1 },
    { id: "combine-return", lineNumber: 7, code: "return n * smallerResult;", indentation: 1 },
    { id: "close-function", lineNumber: 8, code: "}", indentation: 0 },
  ]),
  block("factorial-python", "python", "Factorial Python", [
    { id: "function", lineNumber: 1, code: "def factorial(n):", indentation: 0 },
    { id: "base-check", lineNumber: 2, code: "if n <= 1:", indentation: 1 },
    { id: "base-return", lineNumber: 3, code: "return 1", indentation: 2 },
    { id: "blank", lineNumber: 4, code: "", indentation: 0 },
    { id: "smaller-result", lineNumber: 5, code: "smaller_result = factorial(n - 1)", indentation: 1 },
    { id: "combine-return", lineNumber: 6, code: "return n * smaller_result", indentation: 1 },
  ]),
  block("factorial-java", "java", "Factorial Java", [
    { id: "function", lineNumber: 1, code: "public static int factorial(int n) {", indentation: 0 },
    { id: "base-check", lineNumber: 2, code: "if (n <= 1) {", indentation: 1 },
    { id: "base-return", lineNumber: 3, code: "return 1;", indentation: 2 },
    { id: "close-if", lineNumber: 4, code: "}", indentation: 1 },
    { id: "blank", lineNumber: 5, code: "", indentation: 0 },
    { id: "smaller-result", lineNumber: 6, code: "int smallerResult = factorial(n - 1);", indentation: 1 },
    { id: "combine-return", lineNumber: 7, code: "return n * smallerResult;", indentation: 1 },
    { id: "close-function", lineNumber: 8, code: "}", indentation: 0 },
  ]),
];

const sourceBlocks = ["pseudocode", "typescript", "javascript", "python", "java"].map((language) =>
  `factorial-${language}`,
);

function mapStep(semanticStepId: (typeof semanticSteps)[number], lineIds: readonly string[]): SemanticSourceReference {
  return {
    semanticStepId,
    fallbackLabel: semanticStepId.replaceAll("-", " "),
    references: sourceBlocks.map((blockId) => ({ blockId, lineIds })),
  };
}

export const factorialSemanticSourceMap: readonly SemanticSourceReference[] = [
  mapStep("enter-function", ["function"]),
  mapStep("check-base-case", ["base-check"]),
  mapStep("return-base-value", ["base-return"]),
  mapStep("prepare-smaller-input", ["smaller-result"]),
  mapStep("call-recursively", ["smaller-result"]),
  mapStep("wait-for-result", ["smaller-result"]),
  mapStep("resume-caller", ["smaller-result"]),
  mapStep("combine-result", ["combine-return"]),
  mapStep("return-result", ["combine-return"]),
  mapStep("complete-execution", ["combine-return"]),
];

export function generateFactorialPredictionQuestions(
  trace: AlgorithmExecutionTrace<FactorialInput, number, CallStackSnapshot, CallStackEvent>,
): readonly PredictionQuestion[] {
  if (trace.input.n <= 1) {
    return [
      {
        id: `${trace.executionId}:base-case`,
        type: "STATE_REASONING",
        checkpointPosition: "beginning",
        prompt: "Will this call stop or recurse again?",
        triggerSequence: 2,
        options: [
          { id: "stop", label: "Stop at the base case" },
          { id: "recurse", label: "Call factorial(-1)" },
        ],
        correctOptionId: "stop",
        explanation: "n is already 0 or 1, so the base case returns 1.",
      },
    ];
  }

  const resultTwo = factorialValue(2);
  return [
    {
      id: `${trace.executionId}:next-argument`,
      type: "STATE_REASONING",
      checkpointPosition: "beginning",
      prompt: "What value of n will the next call receive?",
      triggerSequence: 3,
      options: [
        { id: `n-${trace.input.n - 1}`, label: String(trace.input.n - 1) },
        { id: `n-${trace.input.n}`, label: String(trace.input.n) },
        { id: `n-${trace.input.n + 1}`, label: String(trace.input.n + 1) },
      ],
      correctOptionId: `n-${trace.input.n - 1}`,
      explanation: "The recursive call uses n - 1, so the input shrinks.",
    },
    {
      id: `${trace.executionId}:stack-depth`,
      type: "STATE_REASONING",
      checkpointPosition: "middle-a",
      prompt: "How many stack frames exist at the deepest point?",
      triggerSequence: Math.max(0, trace.events.find((event) => event.type === "CHECK_CONDITION" && event.education?.concept === "termination")?.sequence ?? 0),
      options: [
        { id: `depth-${trace.input.n}`, label: String(trace.input.n) },
        { id: "depth-1", label: "1" },
        { id: `depth-${trace.input.n + 1}`, label: String(trace.input.n + 1) },
      ],
      correctOptionId: `depth-${trace.input.n}`,
      explanation: "factorial(4), factorial(3), factorial(2), and factorial(1) are all waiting or active.",
    },
    {
      id: `${trace.executionId}:return-two`,
      type: "STATE_REASONING",
      checkpointPosition: "middle-b",
      prompt: "What value will factorial(2) return?",
      triggerSequence: trace.events.find((event) => event.type === "RESUME_FRAME" && event.frameId.includes("factorial-2-"))?.sequence ?? 0,
      options: [
        { id: "value-2", label: String(resultTwo) },
        { id: "value-1", label: "1" },
        { id: "value-3", label: "3" },
      ],
      correctOptionId: "value-2",
      explanation: "factorial(2) receives 1, then computes 2 * 1.",
    },
    {
      id: `${trace.executionId}:final-result`,
      type: "STATE_REASONING",
      checkpointPosition: "ending",
      prompt: "What value will the original call receive?",
      triggerSequence: Math.max(0, trace.events.length - 2),
      options: [
        { id: `value-${trace.result}`, label: String(trace.result) },
        { id: `value-${trace.input.n}`, label: String(trace.input.n) },
        { id: "value-1", label: "1" },
      ],
      correctOptionId: `value-${trace.result}`,
      explanation: `All pending multiplications combine to produce ${trace.result}.`,
    },
  ];
}
