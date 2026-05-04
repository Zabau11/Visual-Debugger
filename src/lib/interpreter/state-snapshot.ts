import type { ExecutionState, VariableSnapshot } from "@/lib/interpreter/types";

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class StateSnapshot {
  readonly currentLine: number;
  readonly currentStep: number;
  readonly isFinished: boolean;
  readonly variables: ExecutionState["variables"];
  readonly typedVariables: Record<string, VariableSnapshot>;
  readonly arrays: ExecutionState["arrays"];
  readonly callStack: ExecutionState["callStack"];
  readonly output: string;

  constructor(state: ExecutionState, typedVariables: Record<string, VariableSnapshot>) {
    this.currentLine = state.currentLine;
    this.currentStep = state.currentStep;
    this.isFinished = state.isFinished;
    this.variables = deepClone(state.variables);
    this.typedVariables = deepClone(typedVariables);
    this.arrays = deepClone(state.arrays);
    this.callStack = deepClone(state.callStack);
    this.output = state.output;
  }
}
