export type CallStackFrameStatus = "active" | "waiting" | "returning" | "completed";

export type CallStackFrame = {
  id: string;
  functionName: string;
  depth: number;
  status: CallStackFrameStatus;
  parameters: Readonly<Record<string, unknown>>;
  locals: Readonly<Record<string, unknown>>;
  returnValue?: unknown;
  callerFrameId?: string | undefined;
};

export type CallStackPhase = "initial" | "calling" | "checking-base-case" | "recursing" | "returning" | "completed";

export type CallStackCounters = {
  totalCalls: number;
  recursiveCalls: number;
  baseCaseChecks: number;
  returns: number;
  maximumDepth: number;
};

export type CallStackSnapshot = {
  currentFunction?: string | undefined;
  currentInput?: number | undefined;
  currentDepth: number;
  activeFrameId?: string | undefined;
  callStack: readonly CallStackFrame[];
  maximumDepthReached: number;
  phase: CallStackPhase;
  returnedValue?: unknown;
  pendingOperation?: string | undefined;
  counters: CallStackCounters;
  status: "idle" | "running" | "completed";
};

export type CallFunctionEvent = {
  id: string;
  sequence: number;
  type: "CALL_FUNCTION";
  frame: CallStackFrame;
  recursive: boolean;
  source?: {
    semanticStepId?: string;
    blockId?: string;
    lineId?: string;
    line?: number;
    label?: string;
  };
  education?: {
    explanation?: string;
    reason?: string;
    concept?: string;
    prompt?: string;
  };
};

export type PushStackFrameEvent = {
  id: string;
  sequence: number;
  type: "PUSH_STACK_FRAME";
  frame: CallStackFrame;
  pendingOperation?: string | undefined;
  source?: CallFunctionEvent["source"];
  education?: CallFunctionEvent["education"];
};

export type CheckConditionEvent = {
  id: string;
  sequence: number;
  type: "CHECK_CONDITION";
  frameId: string;
  condition: string;
  result: boolean;
  source?: CallFunctionEvent["source"];
  education?: CallFunctionEvent["education"];
};

export type ReturnValueEvent = {
  id: string;
  sequence: number;
  type: "RETURN_VALUE";
  frameId: string;
  value: unknown;
  source?: CallFunctionEvent["source"];
  education?: CallFunctionEvent["education"];
};

export type ResumeFrameEvent = {
  id: string;
  sequence: number;
  type: "RESUME_FRAME";
  frameId: string;
  returnedFromFrameId: string;
  receivedValue: unknown;
  pendingOperation?: string | undefined;
  source?: CallFunctionEvent["source"];
  education?: CallFunctionEvent["education"];
};

export type PopStackFrameEvent = {
  id: string;
  sequence: number;
  type: "POP_STACK_FRAME";
  frameId: string;
  source?: CallFunctionEvent["source"];
  education?: CallFunctionEvent["education"];
};

export type CallStackExecutionCompletedEvent = {
  id: string;
  sequence: number;
  type: "EXECUTION_COMPLETED";
  result: number;
  source?: CallFunctionEvent["source"];
  education?: CallFunctionEvent["education"];
};

export type CallStackEvent =
  | CallFunctionEvent
  | PushStackFrameEvent
  | CheckConditionEvent
  | ReturnValueEvent
  | ResumeFrameEvent
  | PopStackFrameEvent
  | CallStackExecutionCompletedEvent;
