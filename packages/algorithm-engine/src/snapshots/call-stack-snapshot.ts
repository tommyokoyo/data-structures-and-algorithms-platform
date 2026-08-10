import type { CallStackEvent, CallStackFrame, CallStackSnapshot } from "../events/call-stack";

export function createCallStackSnapshot(): CallStackSnapshot {
  return {
    currentDepth: 0,
    callStack: [],
    maximumDepthReached: 0,
    phase: "initial",
    counters: {
      totalCalls: 0,
      recursiveCalls: 0,
      baseCaseChecks: 0,
      returns: 0,
      maximumDepth: 0,
    },
    status: "idle",
  };
}

function updateFrame(
  frames: readonly CallStackFrame[],
  frameId: string,
  updater: (frame: CallStackFrame) => CallStackFrame,
): readonly CallStackFrame[] {
  return frames.map((frame) => (frame.id === frameId ? updater(frame) : frame));
}

function activateOnly(frames: readonly CallStackFrame[], frameId: string): readonly CallStackFrame[] {
  return frames.map((frame) => {
    if (frame.id === frameId) {
      return { ...frame, status: "active" };
    }
    return frame.status === "completed" ? frame : { ...frame, status: "waiting" };
  });
}

export function callStackSnapshotReducer(
  snapshot: Readonly<CallStackSnapshot>,
  event: CallStackEvent,
): CallStackSnapshot {
  switch (event.type) {
    case "CALL_FUNCTION": {
      const counters = {
        ...snapshot.counters,
        totalCalls: snapshot.counters.totalCalls + 1,
        recursiveCalls: snapshot.counters.recursiveCalls + (event.recursive ? 1 : 0),
      };
      return {
        ...snapshot,
        currentFunction: event.frame.functionName,
        currentInput: typeof event.frame.parameters.n === "number" ? event.frame.parameters.n : snapshot.currentInput,
        currentDepth: event.frame.depth,
        activeFrameId: event.frame.id,
        phase: "calling",
        counters,
        status: "running",
      };
    }
    case "PUSH_STACK_FRAME": {
      const waiting = snapshot.callStack.map((frame) =>
        frame.status === "completed" ? frame : { ...frame, status: "waiting" as const },
      );
      const nextStack = [...waiting, { ...event.frame, status: "active" as const }];
      const maximumDepth = Math.max(snapshot.counters.maximumDepth, nextStack.length);
      return {
        ...snapshot,
        currentFunction: event.frame.functionName,
        currentInput: typeof event.frame.parameters.n === "number" ? event.frame.parameters.n : snapshot.currentInput,
        currentDepth: event.frame.depth,
        activeFrameId: event.frame.id,
        callStack: nextStack,
        maximumDepthReached: maximumDepth,
        pendingOperation: event.pendingOperation,
        counters: { ...snapshot.counters, maximumDepth },
        phase: "calling",
        status: "running",
      };
    }
    case "CHECK_CONDITION":
      return {
        ...snapshot,
        activeFrameId: event.frameId,
        callStack: activateOnly(snapshot.callStack, event.frameId),
        counters: {
          ...snapshot.counters,
          baseCaseChecks: snapshot.counters.baseCaseChecks + (event.condition === "n <= 1" ? 1 : 0),
        },
        phase: "checking-base-case",
        status: "running",
      };
    case "RETURN_VALUE":
      return {
        ...snapshot,
        activeFrameId: event.frameId,
        returnedValue: event.value,
        callStack: updateFrame(snapshot.callStack, event.frameId, (frame) => ({
          ...frame,
          status: "returning",
          returnValue: event.value,
        })),
        counters: {
          ...snapshot.counters,
          returns: snapshot.counters.returns + 1,
        },
        phase: "returning",
        status: "running",
      };
    case "RESUME_FRAME":
      return {
        ...snapshot,
        activeFrameId: event.frameId,
        returnedValue: event.receivedValue,
        pendingOperation: event.pendingOperation,
        callStack: activateOnly(
          updateFrame(snapshot.callStack, event.frameId, (frame) => ({
            ...frame,
            locals: { ...frame.locals, smallerResult: event.receivedValue },
          })),
          event.frameId,
        ),
        phase: "returning",
        status: "running",
      };
    case "POP_STACK_FRAME": {
      const popped = snapshot.callStack.find((frame) => frame.id === event.frameId);
      const nextStack = snapshot.callStack.filter((frame) => frame.id !== event.frameId);
      const activeFrame = nextStack.at(-1);
      return {
        ...snapshot,
        activeFrameId: activeFrame?.id,
        currentFunction: activeFrame?.functionName,
        currentInput: typeof activeFrame?.parameters.n === "number" ? activeFrame.parameters.n : snapshot.currentInput,
        currentDepth: activeFrame?.depth ?? 0,
        returnedValue: popped?.returnValue ?? snapshot.returnedValue,
        callStack: activeFrame ? activateOnly(nextStack, activeFrame.id) : nextStack,
        phase: nextStack.length === 0 ? "completed" : "returning",
        status: "running",
      };
    }
    case "EXECUTION_COMPLETED":
      return {
        ...snapshot,
        activeFrameId: undefined,
        currentDepth: 0,
        callStack: [],
        returnedValue: event.result,
        phase: "completed",
        status: "completed",
      };
  }
}
