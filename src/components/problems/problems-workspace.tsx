"use client";

import {
  BracketsCurly,
  Bug,
  CaretLeft,
  CaretRight,
  CheckCircle,
  ClockCountdown,
  Pause,
  Play,
  WarningCircle,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";

type Difficulty = "Easy" | "Medium" | "Hard";

type ProblemExample = {
  input: string;
  output: string;
  explanation: string;
};

type ProblemItem = {
  id: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  statement: string;
  examples: ProblemExample[];
  constraints: string[];
  starterCode: string;
  sampleInput: string;
};

type CompileResponse = {
  ok: boolean;
  stage: "compile" | "run";
  stdout: string;
  stderr: string;
  exitCode: number;
  message?: string;
  timedOut?: boolean;
};

type TraceBadge = {
  label: string;
  value: string;
};

type TraceStep = {
  key: string;
  title: string;
  detail: string;
  values: number[];
  focusIndices: number[];
  compareIndices: number[];
  badges: TraceBadge[];
};

type TraceBuildSuccess = {
  ok: true;
  steps: TraceStep[];
  expectedOutput: string;
  inputSummary: string;
};

type TraceBuildFailure = {
  ok: false;
  message: string;
};

type TraceBuildResult = TraceBuildSuccess | TraceBuildFailure;

type TraceEvaluation = {
  isCorrect: boolean;
  message: string;
};

type TraceSession = {
  problemId: string;
  inputSnapshot: string;
  actualOutput: string;
  expectedOutput: string;
  inputSummary: string;
  steps: TraceStep[];
  evaluation: TraceEvaluation;
};

type ParsedArrayInput =
  | {
      ok: true;
      values: number[];
    }
  | {
      ok: false;
      message: string;
    };

type ParsedTwoSumInput =
  | {
      ok: true;
      target: number;
      nums: number[];
    }
  | {
      ok: false;
      message: string;
    };

const MAX_TRACE_STEPS = 72;

const problemSet: ProblemItem[] = [
  {
    id: "array-sum",
    title: "Array Sum",
    difficulty: "Easy",
    tags: ["Array", "Loop", "Math"],
    statement:
      "Given an integer array, output the total sum of all elements. The first number is n followed by n integers.",
    examples: [
      {
        input: "5\n1 2 3 4 5",
        output: "15",
        explanation: "1 + 2 + 3 + 4 + 5 = 15",
      },
    ],
    constraints: ["1 <= n <= 200000", "-1e9 <= ai <= 1e9"],
    starterCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  int n;
  cin >> n;

  long long sum = 0;
  for (int i = 0; i < n; ++i) {
    long long value;
    cin >> value;
    sum += value;
  }

  cout << sum << "\\n";
  return 0;
}
`,
    sampleInput: "5\n1 2 3 4 5\n",
  },
  {
    id: "two-sum-indices",
    title: "Two Sum (indices)",
    difficulty: "Easy",
    tags: ["Array", "Hash Map"],
    statement:
      "Given an array and target, print the indices of two numbers that add up to target. If none exists, print -1 -1.",
    examples: [
      {
        input: "4 9\n2 7 11 15",
        output: "0 1",
        explanation: "nums[0] + nums[1] = 2 + 7 = 9",
      },
    ],
    constraints: ["2 <= n <= 200000", "-1e9 <= nums[i], target <= 1e9"],
    starterCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  int n, target;
  cin >> n >> target;
  vector<int> nums(n);
  for (int i = 0; i < n; ++i) {
    cin >> nums[i];
  }

  unordered_map<int, int> seen;
  for (int i = 0; i < n; ++i) {
    int need = target - nums[i];
    auto it = seen.find(need);
    if (it != seen.end()) {
      cout << it->second << " " << i << "\\n";
      return 0;
    }
    seen[nums[i]] = i;
  }

  cout << "-1 -1\\n";
  return 0;
}
`,
    sampleInput: "4 9\n2 7 11 15\n",
  },
  {
    id: "longest-increasing-streak",
    title: "Longest Increasing Streak",
    difficulty: "Medium",
    tags: ["Array", "Two Pointers"],
    statement:
      "Find the length of the longest contiguous strictly increasing segment in an array.",
    examples: [
      {
        input: "8\n1 2 3 2 4 5 6 1",
        output: "4",
        explanation: "The best streak is [2, 4, 5, 6] with length 4.",
      },
    ],
    constraints: ["1 <= n <= 200000", "-1e9 <= ai <= 1e9"],
    starterCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  int n;
  cin >> n;
  vector<long long> a(n);
  for (int i = 0; i < n; ++i) {
    cin >> a[i];
  }

  int best = 1;
  int current = 1;
  for (int i = 1; i < n; ++i) {
    if (a[i] > a[i - 1]) {
      current++;
    } else {
      current = 1;
    }
    best = max(best, current);
  }

  cout << best << "\\n";
  return 0;
}
`,
    sampleInput: "8\n1 2 3 2 4 5 6 1\n",
  },
];

const difficultyTone: Record<Difficulty, string> = {
  Easy: "text-[var(--ui-success)] bg-[rgba(22,101,52,0.1)] border-[rgba(22,101,52,0.28)]",
  Medium: "text-[var(--ui-accent)] bg-[rgba(30,64,175,0.1)] border-[rgba(30,64,175,0.32)]",
  Hard: "text-[var(--ui-danger)] bg-[rgba(159,18,57,0.1)] border-[rgba(159,18,57,0.3)]",
};

function buildInitialDrafts() {
  return Object.fromEntries(problemSet.map((problem) => [problem.id, problem.starterCode])) as Record<string, string>;
}

function buildInitialInputs() {
  return Object.fromEntries(problemSet.map((problem) => [problem.id, problem.sampleInput])) as Record<string, string>;
}

function parseNumericTokens(rawInput: string) {
  const parts = rawInput.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return null;
  }

  const numbers = parts.map(Number);
  if (numbers.some((value) => Number.isNaN(value))) {
    return null;
  }

  return numbers;
}

function normalizeStdout(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function clampToRange(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function parseArrayInput(rawInput: string): ParsedArrayInput {
  const tokens = parseNumericTokens(rawInput);
  if (!tokens) {
    return {
      ok: false,
      message: "Input should contain only numbers for this trace.",
    };
  }

  const declaredLength = Math.trunc(tokens[0]);
  if (declaredLength < 1) {
    return {
      ok: false,
      message: "The first value (n) must be >= 1.",
    };
  }

  if (tokens.length < declaredLength + 1) {
    return {
      ok: false,
      message: `Expected ${declaredLength} values after n, but received ${Math.max(tokens.length - 1, 0)}.`,
    };
  }

  return {
    ok: true,
    values: tokens.slice(1, declaredLength + 1),
  };
}

function parseTwoSumInput(rawInput: string): ParsedTwoSumInput {
  const tokens = parseNumericTokens(rawInput);
  if (!tokens) {
    return {
      ok: false,
      message: "Input should contain only numbers for this trace.",
    };
  }

  if (tokens.length < 2) {
    return {
      ok: false,
      message: "Two Sum input must start with n and target.",
    };
  }

  const declaredLength = Math.trunc(tokens[0]);
  const target = tokens[1];

  if (declaredLength < 2) {
    return {
      ok: false,
      message: "n must be >= 2 for Two Sum.",
    };
  }

  if (tokens.length < declaredLength + 2) {
    return {
      ok: false,
      message: `Expected ${declaredLength} numbers after n and target, but received ${Math.max(tokens.length - 2, 0)}.`,
    };
  }

  return {
    ok: true,
    target,
    nums: tokens.slice(2, declaredLength + 2),
  };
}

function buildArraySumTrace(rawInput: string): TraceBuildResult {
  const parsed = parseArrayInput(rawInput);
  if (!parsed.ok) {
    return {
      ok: false,
      message: parsed.message,
    };
  }

  const values = parsed.values;
  const valuesForTrace = values.slice(0, MAX_TRACE_STEPS);
  const expected = values.reduce((accumulator, value) => accumulator + value, 0);

  const steps: TraceStep[] = [
    {
      key: "array-sum-init",
      title: "Initialize accumulator",
      detail: "Set sum = 0 and prepare to scan all values.",
      values: valuesForTrace,
      focusIndices: [],
      compareIndices: [],
      badges: [
        { label: "n", value: String(values.length) },
        { label: "sum", value: "0" },
      ],
    },
  ];

  let runningSum = 0;

  valuesForTrace.forEach((value, index) => {
    runningSum += value;

    steps.push({
      key: `array-sum-step-${index}`,
      title: `Iteration ${index + 1}`,
      detail: `Read value ${value}. sum becomes ${runningSum}.`,
      values: valuesForTrace,
      focusIndices: [index],
      compareIndices: [],
      badges: [
        { label: "i", value: String(index) },
        { label: "value", value: String(value) },
        { label: "sum", value: String(runningSum) },
      ],
    });
  });

  if (values.length > valuesForTrace.length) {
    const skipped = values.length - valuesForTrace.length;
    steps.push({
      key: "array-sum-fast-forward",
      title: "Fast-forward",
      detail: `Trace is capped to ${MAX_TRACE_STEPS} visual steps. ${skipped} remaining iterations are summarized.`,
      values: valuesForTrace,
      focusIndices: valuesForTrace.length > 0 ? [valuesForTrace.length - 1] : [],
      compareIndices: [],
      badges: [{ label: "skipped", value: String(skipped) }],
    });
  }

  steps.push({
    key: "array-sum-final",
    title: "Emit result",
    detail: "Program prints the final accumulator.",
    values: valuesForTrace,
    focusIndices: [],
    compareIndices: [],
    badges: [{ label: "expected stdout", value: String(expected) }],
  });

  return {
    ok: true,
    steps,
    expectedOutput: String(expected),
    inputSummary: `n=${values.length}`,
  };
}

function buildTwoSumTrace(rawInput: string): TraceBuildResult {
  const parsed = parseTwoSumInput(rawInput);
  if (!parsed.ok) {
    return {
      ok: false,
      message: parsed.message,
    };
  }

  const { target, nums } = parsed;
  const valuesForTrace = nums.slice(0, MAX_TRACE_STEPS);
  const steps: TraceStep[] = [
    {
      key: "two-sum-init",
      title: "Initialize hash map",
      detail: "seen is empty. Walk left-to-right and search each needed complement.",
      values: valuesForTrace,
      focusIndices: [],
      compareIndices: [],
      badges: [
        { label: "n", value: String(nums.length) },
        { label: "target", value: String(target) },
      ],
    },
  ];

  const seen = new Map<number, number>();
  let answer: [number, number] | null = null;

  for (let i = 0; i < nums.length; i += 1) {
    const value = nums[i];
    const need = target - value;
    const partnerIndex = seen.get(need);
    const mapPreview = [...seen.entries()]
      .slice(-3)
      .map(([number, index]) => `${number}:${index}`)
      .join(", ");

    if (i < valuesForTrace.length) {
      steps.push({
        key: `two-sum-check-${i}`,
        title: `Check index ${i}`,
        detail:
          partnerIndex !== undefined
            ? `Found complement ${need} at index ${partnerIndex}.`
            : `Need ${need}. It is not in seen yet.`,
        values: valuesForTrace,
        focusIndices: [i],
        compareIndices: partnerIndex !== undefined && partnerIndex < valuesForTrace.length ? [partnerIndex] : [],
        badges: [
          { label: "i", value: String(i) },
          { label: "value", value: String(value) },
          { label: "need", value: String(need) },
          { label: "seen", value: mapPreview || "(empty)" },
        ],
      });
    }

    if (partnerIndex !== undefined) {
      answer = [partnerIndex, i];
      break;
    }

    seen.set(value, i);

    if (i < valuesForTrace.length) {
      steps.push({
        key: `two-sum-store-${i}`,
        title: `Store index ${i}`,
        detail: `Remember value ${value} at index ${i}.`,
        values: valuesForTrace,
        focusIndices: [i],
        compareIndices: [],
        badges: [
          { label: "stored", value: `${value}:${i}` },
          { label: "map size", value: String(seen.size) },
        ],
      });
    }
  }

  if (nums.length > valuesForTrace.length) {
    steps.push({
      key: "two-sum-fast-forward",
      title: "Fast-forward",
      detail: `Trace is capped to ${MAX_TRACE_STEPS} visual positions to keep animation readable.`,
      values: valuesForTrace,
      focusIndices: [],
      compareIndices: [],
      badges: [{ label: "total n", value: String(nums.length) }],
    });
  }

  const expectedOutput = answer ? `${answer[0]} ${answer[1]}` : "-1 -1";
  steps.push({
    key: "two-sum-final",
    title: "Emit result",
    detail: answer ? `First valid pair found at indices ${answer[0]} and ${answer[1]}.` : "No valid pair exists.",
    values: valuesForTrace,
    focusIndices: answer ? answer.filter((index) => index < valuesForTrace.length) : [],
    compareIndices: [],
    badges: [{ label: "expected stdout", value: expectedOutput }],
  });

  return {
    ok: true,
    steps,
    expectedOutput,
    inputSummary: `n=${nums.length}, target=${target}`,
  };
}

function buildLongestIncreasingTrace(rawInput: string): TraceBuildResult {
  const parsed = parseArrayInput(rawInput);
  if (!parsed.ok) {
    return {
      ok: false,
      message: parsed.message,
    };
  }

  const values = parsed.values;
  const valuesForTrace = values.slice(0, MAX_TRACE_STEPS);
  const steps: TraceStep[] = [
    {
      key: "streak-init",
      title: "Initialize streak counters",
      detail: "best = 1, current = 1 at the first element.",
      values: valuesForTrace,
      focusIndices: valuesForTrace.length > 0 ? [0] : [],
      compareIndices: [],
      badges: [
        { label: "current", value: "1" },
        { label: "best", value: "1" },
      ],
    },
  ];

  let current = 1;
  let best = 1;

  for (let i = 1; i < values.length; i += 1) {
    if (values[i] > values[i - 1]) {
      current += 1;
    } else {
      current = 1;
    }
    best = Math.max(best, current);

    if (i < valuesForTrace.length) {
      steps.push({
        key: `streak-step-${i}`,
        title: `Compare a[${i - 1}] and a[${i}]`,
        detail:
          values[i] > values[i - 1]
            ? `${values[i]} > ${values[i - 1]} so current streak grows to ${current}.`
            : `${values[i]} <= ${values[i - 1]} so current streak resets to 1.`,
        values: valuesForTrace,
        focusIndices: [i],
        compareIndices: [i - 1],
        badges: [
          { label: "current", value: String(current) },
          { label: "best", value: String(best) },
        ],
      });
    }
  }

  if (values.length > valuesForTrace.length) {
    steps.push({
      key: "streak-fast-forward",
      title: "Fast-forward",
      detail: `Trace is capped to ${MAX_TRACE_STEPS} visual positions. Remaining transitions are summarized.`,
      values: valuesForTrace,
      focusIndices: [],
      compareIndices: [],
      badges: [{ label: "total n", value: String(values.length) }],
    });
  }

  steps.push({
    key: "streak-final",
    title: "Emit result",
    detail: "Program prints the longest increasing contiguous streak.",
    values: valuesForTrace,
    focusIndices: [],
    compareIndices: [],
    badges: [{ label: "expected stdout", value: String(best) }],
  });

  return {
    ok: true,
    steps,
    expectedOutput: String(best),
    inputSummary: `n=${values.length}`,
  };
}

function buildTraceForProblem(problemId: string, rawInput: string): TraceBuildResult {
  switch (problemId) {
    case "array-sum":
      return buildArraySumTrace(rawInput);
    case "two-sum-indices":
      return buildTwoSumTrace(rawInput);
    case "longest-increasing-streak":
      return buildLongestIncreasingTrace(rawInput);
    default:
      return {
        ok: false,
        message: "No trace generator is configured for this problem yet.",
      };
  }
}

function evaluateNumericOutput(expectedOutput: string, actualOutput: string): TraceEvaluation {
  const normalizedExpected = normalizeStdout(expectedOutput);
  const normalizedActual = normalizeStdout(actualOutput);

  if (normalizedExpected === normalizedActual) {
    return {
      isCorrect: true,
      message: "Output matches expected result for this input.",
    };
  }

  return {
    isCorrect: false,
    message: `Output mismatch. Expected "${normalizedExpected || "(empty)"}", got "${normalizedActual || "(empty)"}".`,
  };
}

function hasAnyTwoSumPair(nums: number[], target: number) {
  const seen = new Set<number>();

  for (const value of nums) {
    if (seen.has(target - value)) {
      return true;
    }
    seen.add(value);
  }

  return false;
}

function evaluateTwoSumOutput(rawInput: string, actualOutput: string): TraceEvaluation {
  const parsed = parseTwoSumInput(rawInput);
  if (!parsed.ok) {
    return {
      isCorrect: false,
      message: parsed.message,
    };
  }

  const normalizedOutput = normalizeStdout(actualOutput);
  if (!normalizedOutput) {
    return {
      isCorrect: false,
      message: "No output was printed. Two Sum should print two indices.",
    };
  }

  const tokens = normalizedOutput.split(" ");
  if (tokens.length !== 2) {
    return {
      isCorrect: false,
      message: 'Two Sum output should contain exactly two integers (for example: "0 1").',
    };
  }

  const first = Number(tokens[0]);
  const second = Number(tokens[1]);

  if (Number.isNaN(first) || Number.isNaN(second)) {
    return {
      isCorrect: false,
      message: "Output must contain numeric indices.",
    };
  }

  const i = Math.trunc(first);
  const j = Math.trunc(second);
  const pairExists = hasAnyTwoSumPair(parsed.nums, parsed.target);

  if (i === -1 && j === -1) {
    return pairExists
      ? {
          isCorrect: false,
          message: "A valid pair exists for this input, so -1 -1 is not correct.",
        }
      : {
          isCorrect: true,
          message: "Correct. No valid pair exists and -1 -1 was returned.",
        };
  }

  if (i < 0 || j < 0 || i >= parsed.nums.length || j >= parsed.nums.length) {
    return {
      isCorrect: false,
      message: `Indices are out of bounds. Valid index range is 0..${parsed.nums.length - 1}.`,
    };
  }

  if (i === j) {
    return {
      isCorrect: false,
      message: "Indices must be different.",
    };
  }

  const pairSum = parsed.nums[i] + parsed.nums[j];
  if (pairSum !== parsed.target) {
    return {
      isCorrect: false,
      message: `nums[${i}] + nums[${j}] = ${pairSum}, not ${parsed.target}.`,
    };
  }

  return {
    isCorrect: true,
    message: "Correct. Output indices produce a valid target sum.",
  };
}

function evaluateTrace(problemId: string, rawInput: string, actualOutput: string, expectedOutput: string): TraceEvaluation {
  if (problemId === "two-sum-indices") {
    return evaluateTwoSumOutput(rawInput, actualOutput);
  }

  return evaluateNumericOutput(expectedOutput, actualOutput);
}

export function ProblemsWorkspace() {
  const [selectedProblemId, setSelectedProblemId] = useState(problemSet[0].id);
  const [drafts, setDrafts] = useState<Record<string, string>>(() => buildInitialDrafts());
  const [inputs, setInputs] = useState<Record<string, string>>(() => buildInitialInputs());
  const [result, setResult] = useState<CompileResponse | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const [traceSession, setTraceSession] = useState<TraceSession | null>(null);
  const [traceStepIndex, setTraceStepIndex] = useState(0);
  const [isTracePlaying, setIsTracePlaying] = useState(false);
  const [traceSpeedMs, setTraceSpeedMs] = useState(850);

  const selectedProblem = useMemo(
    () => problemSet.find((problem) => problem.id === selectedProblemId) ?? problemSet[0],
    [selectedProblemId],
  );

  const currentCode = drafts[selectedProblem.id] ?? selectedProblem.starterCode;
  const currentInput = inputs[selectedProblem.id] ?? selectedProblem.sampleInput;

  const activeTraceStep = useMemo(() => {
    if (!traceSession || traceSession.steps.length === 0) {
      return null;
    }

    const safeIndex = clampToRange(traceStepIndex, 0, traceSession.steps.length - 1);
    return traceSession.steps[safeIndex];
  }, [traceSession, traceStepIndex]);

  useEffect(() => {
    if (!traceSession || traceSession.steps.length < 2 || !isTracePlaying) {
      return;
    }

    const timer = window.setInterval(() => {
      setTraceStepIndex((previous) => {
        const lastIndex = traceSession.steps.length - 1;
        if (previous >= lastIndex) {
          setIsTracePlaying(false);
          return previous;
        }

        return previous + 1;
      });
    }, traceSpeedMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [traceSession, isTracePlaying, traceSpeedMs]);

  const runStatusLabel = (() => {
    if (!result) {
      return "Ready";
    }

    if (result.ok && result.exitCode === 0) {
      return "Success";
    }

    if (result.stage === "compile") {
      return "Compile Error";
    }

    return "Runtime Error";
  })();

  const runStatusClass = (() => {
    if (!result) {
      return "text-[var(--ui-ink-muted)] bg-[var(--ui-surface-muted)] border-[var(--ui-line)]";
    }

    if (result.ok && result.exitCode === 0) {
      return "text-[var(--ui-success)] bg-[rgba(22,101,52,0.1)] border-[rgba(22,101,52,0.28)]";
    }

    return "text-[var(--ui-danger)] bg-[rgba(159,18,57,0.1)] border-[rgba(159,18,57,0.32)]";
  })();

  function jumpToTraceStep(nextStepIndex: number) {
    if (!traceSession || traceSession.steps.length === 0) {
      return;
    }

    setTraceStepIndex((previous) => {
      const bounded = clampToRange(nextStepIndex, 0, traceSession.steps.length - 1);
      if (bounded !== previous) {
        setIsTracePlaying(false);
      }
      return bounded;
    });
  }

  async function handleRunCode() {
    const runProblemId = selectedProblem.id;
    const runInput = currentInput;
    const runCode = currentCode;

    setIsRunning(true);
    setNetworkError(null);
    setResult(null);
    setTraceSession(null);
    setTraceStepIndex(0);
    setIsTracePlaying(false);

    try {
      const response = await fetch("/api/compile-cpp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code: runCode,
          input: runInput,
        }),
      });

      const payload = (await response.json()) as CompileResponse;
      setResult(payload);

      if (payload.stage === "run") {
        const trace = buildTraceForProblem(runProblemId, runInput);

        if (trace.ok) {
          const evaluation = evaluateTrace(runProblemId, runInput, payload.stdout, trace.expectedOutput);

          setTraceSession({
            problemId: runProblemId,
            inputSnapshot: runInput,
            actualOutput: payload.stdout,
            expectedOutput: trace.expectedOutput,
            inputSummary: trace.inputSummary,
            steps: trace.steps,
            evaluation,
          });
          setTraceStepIndex(0);
          setIsTracePlaying(trace.steps.length > 1);
        } else {
          setTraceSession({
            problemId: runProblemId,
            inputSnapshot: runInput,
            actualOutput: payload.stdout,
            expectedOutput: "",
            inputSummary: "",
            steps: [],
            evaluation: {
              isCorrect: false,
              message: `Trace unavailable: ${trace.message}`,
            },
          });
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not connect to compiler endpoint.";
      setNetworkError(message);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="ui-card ui-panel-frame p-5 sm:p-6">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)] lg:items-end">
          <div>
            <p className="role-pill role-pill-info inline-flex items-center gap-2">
              <BracketsCurly size={12} weight="fill" /> practice orchestration
            </p>
            <h2 className="font-heading mt-3 text-3xl font-semibold tracking-tight text-[var(--ui-ink)] sm:text-4xl">
              Problem workspace cu selectie, executie si feedback inline.
            </h2>
            <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-[var(--ui-ink-soft)] sm:text-base">
              Selectezi problema din fluxul stanga, scrii codul in zona centrala, apoi rulezi in acelasi context fara schimbari de
              ecran sau pierdere de informatie.
            </p>
          </div>

          <div className="rounded-[16px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-4">
            <p className="ui-meta-label">Session status</p>
            <p className="mt-1 font-heading text-2xl font-semibold text-[var(--ui-ink)]">{problemSet.length} probleme active</p>
            <p className="mt-1 text-xs text-[var(--ui-ink-muted)]">Set minim pentru array, hash-map si two pointers.</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <section className="ui-card ui-panel-frame p-4 sm:p-5">
            <p className="ui-meta-label">Problem stack</p>
            <div className="ui-stagger mt-3 grid gap-2.5">
              {problemSet.map((problem, index) => {
                const isActive = problem.id === selectedProblem.id;

                return (
                  <button
                    key={problem.id}
                    type="button"
                    onClick={() => {
                      setSelectedProblemId(problem.id);
                      setResult(null);
                      setNetworkError(null);
                      setTraceSession(null);
                      setTraceStepIndex(0);
                      setIsTracePlaying(false);
                    }}
                    className={`rounded-[14px] border px-3 py-3 text-left transition ${
                      isActive
                        ? "border-[var(--ui-line-strong)] bg-[var(--ui-accent-soft)] shadow-[0_14px_24px_-22px_rgba(30,64,175,0.55)]"
                        : "border-[var(--ui-line)] bg-[var(--ui-surface-muted)] hover:border-[rgba(30,64,175,0.28)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[0.56rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]">
                          Problem {index + 1}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[var(--ui-ink)]">{problem.title}</p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[0.56rem] font-semibold uppercase tracking-[0.1em] ${difficultyTone[problem.difficulty]}`}
                      >
                        {problem.difficulty}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="ui-card ui-panel-frame p-4 sm:p-5">
            <p className="ui-meta-label">Current run</p>
            <p className="mt-2 text-sm font-semibold text-[var(--ui-ink)]">{runStatusLabel}</p>
            <span
              className={`mt-3 inline-flex rounded-full border px-3 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.12em] ${runStatusClass}`}
            >
              stage tracker
            </span>
            <p className="mt-3 text-xs text-[var(--ui-ink-muted)]">Verdictul se actualizeaza dupa fiecare compilare.</p>
          </section>
        </aside>

        <section className="space-y-4">
          <article className="ui-card ui-panel-frame p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-heading text-2xl font-semibold tracking-tight text-[var(--ui-ink)]">{selectedProblem.title}</h3>
              <span
                className={`rounded-full border px-3 py-1 text-[0.56rem] font-semibold uppercase tracking-[0.12em] ${difficultyTone[selectedProblem.difficulty]}`}
              >
                {selectedProblem.difficulty}
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[var(--ui-ink-soft)] sm:text-base">{selectedProblem.statement}</p>

            <div className="mt-5 grid gap-4 md:grid-cols-[1.1fr_0.9fr]">
              <div>
                <p className="ui-meta-label text-[var(--ui-accent)]">Example</p>
                <div className="mt-2 space-y-3">
                  {selectedProblem.examples.map((example, index) => (
                    <div
                      key={`${selectedProblem.id}-example-${index + 1}`}
                      className="rounded-[14px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-3"
                    >
                      <p className="text-[0.54rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">Input</p>
                      <pre className="mt-1 overflow-x-auto rounded-[10px] border border-[var(--ui-line)] bg-white px-2.5 py-2 text-xs text-[var(--ui-ink)]">
                        {example.input}
                      </pre>
                      <p className="mt-2 text-[0.54rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">Output</p>
                      <pre className="mt-1 overflow-x-auto rounded-[10px] border border-[var(--ui-line)] bg-white px-2.5 py-2 text-xs text-[var(--ui-ink)]">
                        {example.output}
                      </pre>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--ui-ink-muted)]">{example.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="ui-meta-label text-[var(--ui-accent)]">Constraints</p>
                <div className="mt-2 grid gap-2">
                  {selectedProblem.constraints.map((constraint) => (
                    <p
                      key={constraint}
                      className="rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-3 py-2 text-xs text-[var(--ui-ink-soft)]"
                    >
                      {constraint}
                    </p>
                  ))}
                </div>

                <p className="mt-4 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]">Tags</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedProblem.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[var(--ui-line)] bg-white px-2.5 py-1 text-[0.54rem] font-semibold uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </article>

          <article className="ui-card ui-panel-frame p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className="ui-meta-label">Code editor</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="ui-button-secondary tactile h-10 px-4 text-[0.58rem] font-semibold uppercase tracking-[0.12em]"
                  onClick={() => {
                    setDrafts((previous) => ({
                      ...previous,
                      [selectedProblem.id]: selectedProblem.starterCode,
                    }));
                  }}
                >
                  Reset code
                </button>
                <button
                  type="button"
                  className="ui-button-primary tactile h-10 px-4 text-[0.58rem] font-semibold uppercase tracking-[0.12em] disabled:cursor-not-allowed disabled:opacity-70"
                  onClick={handleRunCode}
                  disabled={isRunning}
                >
                  {isRunning ? "Running..." : "Compile & Run"}
                </button>
              </div>
            </div>

            <label htmlFor="problem-editor" className="ui-meta-label">
              C++ source
            </label>
            <textarea
              id="problem-editor"
              value={currentCode}
              onChange={(event) => {
                const nextCode = event.target.value;
                setDrafts((previous) => ({
                  ...previous,
                  [selectedProblem.id]: nextCode,
                }));
              }}
              spellCheck={false}
              className="mt-2 h-[360px] w-full resize-y rounded-[14px] border border-[rgba(148,163,184,0.42)] bg-[#0b1220] px-4 py-3 font-mono text-sm leading-relaxed text-[#e2e8f0] shadow-[inset_0_0_0_1px_rgba(148,163,184,0.18)] focus:border-[rgba(30,64,175,0.52)] focus:outline-none"
            />
          </article>

          <div className="grid gap-4 lg:grid-cols-[0.45fr_0.55fr]">
            <article className="ui-card ui-panel-frame p-4 sm:p-5">
              <label htmlFor="problem-input" className="ui-meta-label">
                Compiler input
              </label>
              <p className="mt-1 text-xs text-[var(--ui-ink-muted)]">stdin pentru sesiunea curenta</p>
              <textarea
                id="problem-input"
                value={currentInput}
                onChange={(event) => {
                  const nextInput = event.target.value;
                  setInputs((previous) => ({
                    ...previous,
                    [selectedProblem.id]: nextInput,
                  }));
                }}
                spellCheck={false}
                className="ui-input mt-3 h-[210px] w-full resize-y px-3 py-2 font-mono text-sm"
              />
            </article>

            <article className="ui-card ui-panel-frame p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="ui-meta-label">Compiler output</p>
                <span
                  className={`inline-flex rounded-full border px-3 py-1 text-[0.56rem] font-semibold uppercase tracking-[0.12em] ${runStatusClass}`}
                >
                  {runStatusLabel}
                </span>
              </div>

              {networkError ? (
                <p className="flex items-center gap-2 rounded-[12px] border border-[rgba(159,18,57,0.32)] bg-[rgba(159,18,57,0.1)] px-3 py-2 text-xs text-[var(--ui-danger)]">
                  <WarningCircle size={14} /> {networkError}
                </p>
              ) : null}

              {!networkError && !result && !isRunning ? (
                <p className="flex items-center gap-2 rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-3 py-3 text-xs text-[var(--ui-ink-muted)]">
                  <ClockCountdown size={14} /> Press <strong>Compile & Run</strong> to execute your code.
                </p>
              ) : null}

              {isRunning ? (
                <div className="space-y-2">
                  <div className="ui-shimmer h-4 rounded" />
                  <div className="ui-shimmer h-4 w-[82%] rounded" />
                  <div className="ui-shimmer h-4 w-[70%] rounded" />
                </div>
              ) : null}

              {result ? (
                <div className="space-y-3">
                  {result.message ? (
                    <p className="rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-3 py-2 text-xs text-[var(--ui-ink-muted)]">
                      {result.message}
                    </p>
                  ) : null}

                  <div>
                    <p className="mb-1 text-[0.54rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">Stdout</p>
                    <pre className="min-h-16 overflow-x-auto rounded-[10px] border border-[var(--ui-line)] bg-white px-3 py-2 text-xs text-[var(--ui-ink)]">
                      {result.stdout.trim().length > 0 ? result.stdout : "(empty)"}
                    </pre>
                  </div>

                  <div>
                    <p className="mb-1 text-[0.54rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">Stderr</p>
                    <pre className="min-h-16 overflow-x-auto rounded-[10px] border border-[var(--ui-line)] bg-white px-3 py-2 text-xs text-[var(--ui-danger)]">
                      {result.stderr.trim().length > 0 ? result.stderr : "(empty)"}
                    </pre>
                  </div>

                  <p className="inline-flex items-center gap-2 text-[0.56rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
                    {result.ok && result.exitCode === 0 ? (
                      <CheckCircle size={12} className="text-[var(--ui-success)]" />
                    ) : (
                      <WarningCircle size={12} className="text-[var(--ui-danger)]" />
                    )}
                    Stage: {result.stage} · Exit code: {result.exitCode}
                    {result.timedOut ? " · Timed out" : ""}
                  </p>
                </div>
              ) : null}
            </article>
          </div>

          <article className="ui-card ui-panel-frame p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="ui-meta-label">Visual debugger</p>
                <p className="mt-1 text-xs text-[var(--ui-ink-muted)]">
                  Replay the verifier trace for the exact input from your latest run.
                </p>
              </div>

              {traceSession ? (
                <span
                  className={`inline-flex rounded-full border px-3 py-1 text-[0.56rem] font-semibold uppercase tracking-[0.12em] ${
                    traceSession.evaluation.isCorrect
                      ? "text-[var(--ui-success)] bg-[rgba(22,101,52,0.1)] border-[rgba(22,101,52,0.3)]"
                      : "text-[var(--ui-danger)] bg-[rgba(159,18,57,0.1)] border-[rgba(159,18,57,0.3)]"
                  }`}
                >
                  {traceSession.evaluation.isCorrect ? "output verified" : "mismatch detected"}
                </span>
              ) : null}
            </div>

            {!traceSession ? (
              <p className="mt-3 flex items-center gap-2 rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-3 py-3 text-xs text-[var(--ui-ink-muted)]">
                <Bug size={14} /> Compile and run once to generate the step-by-step animation.
              </p>
            ) : null}

            {traceSession && traceSession.steps.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 rounded-[12px] border border-[rgba(159,18,57,0.32)] bg-[rgba(159,18,57,0.1)] px-3 py-3 text-xs text-[var(--ui-danger)]">
                <WarningCircle size={14} /> {traceSession.evaluation.message}
              </p>
            ) : null}

            {traceSession && traceSession.steps.length > 0 && activeTraceStep ? (
              <div className="mt-4 space-y-4">
                <div className="grid gap-3 lg:grid-cols-2">
                  <div className="rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-3">
                    <p className="text-[0.54rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">Verifier summary</p>
                    <p className="mt-1 text-xs text-[var(--ui-ink-soft)]">{traceSession.inputSummary}</p>
                    <p className="mt-2 text-[0.54rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">Expected output</p>
                    <pre className="mt-1 overflow-x-auto rounded-[10px] border border-[var(--ui-line)] bg-white px-2.5 py-2 text-xs text-[var(--ui-ink)]">
                      {traceSession.expectedOutput || "(empty)"}
                    </pre>
                  </div>

                  <div className="rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-3">
                    <p className="text-[0.54rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">Your output</p>
                    <pre className="mt-1 overflow-x-auto rounded-[10px] border border-[var(--ui-line)] bg-white px-2.5 py-2 text-xs text-[var(--ui-ink)]">
                      {traceSession.actualOutput.trim().length > 0 ? traceSession.actualOutput : "(empty)"}
                    </pre>
                    <p
                      className={`mt-3 flex items-center gap-1.5 text-xs ${
                        traceSession.evaluation.isCorrect ? "text-[var(--ui-success)]" : "text-[var(--ui-danger)]"
                      }`}
                    >
                      {traceSession.evaluation.isCorrect ? <CheckCircle size={12} /> : <WarningCircle size={12} />}
                      {traceSession.evaluation.message}
                    </p>
                  </div>
                </div>

                <div className="rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
                      Step {traceStepIndex + 1} / {traceSession.steps.length}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor="trace-speed" className="text-[0.54rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
                        Speed
                      </label>
                      <select
                        id="trace-speed"
                        value={traceSpeedMs}
                        onChange={(event) => {
                          setTraceSpeedMs(Number(event.target.value));
                        }}
                        className="rounded-[10px] border border-[var(--ui-line)] bg-white px-2 py-1 text-xs text-[var(--ui-ink)]"
                      >
                        <option value={1200}>Slow</option>
                        <option value={850}>Normal</option>
                        <option value={450}>Fast</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="ui-button-secondary tactile h-9 px-3 text-[0.54rem] font-semibold uppercase tracking-[0.12em] disabled:cursor-not-allowed disabled:opacity-60"
                      onClick={() => jumpToTraceStep(traceStepIndex - 1)}
                      disabled={traceStepIndex === 0}
                    >
                      <CaretLeft size={12} />
                    </button>
                    <button
                      type="button"
                      className="ui-button-primary tactile inline-flex h-9 items-center gap-1.5 px-3 text-[0.54rem] font-semibold uppercase tracking-[0.12em]"
                      onClick={() => {
                        if (traceStepIndex >= traceSession.steps.length - 1 && !isTracePlaying) {
                          setTraceStepIndex(0);
                        }
                        setIsTracePlaying((previous) => !previous);
                      }}
                    >
                      {isTracePlaying ? <Pause size={12} /> : <Play size={12} />}
                      {isTracePlaying ? "Pause" : "Play"}
                    </button>
                    <button
                      type="button"
                      className="ui-button-secondary tactile h-9 px-3 text-[0.54rem] font-semibold uppercase tracking-[0.12em] disabled:cursor-not-allowed disabled:opacity-60"
                      onClick={() => jumpToTraceStep(traceStepIndex + 1)}
                      disabled={traceStepIndex >= traceSession.steps.length - 1}
                    >
                      <CaretRight size={12} />
                    </button>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={traceSession.steps.length - 1}
                    value={traceStepIndex}
                    onChange={(event) => {
                      jumpToTraceStep(Number(event.target.value));
                    }}
                    className="mt-3 w-full accent-[var(--ui-accent)]"
                  />
                </div>

                <div className="rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-3">
                  <p className="text-xs font-semibold text-[var(--ui-ink)]">{activeTraceStep.title}</p>
                  <p className="mt-1 text-xs text-[var(--ui-ink-muted)]">{activeTraceStep.detail}</p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {activeTraceStep.values.map((value, index) => {
                      const isFocused = activeTraceStep.focusIndices.includes(index);
                      const isCompared = activeTraceStep.compareIndices.includes(index);

                      return (
                        <div
                          key={`trace-cell-${index}`}
                          className={`min-w-[56px] rounded-[10px] border px-2.5 py-2 text-center font-mono text-xs transition-all duration-300 ${
                            isFocused
                              ? "scale-[1.03] border-[rgba(30,64,175,0.48)] bg-[rgba(30,64,175,0.12)] text-[var(--ui-accent)]"
                              : isCompared
                                ? "border-[rgba(22,101,52,0.42)] bg-[rgba(22,101,52,0.12)] text-[var(--ui-success)]"
                                : "border-[var(--ui-line)] bg-white text-[var(--ui-ink-muted)]"
                          }`}
                        >
                          <p className="text-[0.5rem] uppercase tracking-[0.12em]">#{index}</p>
                          <p className="mt-0.5 text-sm font-semibold">{value}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {activeTraceStep.badges.map((badge, index) => (
                      <div key={`${activeTraceStep.key}-badge-${index}`} className="rounded-[10px] border border-[var(--ui-line)] bg-white px-2.5 py-2">
                        <p className="text-[0.5rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">{badge.label}</p>
                        <p className="mt-0.5 font-mono text-xs text-[var(--ui-ink)]">{badge.value}</p>
                      </div>
                    ))}
                  </div>

                  <p className="mt-3 text-[0.68rem] text-[var(--ui-ink-muted)]">
                    Blue highlight = active position. Green highlight = compared or matched reference position.
                  </p>
                </div>
              </div>
            ) : null}
          </article>
        </section>
      </div>
    </div>
  );
}
