import { NextResponse } from "next/server";
import { Interpreter, ParserError, RuntimeExecutionError, parseCProgram, type RuntimeInputValue, type RuntimeValue } from "@/lib/interpreter";

export const runtime = "nodejs";

type DebugAction = "step" | "continue" | "pause" | "rewind" | "setBreakpoint" | "setBreaakpoint";

type DebugRequestBody = {
  code?: unknown;
  action?: unknown;
  testInput?: unknown;
  expectedOutput?: unknown;
  breakpoints?: unknown;
  breakpointLine?: unknown;
  currentStep?: unknown;
  maxSteps?: unknown;
};

const SUPPORTED_ACTIONS: ReadonlySet<DebugAction> = new Set<DebugAction>([
  "step",
  "continue",
  "pause",
  "rewind",
  "setBreakpoint",
  "setBreaakpoint",
]);

const MAX_CODE_SIZE = 200_000;
const MAX_REPLAY_STEPS = 20_000;
const DEFAULT_CONTINUE_MAX_STEPS = 10_000;
const ABSOLUTE_MAX_STEPS = 50_000;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as DebugRequestBody;
    const code = typeof body.code === "string" ? body.code : "";
    const action = normalizeAction(body.action);
    const expectedOutput = typeof body.expectedOutput === "string" ? body.expectedOutput : "";
    const breakpoints = normalizeBreakpoints(body.breakpoints);
    const breakpointLine = normalizeOptionalLineNumber(body.breakpointLine);
    const currentStep = normalizeStep(body.currentStep);
    const maxSteps = normalizeMaxSteps(body.maxSteps);
    const testInput = normalizeTestInput(body.testInput);

    if (code.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Code is required.",
        },
        { status: 400 },
      );
    }

    if (code.length > MAX_CODE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: `Code is too large. Max size is ${MAX_CODE_SIZE} characters.`,
        },
        { status: 413 },
      );
    }

    if (!action) {
      return NextResponse.json(
        {
          success: false,
          error: `Action is required. Supported actions: ${Array.from(SUPPORTED_ACTIONS.values()).join(", ")}.`,
        },
        { status: 400 },
      );
    }

    const breakpointSet = new Set<number>(breakpoints);
    if ((action === "setBreakpoint" || action === "setBreaakpoint") && breakpointLine !== null) {
      if (breakpointSet.has(breakpointLine)) {
        breakpointSet.delete(breakpointLine);
      } else {
        breakpointSet.add(breakpointLine);
      }
    }

    const program = parseCProgram(code);
    const interpreter = new Interpreter(program, {
      breakpoints: Array.from(breakpointSet),
      testInput,
    });

    const safeCurrentStep = Math.min(currentStep, MAX_REPLAY_STEPS);
    const replayStep = action === "rewind" ? Math.max(0, safeCurrentStep - 1) : safeCurrentStep;
    interpreter.replaySteps(replayStep);

    let isPaused = false;
    switch (action) {
      case "step":
        interpreter.step();
        break;
      case "continue": {
        const continueResult = interpreter.continue(maxSteps);
        isPaused = continueResult.pausedAtBreakpoint;
        break;
      }
      case "pause":
      case "rewind":
      case "setBreakpoint":
      case "setBreaakpoint":
        isPaused = true;
        break;
      default: {
        const exhaustive: never = action;
        throw new Error(`Unsupported action: ${exhaustive}`);
      }
    }

    const state = interpreter.getState();
    const matchesExpected = expectedOutput.length > 0 ? state.output === expectedOutput : true;

    return NextResponse.json({
      success: true,
      currentLine: state.currentLine,
      currentFunction: state.currentFunction,
      currentStep: state.currentStep,
      isFinished: state.isFinished,
      isPaused,
      variables: state.variables,
      arrays: state.arrays,
      callStack: state.callStack,
      output: state.output,
      expectedOutput,
      matchesExpected,
      breakpoints: interpreter.getBreakpoints(),
    });
  } catch (error) {
    if (error instanceof ParserError || error instanceof RuntimeExecutionError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 400 },
      );
    }

    const message = error instanceof Error ? error.message : "Unknown server error";
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 },
    );
  }
}

function normalizeMaxSteps(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_CONTINUE_MAX_STEPS;
  }

  const normalized = Math.floor(value);
  if (normalized <= 0) {
    return DEFAULT_CONTINUE_MAX_STEPS;
  }

  return Math.min(normalized, ABSOLUTE_MAX_STEPS);
}

function normalizeAction(value: unknown): DebugAction | null {
  if (typeof value !== "string") {
    return null;
  }

  if (SUPPORTED_ACTIONS.has(value as DebugAction)) {
    return value as DebugAction;
  }

  return null;
}

function normalizeStep(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.floor(value));
}

function normalizeOptionalLineNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  const normalized = Math.floor(value);
  return normalized > 0 ? normalized : null;
}

function normalizeBreakpoints(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const normalized = value
    .map((entry) => (typeof entry === "number" && Number.isFinite(entry) ? Math.floor(entry) : null))
    .filter((entry): entry is number => entry !== null && entry > 0);

  return Array.from(new Set(normalized));
}

function normalizeTestInput(value: unknown): Record<string, RuntimeInputValue> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.entries(value as Record<string, unknown>).reduce<Record<string, RuntimeInputValue>>(
    (accumulator, [key, rawValue]) => {
      const normalized = normalizeTestInputValue(rawValue);
      if (normalized !== null) {
        accumulator[key] = normalized;
      }
      return accumulator;
    },
    {},
  );
}

function normalizeTestInputValue(value: unknown): RuntimeInputValue | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string") {
    return value;
  }

  if (!Array.isArray(value)) {
    return null;
  }

  if (value.length === 0) {
    return [];
  }

  const matrix: RuntimeValue[][] = [];
  const vector: RuntimeValue[] = [];
  let hasNestedRows = false;
  let hasScalarEntries = false;

  for (const entry of value) {
    const normalizedScalar = normalizeScalar(entry);
    if (normalizedScalar !== null) {
      hasScalarEntries = true;
      vector.push(normalizedScalar);
      continue;
    }

    if (!Array.isArray(entry)) {
      return null;
    }

    const row: RuntimeValue[] = [];
    for (const cell of entry) {
      const normalizedCell = normalizeScalar(cell);
      if (normalizedCell === null) {
        return null;
      }
      row.push(normalizedCell);
    }

    hasNestedRows = true;
    matrix.push(row);
  }

  if (hasNestedRows && hasScalarEntries) {
    return null;
  }

  return hasNestedRows ? matrix : vector;
}

function normalizeScalar(value: unknown): RuntimeValue | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string") {
    return value;
  }

  return null;
}
