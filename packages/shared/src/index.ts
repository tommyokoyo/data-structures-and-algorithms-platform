export function assertUnreachable(value: never): never {
  throw new Error(`Unreachable value: ${String(value)}`);
}

export function createStableId(prefix: string, sequence: number): string {
  return `${prefix}-${sequence.toString().padStart(4, "0")}`;
}
