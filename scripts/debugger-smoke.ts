import assert from "node:assert/strict";
import { Interpreter, ParserError, RuntimeExecutionError, parseCProgram, type RuntimeInputValue } from "../src/lib/interpreter";

type SmokeCase = {
  name: string;
  code: string;
  expectedOutput: string;
  maxSteps?: number;
  testInput?: Record<string, RuntimeInputValue>;
};

function runProgram(code: string, maxSteps = 10_000, testInput: Record<string, RuntimeInputValue> = {}) {
  const program = parseCProgram(code);
  const interpreter = new Interpreter(program, { testInput });
  interpreter.continue(maxSteps);
  return interpreter.getState();
}

const successCases: SmokeCase[] = [
  {
    name: "basic declarations and printf",
    code: `
      int main() {
        int x = 5;
        int y = x + 3;
        printf("%d\\n", y);
      }
    `,
    expectedOutput: "8",
  },
  {
    name: "for + if flow",
    code: `
      int main() {
        int i = 0;
        int sum = 0;
        for (i = 0; i < 6; i++) {
          if (i % 2 == 0) {
            sum = sum + i;
          }
        }
        printf("%d\\n", sum);
      }
    `,
    expectedOutput: "6",
  },
  {
    name: "function calls and returns",
    code: `
      int square(int value) {
        return value * value;
      }

      int main() {
        int result = square(4);
        printf("%d\\n", result);
      }
    `,
    expectedOutput: "16",
  },
  {
    name: "1D arrays with writes and reads",
    code: `
      int main() {
        int arr[4] = {1, 2, 3, 4};
        arr[1] = 7;
        int i = 0;
        int total = 0;
        while (i < 4) {
          total = total + arr[i];
          i++;
        }
        printf("%d\\n", total);
      }
    `,
    expectedOutput: "15",
  },
  {
    name: "char and float handling",
    code: `
      int main() {
        char c = 'A';
        float v = 2.5;
        if (c == 'A' && v > 2.0) {
          printf("%c %f\\n", c, v);
        }
      }
    `,
    expectedOutput: "A 2.5",
  },
  {
    name: "array hydrated from JSON test input",
    code: `
      int main() {
        int arr[5];
        int i = 0;
        int total = 0;
        while (i < 5) {
          total = total + arr[i];
          i++;
        }
        printf("%d\\n", total);
      }
    `,
    expectedOutput: "15",
    testInput: {
      arr: [1, 2, 3, 4, 5],
    },
  },
  {
    name: "matrix hydrated from JSON test input",
    code: `
      int main() {
        int mat[6];
        int i = 0;
        int total = 0;
        while (i < 6) {
          total = total + mat[i];
          i++;
        }
        printf("%d\\n", total);
      }
    `,
    expectedOutput: "21",
    testInput: {
      mat: [
        [1, 2, 3],
        [4, 5, 6],
      ],
    },
  },
];

for (const testCase of successCases) {
  const state = runProgram(testCase.code, testCase.maxSteps ?? 10_000, testCase.testInput);
  assert.equal(
    state.output.trim(),
    testCase.expectedOutput,
    `[${testCase.name}] expected "${testCase.expectedOutput}" but got "${state.output.trim()}"`,
  );
}

assert.throws(
  () => {
    runProgram(`
      int main() {
        int arr[2] = {10, 20};
        int value = arr[3];
        printf("%d\\n", value);
      }
    `);
  },
  (error: unknown) =>
    error instanceof RuntimeExecutionError && /Array index out of bounds/.test(error.message),
  "Expected out-of-bounds array access to raise RuntimeExecutionError.",
);

assert.throws(
  () => {
    runProgram(`
      int main() {
        int arr[-1];
      }
    `);
  },
  (error: unknown) =>
    error instanceof RuntimeExecutionError && /must be non-negative/.test(error.message),
  "Expected negative array sizes to raise RuntimeExecutionError.",
);

assert.throws(
  () => {
    runProgram(`
      int main() {
        int arr[2] = {1, 2, 3};
      }
    `);
  },
  (error: unknown) =>
    error instanceof RuntimeExecutionError && /Too many initializer values/.test(error.message),
  "Expected oversized array initializers to raise RuntimeExecutionError.",
);

assert.throws(
  () => {
    runProgram(`
      int main() {
        int x = y + 1;
      }
    `);
  },
  (error: unknown) =>
    error instanceof RuntimeExecutionError && /Undefined variable: y/.test(error.message),
  "Expected undefined variable access to raise RuntimeExecutionError.",
);

assert.throws(
  () => {
    runProgram(`
      int add(int a, int b) {
        return a + b;
      }

      int main() {
        int v = add(1);
        printf("%d\\n", v);
      }
    `);
  },
  (error: unknown) =>
    error instanceof RuntimeExecutionError && /expects 2 arguments but received 1/.test(error.message),
  "Expected function argument mismatch to raise RuntimeExecutionError.",
);

assert.throws(
  () => {
    runProgram(`
      int bad() {
        int x = 1;
      }

      int main() {
        int v = bad();
        printf("%d\\n", v);
      }
    `);
  },
  (error: unknown) =>
    error instanceof RuntimeExecutionError && /must return a value/.test(error.message),
  "Expected missing non-void return to raise RuntimeExecutionError.",
);

assert.throws(
  () => {
    runProgram(
      `
      int f(int x) {
        return f(x + 1);
      }

      int main() {
        int v = f(0);
        printf("%d\\n", v);
      }
    `,
      10_000,
    );
  },
  (error: unknown) =>
    error instanceof RuntimeExecutionError && /Function call depth exceeded/.test(error.message),
  "Expected deep recursion to stop at function call depth limit.",
);

assert.throws(
  () => {
    runProgram(
      `
      int main() {
        while (1) {
        }
      }
    `,
      120,
    );
  },
  (error: unknown) =>
    error instanceof RuntimeExecutionError && /Execution step limit exceeded/.test(error.message),
  "Expected infinite loop to stop at execution step limit.",
);

assert.throws(
  () => {
    parseCProgram(`
      int main() {
        int x = 1
      }
    `);
  },
  (error: unknown) =>
    error instanceof ParserError && /Expected ";"|Unexpected token/.test(error.message),
  "Expected syntax errors to raise ParserError.",
);

console.log(`Debugger smoke tests passed (${successCases.length + 9} checks).`);
