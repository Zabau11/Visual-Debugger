import { StateSnapshot } from "@/lib/interpreter/state-snapshot";
import { SymbolTable } from "@/lib/interpreter/symbol-table";
import type {
  ArrayAssignmentStatement,
  ArrayDeclarationStatement,
  CType,
  ExecutionState,
  ForInitializer,
  ForStatement,
  ForUpdate,
  FunctionDefinition,
  IncrementStatement,
  Program,
  RuntimeInputValue,
  RuntimeValue,
  Statement,
  WhileStatement,
} from "@/lib/interpreter/types";

const MAX_HISTORY_SIZE = 10_000;
const MAX_FUNCTION_OPERATIONS = 100_000;
const MAX_FUNCTION_CALL_DEPTH = 64;
const MAX_CONTINUE_STEPS = 20_000;
const MAX_ARRAY_SIZE = 10_000;

type InterpreterOptions = {
  breakpoints?: number[];
  testInput?: Record<string, RuntimeInputValue>;
};

type ContinueResult = {
  pausedAtBreakpoint: boolean;
};

type RuntimeStatementNode = {
  kind: "statement";
  statement: Statement;
  scope: SymbolTable;
  functionName: string;
};

type RuntimeWhileRepeatNode = {
  kind: "whileRepeat";
  statement: WhileStatement;
  scope: SymbolTable;
  functionName: string;
};

type RuntimeForRepeatNode = {
  kind: "forRepeat";
  statement: ForStatement;
  loopScope: SymbolTable;
  functionName: string;
};

type FunctionReturnTarget =
  | { kind: "discard" }
  | { kind: "declaration"; scope: SymbolTable; varType: CType; name: string; line: number }
  | { kind: "assignment"; scope: SymbolTable; varType: CType; name: string; line: number };

type RuntimeFunctionExitNode = {
  kind: "functionExit";
  definition: FunctionDefinition;
  scope: SymbolTable;
  functionName: string;
  callLine: number;
  returnTarget: FunctionReturnTarget;
};

type RuntimeNode = RuntimeStatementNode | RuntimeWhileRepeatNode | RuntimeForRepeatNode | RuntimeFunctionExitNode;

type ExpressionToken =
  | { type: "number"; value: number }
  | { type: "identifier"; value: string }
  | { type: "char"; value: string }
  | { type: "operator"; value: string };

type FunctionExecutionResult =
  | { returned: false }
  | { returned: true; value: RuntimeValue | undefined };

export class RuntimeExecutionError extends Error {
  readonly line: number;

  constructor(line: number, message: string) {
    super(`Runtime error on line ${line}: ${message}`);
    this.name = "RuntimeExecutionError";
    this.line = line;
  }
}

export class Interpreter {
  private readonly program: Program;
  private readonly breakpoints = new Set<number>();
  private readonly testInput: Record<string, RuntimeInputValue>;
  private readonly globalScope = new SymbolTable();
  private readonly executionStack: RuntimeNode[] = [];
  private readonly history: StateSnapshot[] = [];
  private output = "";
  private currentLine = -1;
  private currentFunction = "global";
  private lastVisibleScope: SymbolTable | null = null;
  private functionOperationCount = 0;
  private functionCallDepth = 0;

  constructor(program: Program, options: InterpreterOptions = {}) {
    this.program = program;
    this.testInput = options.testInput ?? {};
    options.breakpoints?.forEach((line) => this.breakpoints.add(line));
    this.initializeEntryPoint();
    this.captureSnapshot();
  }

  setBreakpoints(lines: number[]): void {
    this.breakpoints.clear();
    lines.forEach((line) => this.breakpoints.add(line));
  }

  getBreakpoints(): number[] {
    return Array.from(this.breakpoints.values()).sort((left, right) => left - right);
  }

  toggleBreakpoint(line: number): void {
    if (this.breakpoints.has(line)) {
      this.breakpoints.delete(line);
      return;
    }

    this.breakpoints.add(line);
  }

  replaySteps(stepCount: number): void {
    for (let index = 0; index < stepCount; index += 1) {
      if (this.isFinished()) {
        return;
      }

      this.step();
    }
  }

  step(): boolean {
    if (this.isFinished()) {
      return false;
    }

    const node = this.executionStack.pop();
    if (!node) {
      return false;
    }

    try {
      this.currentLine = getNodeLine(node);
      this.currentFunction = getNodeFunction(node);
      this.lastVisibleScope = getNodeScope(node);

      switch (node.kind) {
        case "statement":
          this.executeStatement(node.statement, node.scope, node.functionName);
          break;
        case "whileRepeat":
          this.executeWhileRepeat(node);
          break;
        case "forRepeat":
          this.executeForRepeat(node);
          break;
        case "functionExit":
          this.executeFunctionExit(node);
          break;
        default: {
          const exhaustive: never = node;
          throw new RuntimeExecutionError(this.currentLine, `Unsupported runtime node: ${String(exhaustive)}`);
        }
      }
    } catch (error) {
      if (error instanceof RuntimeExecutionError) {
        throw error;
      }

      const message = error instanceof Error ? error.message : "Unknown runtime error";
      throw new RuntimeExecutionError(this.currentLine, message);
    }

    this.updateCurrentPositionFromStack();
    this.captureSnapshot();
    return true;
  }

  continue(maxSteps = MAX_CONTINUE_STEPS): ContinueResult {
    let pausedAtBreakpoint = false;
    let stepsExecuted = 0;

    while (!this.isFinished()) {
      if (stepsExecuted >= maxSteps) {
        const line = this.getCurrentLine();
        throw new RuntimeExecutionError(
          line > 0 ? line : this.currentLine,
          `Execution step limit exceeded (${maxSteps}).`,
        );
      }

      const nextLine = this.getCurrentLine();
      if (nextLine > 0 && this.breakpoints.has(nextLine)) {
        pausedAtBreakpoint = true;
        break;
      }

      this.step();
      stepsExecuted += 1;
    }

    return { pausedAtBreakpoint };
  }

  isFinished(): boolean {
    return this.executionStack.length === 0;
  }

  getState(): ExecutionState {
    const activeScope = this.getActiveScope() ?? this.lastVisibleScope ?? this.globalScope;
    const currentLine = this.getCurrentLine();
    const currentFunction = this.getCurrentFunction();

    return {
      currentLine,
      currentStep: this.history.length > 0 ? this.history.length - 1 : 0,
      isFinished: this.isFinished(),
      currentFunction,
      variables: activeScope.toObject(),
      arrays: activeScope.toArraysObject(),
      callStack:
        currentLine > 0
          ? [
              {
                function: currentFunction,
                lineNumber: currentLine,
                locals: activeScope.toObject(),
              },
            ]
          : [],
      output: this.output,
    };
  }

  private initializeEntryPoint(): void {
    const mainFunction = this.program.functions.main;
    if (mainFunction) {
      const mainScope = this.globalScope.createChildScope();
      this.pushStatements(mainFunction.body, mainScope, "main");
      this.updateCurrentPositionFromStack();
      return;
    }

    this.pushStatements(this.program.statements, this.globalScope, "global");
    this.updateCurrentPositionFromStack();
  }

  private executeStatement(statement: Statement, scope: SymbolTable, functionName: string): void {
    switch (statement.kind) {
      case "declaration": {
        const callInitializer = statement.initializer
          ? this.tryParseDirectFunctionCallExpression(statement.initializer.raw)
          : null;
        if (callInitializer) {
          const argumentValues = callInitializer.args.map((expression) =>
            this.evaluateExpression(expression, statement.line, scope),
          );
          this.scheduleFunctionCall(callInitializer.name, argumentValues, statement.line, {
            kind: "declaration",
            scope,
            varType: statement.varType,
            name: statement.name,
            line: statement.line,
          });
          return;
        }

        const initialValue = statement.initializer
          ? this.evaluateAndCoerce(statement.initializer.raw, statement.varType, statement.line, scope)
          : this.getDefaultOrInputValue(statement.varType, statement.name, statement.line);
        this.safeDeclare(scope, statement.name, {
          type: statement.varType,
          value: initialValue,
        });
        return;
      }
      case "arrayDeclaration": {
        this.executeArrayDeclaration(statement, scope);
        return;
      }
      case "assignment": {
        const callAssignment = this.tryParseDirectFunctionCallExpression(statement.expression.raw);
        if (callAssignment) {
          const existing = this.safeGet(scope, statement.name, statement.line);
          const argumentValues = callAssignment.args.map((expression) =>
            this.evaluateExpression(expression, statement.line, scope),
          );
          this.scheduleFunctionCall(callAssignment.name, argumentValues, statement.line, {
            kind: "assignment",
            scope,
            varType: existing.type,
            name: statement.name,
            line: statement.line,
          });
          return;
        }

        const existing = this.safeGet(scope, statement.name, statement.line);
        const updatedValue = this.evaluateAndCoerce(statement.expression.raw, existing.type, statement.line, scope);
        this.safeAssign(scope, statement.name, updatedValue, statement.line);
        return;
      }
      case "arrayAssignment": {
        this.executeArrayAssignment(statement, scope);
        return;
      }
      case "increment": {
        this.executeIncrement(statement, scope);
        return;
      }
      case "printf": {
        const values = statement.args.map((expression) => this.evaluateExpression(expression.raw, statement.line, scope));
        this.output += formatPrintf(statement.format, values, statement.line);
        return;
      }
      case "functionCall": {
        const values = statement.args.map((expression) => this.evaluateExpression(expression.raw, statement.line, scope));
        this.scheduleFunctionCall(statement.name, values, statement.line, { kind: "discard" });
        return;
      }
      case "if": {
        const conditionValue = this.evaluateExpression(statement.condition.raw, statement.line, scope);
        const branch = toBoolean(conditionValue) ? statement.thenBranch : statement.elseBranch;
        if (branch.length > 0) {
          this.pushStatements(branch, scope.createChildScope(), functionName);
        }
        return;
      }
      case "while": {
        if (this.evaluateWhileCondition(statement, scope)) {
          this.scheduleWhileIteration(statement, scope, functionName);
        }
        return;
      }
      case "for": {
        const loopScope = scope.createChildScope();
        if (statement.initializer) {
          this.executeForStatementPart(statement.initializer, loopScope, functionName, statement.line);
        }

        if (this.evaluateForCondition(statement, loopScope)) {
          this.scheduleForIteration(statement, loopScope, functionName);
        }
        return;
      }
      case "return": {
        const returnValue = statement.expression
          ? this.evaluateExpression(statement.expression.raw, statement.line, scope)
          : undefined;

        if (this.completeScheduledFunctionFromReturn(returnValue)) {
          return;
        }

        this.executionStack.length = 0;
        return;
      }
      default: {
        const exhaustive: never = statement;
        throw new RuntimeExecutionError(this.currentLine, `Unsupported statement kind: ${String(exhaustive)}`);
      }
    }
  }

  private executeWhileRepeat(node: RuntimeWhileRepeatNode): void {
    if (this.evaluateWhileCondition(node.statement, node.scope)) {
      this.scheduleWhileIteration(node.statement, node.scope, node.functionName);
    }
  }

  private executeForRepeat(node: RuntimeForRepeatNode): void {
    if (this.evaluateForCondition(node.statement, node.loopScope)) {
      this.scheduleForIteration(node.statement, node.loopScope, node.functionName);
    }
  }

  private executeFunctionExit(node: RuntimeFunctionExitNode): void {
    this.finalizeFunctionCall(node, false);
  }

  private completeScheduledFunctionFromReturn(returnValue: RuntimeValue | undefined): boolean {
    for (let index = this.executionStack.length - 1; index >= 0; index -= 1) {
      const node = this.executionStack[index];
      if (node.kind !== "functionExit") {
        continue;
      }

      this.executionStack.length = index;
      this.finalizeFunctionCall(node, true, returnValue);
      return true;
    }

    return false;
  }

  private finalizeFunctionCall(
    node: RuntimeFunctionExitNode,
    didReturn: boolean,
    rawReturnValue?: RuntimeValue,
  ): void {
    const returnType = node.definition.returnType;

    if (returnType === "void") {
      if (node.returnTarget.kind !== "discard") {
        throw new RuntimeExecutionError(
          node.callLine,
          `Function "${node.definition.name}" returns void and cannot be used in an expression.`,
        );
      }
    } else {
      if (!didReturn) {
        throw new RuntimeExecutionError(
          node.callLine,
          `Function "${node.definition.name}" must return a value of type ${returnType}.`,
        );
      }

      const typedReturnType = returnType as CType;
      const value = coerceToType(
        typedReturnType,
        rawReturnValue ?? defaultValueForType(typedReturnType),
        node.callLine,
      );

      switch (node.returnTarget.kind) {
        case "discard":
          break;
        case "declaration": {
          const assigned = coerceToType(node.returnTarget.varType, value, node.returnTarget.line);
          this.safeDeclare(node.returnTarget.scope, node.returnTarget.name, {
            type: node.returnTarget.varType,
            value: assigned,
          });
          break;
        }
        case "assignment": {
          const assigned = coerceToType(node.returnTarget.varType, value, node.returnTarget.line);
          this.safeAssign(node.returnTarget.scope, node.returnTarget.name, assigned, node.returnTarget.line);
          break;
        }
        default: {
          const exhaustive: never = node.returnTarget;
          throw new RuntimeExecutionError(node.callLine, `Unsupported function return target: ${String(exhaustive)}`);
        }
      }
    }

    if (this.functionCallDepth > 0) {
      this.functionCallDepth -= 1;
    }
  }

  private scheduleFunctionCall(
    functionName: string,
    argumentValues: RuntimeValue[],
    line: number,
    returnTarget: FunctionReturnTarget,
  ): void {
    const definition = this.program.functions[functionName];
    if (!definition) {
      throw new RuntimeExecutionError(line, `Undefined function: ${functionName}`);
    }

    if (argumentValues.length !== definition.parameters.length) {
      throw new RuntimeExecutionError(
        line,
        `Function "${functionName}" expects ${definition.parameters.length} arguments but received ${argumentValues.length}.`,
      );
    }

    if (this.functionCallDepth >= MAX_FUNCTION_CALL_DEPTH) {
      throw new RuntimeExecutionError(line, `Function call depth exceeded (${MAX_FUNCTION_CALL_DEPTH}).`);
    }

    const functionScope = this.globalScope.createChildScope();
    for (let index = 0; index < definition.parameters.length; index += 1) {
      const parameter = definition.parameters[index];
      const value = coerceToType(parameter.type, argumentValues[index], line);
      this.safeDeclare(functionScope, parameter.name, {
        type: parameter.type,
        value,
      });
    }

    this.functionCallDepth += 1;
    this.executionStack.push({
      kind: "functionExit",
      definition,
      scope: functionScope,
      functionName: definition.name,
      callLine: line,
      returnTarget,
    });
    this.pushStatements(definition.body, functionScope, definition.name);
  }

  private scheduleWhileIteration(statement: WhileStatement, scope: SymbolTable, functionName: string): void {
    this.executionStack.push({
      kind: "whileRepeat",
      statement,
      scope,
      functionName,
    });

    this.pushStatements(statement.body, scope.createChildScope(), functionName);
  }

  private scheduleForIteration(statement: ForStatement, loopScope: SymbolTable, functionName: string): void {
    this.executionStack.push({
      kind: "forRepeat",
      statement,
      loopScope,
      functionName,
    });

    if (statement.update) {
      this.executionStack.push({
        kind: "statement",
        statement: statement.update,
        scope: loopScope,
        functionName,
      });
    }

    this.pushStatements(statement.body, loopScope.createChildScope(), functionName);
  }

  private executeForStatementPart(
    statement: ForInitializer | ForUpdate,
    scope: SymbolTable,
    functionName: string,
    line: number,
  ): void {
    switch (statement.kind) {
      case "declaration":
      case "assignment":
      case "arrayAssignment":
      case "increment":
      case "functionCall":
        this.executeStatement(statement, scope, functionName);
        return;
      default: {
        const exhaustive: never = statement;
        throw new RuntimeExecutionError(line, `Invalid for-loop statement: ${String(exhaustive)}`);
      }
    }
  }

  private executeIncrement(statement: IncrementStatement, scope: SymbolTable): void {
    const existing = this.safeGet(scope, statement.name, statement.line);
    const updatedNumericValue = toNumeric(existing.value) + statement.delta;
    const updatedValue = coerceToType(existing.type, updatedNumericValue, statement.line);
    this.safeAssign(scope, statement.name, updatedValue, statement.line);
  }

  private evaluateWhileCondition(statement: WhileStatement, scope: SymbolTable): boolean {
    const conditionValue = this.evaluateExpression(statement.condition.raw, statement.line, scope);
    return toBoolean(conditionValue);
  }

  private evaluateForCondition(statement: ForStatement, loopScope: SymbolTable): boolean {
    if (!statement.condition) {
      return true;
    }

    const conditionValue = this.evaluateExpression(statement.condition.raw, statement.line, loopScope);
    return toBoolean(conditionValue);
  }

  private pushStatements(statements: Statement[], scope: SymbolTable, functionName: string): void {
    for (let index = statements.length - 1; index >= 0; index -= 1) {
      this.executionStack.push({
        kind: "statement",
        statement: statements[index],
        scope,
        functionName,
      });
    }
  }

  private updateCurrentPositionFromStack(): void {
    const next = this.executionStack[this.executionStack.length - 1];
    if (!next) {
      this.currentLine = -1;
      this.currentFunction = "global";
      return;
    }

    this.currentLine = getNodeLine(next);
    this.currentFunction = getNodeFunction(next);
  }

  private getCurrentLine(): number {
    if (this.isFinished()) {
      return -1;
    }

    return this.currentLine;
  }

  private getCurrentFunction(): string {
    if (this.isFinished()) {
      return "global";
    }

    return this.currentFunction;
  }

  private getActiveScope(): SymbolTable | null {
    const node = this.executionStack[this.executionStack.length - 1];
    if (!node) {
      return null;
    }

    switch (node.kind) {
      case "statement":
        return node.scope;
      case "whileRepeat":
        return node.scope;
      case "forRepeat":
        return node.loopScope;
      case "functionExit":
        return node.scope;
      default: {
        const exhaustive: never = node;
        throw new RuntimeExecutionError(this.currentLine, `Unsupported runtime node: ${String(exhaustive)}`);
      }
    }
  }

  private captureSnapshot(): void {
    const state = this.getState();
    const typedVariables = (this.getActiveScope() ?? this.globalScope).toTypedObject();
    const snapshot = new StateSnapshot(state, typedVariables);
    this.history.push(snapshot);

    if (this.history.length > MAX_HISTORY_SIZE) {
      this.history.shift();
    }
  }

  private evaluateAndCoerce(expression: string, type: CType, line: number, scope: SymbolTable): RuntimeValue {
    const value = this.evaluateExpression(expression, line, scope);
    return coerceToType(type, value, line);
  }

  private tryParseDirectFunctionCallExpression(expression: string): { name: string; args: string[] } | null {
    const source = expression.trim();
    if (source.length === 0) {
      return null;
    }

    const nameMatch = source.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*\(/);
    if (!nameMatch) {
      return null;
    }

    const functionName = nameMatch[1];
    const openIndex = source.indexOf("(", functionName.length);
    if (openIndex === -1 || !source.endsWith(")")) {
      return null;
    }

    let depth = 0;
    let inSingleQuote = false;
    let inDoubleQuote = false;
    let escaped = false;

    for (let index = openIndex; index < source.length; index += 1) {
      const character = source[index];

      if (escaped) {
        escaped = false;
        continue;
      }

      if (inSingleQuote) {
        if (character === "\\") {
          escaped = true;
          continue;
        }

        if (character === "'") {
          inSingleQuote = false;
        }
        continue;
      }

      if (inDoubleQuote) {
        if (character === "\\") {
          escaped = true;
          continue;
        }

        if (character === '"') {
          inDoubleQuote = false;
        }
        continue;
      }

      if (character === "'") {
        inSingleQuote = true;
        continue;
      }

      if (character === '"') {
        inDoubleQuote = true;
        continue;
      }

      if (character === "(") {
        depth += 1;
        continue;
      }

      if (character === ")") {
        depth -= 1;
        if (depth < 0) {
          return null;
        }

        if (depth === 0 && index !== source.length - 1) {
          return null;
        }
      }
    }

    if (depth !== 0 || inSingleQuote || inDoubleQuote) {
      return null;
    }

    const rawArguments = source.slice(openIndex + 1, source.length - 1).trim();
    if (rawArguments.length === 0) {
      return { name: functionName, args: [] };
    }

    const args: string[] = [];
    let chunkStart = 0;
    depth = 0;
    inSingleQuote = false;
    inDoubleQuote = false;
    escaped = false;

    for (let index = 0; index < rawArguments.length; index += 1) {
      const character = rawArguments[index];

      if (escaped) {
        escaped = false;
        continue;
      }

      if (inSingleQuote) {
        if (character === "\\") {
          escaped = true;
          continue;
        }

        if (character === "'") {
          inSingleQuote = false;
        }
        continue;
      }

      if (inDoubleQuote) {
        if (character === "\\") {
          escaped = true;
          continue;
        }

        if (character === '"') {
          inDoubleQuote = false;
        }
        continue;
      }

      if (character === "'") {
        inSingleQuote = true;
        continue;
      }

      if (character === '"') {
        inDoubleQuote = true;
        continue;
      }

      if (character === "(" || character === "[") {
        depth += 1;
        continue;
      }

      if (character === ")" || character === "]") {
        depth -= 1;
        continue;
      }

      if (character === "," && depth === 0) {
        const argument = rawArguments.slice(chunkStart, index).trim();
        if (argument.length === 0) {
          return null;
        }

        args.push(argument);
        chunkStart = index + 1;
      }
    }

    const finalArgument = rawArguments.slice(chunkStart).trim();
    if (finalArgument.length === 0) {
      return null;
    }

    args.push(finalArgument);
    return { name: functionName, args };
  }

  private evaluateExpression(expression: string, line: number, scope: SymbolTable): RuntimeValue {
    const tokens = tokenizeExpression(expression, line);
    const evaluator = new ExpressionEvaluator(
      tokens,
      scope,
      line,
      (name, values, callLine) => this.runFunction(name, values, callLine),
      (name, index, accessLine) => this.safeGetArrayElement(scope, name, index, accessLine),
    );
    return evaluator.evaluate();
  }

  private runFunction(functionName: string, argumentValues: RuntimeValue[], line: number): RuntimeValue {
    const definition = this.program.functions[functionName];
    if (!definition) {
      throw new RuntimeExecutionError(line, `Undefined function: ${functionName}`);
    }

    if (argumentValues.length !== definition.parameters.length) {
      throw new RuntimeExecutionError(
        line,
        `Function "${functionName}" expects ${definition.parameters.length} arguments but received ${argumentValues.length}.`,
      );
    }

    const functionScope = this.globalScope.createChildScope();
    for (let index = 0; index < definition.parameters.length; index += 1) {
      const parameter = definition.parameters[index];
      const value = coerceToType(parameter.type, argumentValues[index], line);
      this.safeDeclare(functionScope, parameter.name, {
        type: parameter.type,
        value,
      });
    }

    if (this.functionCallDepth >= MAX_FUNCTION_CALL_DEPTH) {
      throw new RuntimeExecutionError(line, `Function call depth exceeded (${MAX_FUNCTION_CALL_DEPTH}).`);
    }

    const previousOperationCount = this.functionOperationCount;
    this.functionOperationCount = 0;
    this.functionCallDepth += 1;
    let result: FunctionExecutionResult;
    try {
      result = this.executeFunctionBody(definition, functionScope);
    } finally {
      this.functionCallDepth -= 1;
      this.functionOperationCount = previousOperationCount;
    }

    if (definition.returnType === "void") {
      return 0;
    }

    const typedReturnType = definition.returnType as CType;
    if (!result.returned) {
      throw new RuntimeExecutionError(line, `Function "${functionName}" must return a value of type ${typedReturnType}.`);
    }

    const value = result.value ?? defaultValueForType(typedReturnType);
    return coerceToType(typedReturnType, value, line);
  }

  private executeFunctionBody(definition: FunctionDefinition, scope: SymbolTable): FunctionExecutionResult {
    for (const statement of definition.body) {
      this.bumpFunctionOperations(statement.line);

      const result = this.executeFunctionStatement(statement, scope, definition.name);
      if (result.returned) {
        return result;
      }
    }

    return { returned: false };
  }

  private executeFunctionStatement(statement: Statement, scope: SymbolTable, functionName: string): FunctionExecutionResult {
    switch (statement.kind) {
      case "declaration": {
        const initialValue = statement.initializer
          ? this.evaluateAndCoerce(statement.initializer.raw, statement.varType, statement.line, scope)
          : this.getDefaultOrInputValue(statement.varType, statement.name, statement.line);

        this.safeDeclare(scope, statement.name, {
          type: statement.varType,
          value: initialValue,
        });
        return { returned: false };
      }
      case "arrayDeclaration": {
        this.executeArrayDeclaration(statement, scope);
        return { returned: false };
      }
      case "assignment": {
        const existing = this.safeGet(scope, statement.name, statement.line);
        const value = this.evaluateAndCoerce(statement.expression.raw, existing.type, statement.line, scope);
        this.safeAssign(scope, statement.name, value, statement.line);
        return { returned: false };
      }
      case "arrayAssignment": {
        this.executeArrayAssignment(statement, scope);
        return { returned: false };
      }
      case "increment": {
        this.executeIncrement(statement, scope);
        return { returned: false };
      }
      case "printf": {
        const values = statement.args.map((argument) => this.evaluateExpression(argument.raw, statement.line, scope));
        this.output += formatPrintf(statement.format, values, statement.line);
        return { returned: false };
      }
      case "functionCall": {
        const values = statement.args.map((argument) => this.evaluateExpression(argument.raw, statement.line, scope));
        this.runFunction(statement.name, values, statement.line);
        return { returned: false };
      }
      case "if": {
        const condition = this.evaluateExpression(statement.condition.raw, statement.line, scope);
        const branch = toBoolean(condition) ? statement.thenBranch : statement.elseBranch;
        return this.executeStatementBlock(branch, scope.createChildScope(), functionName);
      }
      case "while": {
        while (this.evaluateWhileCondition(statement, scope)) {
          this.bumpFunctionOperations(statement.line);
          const iterationResult = this.executeStatementBlock(statement.body, scope.createChildScope(), functionName);
          if (iterationResult.returned) {
            return iterationResult;
          }
        }
        return { returned: false };
      }
      case "for": {
        const loopScope = scope.createChildScope();
        if (statement.initializer) {
          this.executeForStatementPart(statement.initializer, loopScope, functionName, statement.line);
        }

        while (this.evaluateForCondition(statement, loopScope)) {
          this.bumpFunctionOperations(statement.line);
          const bodyResult = this.executeStatementBlock(statement.body, loopScope.createChildScope(), functionName);
          if (bodyResult.returned) {
            return bodyResult;
          }

          if (statement.update) {
            this.executeForStatementPart(statement.update, loopScope, functionName, statement.line);
          }
        }
        return { returned: false };
      }
      case "return": {
        const value = statement.expression ? this.evaluateExpression(statement.expression.raw, statement.line, scope) : undefined;
        return { returned: true, value };
      }
      default: {
        const exhaustive: never = statement;
        throw new RuntimeExecutionError(this.currentLine, `Unsupported function statement: ${String(exhaustive)}`);
      }
    }
  }

  private executeStatementBlock(statements: Statement[], scope: SymbolTable, functionName: string): FunctionExecutionResult {
    for (const statement of statements) {
      this.bumpFunctionOperations(statement.line);

      const result = this.executeFunctionStatement(statement, scope, functionName);
      if (result.returned) {
        return result;
      }
    }

    return { returned: false };
  }

  private getDefaultOrInputValue(type: CType, variableName: string, line: number): RuntimeValue {
    if (Object.prototype.hasOwnProperty.call(this.testInput, variableName)) {
      const rawInput = this.testInput[variableName];
      if (Array.isArray(rawInput)) {
        throw new RuntimeExecutionError(
          line,
          `Input "${variableName}" is an array or matrix. Use array declaration (e.g. ${type} ${variableName}[N]).`,
        );
      }

      return coerceToType(type, rawInput, line);
    }

    return defaultValueForType(type);
  }

  private executeArrayDeclaration(statement: ArrayDeclarationStatement, scope: SymbolTable): void {
    const rawSize = this.evaluateExpression(statement.size.raw, statement.line, scope);
    const size = Math.trunc(toNumeric(rawSize));
    if (size < 0) {
      throw new RuntimeExecutionError(statement.line, `Array size must be non-negative for "${statement.name}".`);
    }
    if (size > MAX_ARRAY_SIZE) {
      throw new RuntimeExecutionError(
        statement.line,
        `Array "${statement.name}" exceeds maximum size (${MAX_ARRAY_SIZE}).`,
      );
    }

    const values = new Array<RuntimeValue>(size).fill(defaultValueForType(statement.varType));
    if (statement.initializer) {
      if (statement.initializer.length > size) {
        throw new RuntimeExecutionError(
          statement.line,
          `Too many initializer values for array "${statement.name}" (size ${size}).`,
        );
      }

      for (let index = 0; index < statement.initializer.length; index += 1) {
        const entry = statement.initializer[index];
        const coerced = this.evaluateAndCoerce(entry.raw, statement.varType, statement.line, scope);
        values[index] = coerced;
      }
    } else {
      const inputValues = this.getArrayInputValues(statement.name, statement.line);
      if (inputValues) {
        if (inputValues.length > size) {
          throw new RuntimeExecutionError(
            statement.line,
            `Input for array "${statement.name}" has ${inputValues.length} values but declaration size is ${size}.`,
          );
        }

        for (let index = 0; index < inputValues.length; index += 1) {
          values[index] = coerceToType(statement.varType, inputValues[index], statement.line);
        }
      }
    }

    this.safeDeclareArray(scope, statement.name, {
      type: statement.varType,
      values,
    });
  }

  private getArrayInputValues(arrayName: string, line: number): RuntimeValue[] | null {
    if (!Object.prototype.hasOwnProperty.call(this.testInput, arrayName)) {
      return null;
    }

    const rawInput = this.testInput[arrayName];
    if (!Array.isArray(rawInput)) {
      throw new RuntimeExecutionError(
        line,
        `Input "${arrayName}" must be an array or matrix for array declarations.`,
      );
    }

    const flattened: RuntimeValue[] = [];
    for (const entry of rawInput) {
      if (Array.isArray(entry)) {
        for (const cell of entry) {
          if (typeof cell !== "number" && typeof cell !== "string") {
            throw new RuntimeExecutionError(
              line,
              `Matrix input "${arrayName}" must contain only numbers or strings.`,
            );
          }
          flattened.push(cell);
        }
        continue;
      }

      if (typeof entry !== "number" && typeof entry !== "string") {
        throw new RuntimeExecutionError(
          line,
          `Array input "${arrayName}" must contain only numbers or strings.`,
        );
      }

      flattened.push(entry);
    }

    return flattened;
  }

  private executeArrayAssignment(statement: ArrayAssignmentStatement, scope: SymbolTable): void {
    const rawIndex = this.evaluateExpression(statement.index.raw, statement.line, scope);
    const index = Math.trunc(toNumeric(rawIndex));
    const arrayType = this.safeGetArrayType(scope, statement.name, statement.line);
    const value = this.evaluateAndCoerce(statement.expression.raw, arrayType, statement.line, scope);
    this.safeAssignArrayElement(scope, statement.name, index, value, statement.line);
  }

  private safeDeclare(
    scope: SymbolTable,
    name: string,
    variable: {
      type: CType;
      value: RuntimeValue;
    },
  ): void {
    try {
      scope.declare(name, variable);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Could not declare variable "${name}".`;
      throw new RuntimeExecutionError(this.currentLine, message);
    }
  }

  private safeDeclareArray(
    scope: SymbolTable,
    name: string,
    array: {
      type: CType;
      values: RuntimeValue[];
    },
  ): void {
    try {
      scope.declareArray(name, array);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Could not declare array "${name}".`;
      throw new RuntimeExecutionError(this.currentLine, message);
    }
  }

  private safeAssign(scope: SymbolTable, name: string, value: RuntimeValue, line: number): void {
    try {
      scope.assign(name, value);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Could not assign variable "${name}".`;
      throw new RuntimeExecutionError(line, message);
    }
  }

  private safeAssignArrayElement(scope: SymbolTable, name: string, index: number, value: RuntimeValue, line: number): void {
    try {
      scope.assignArrayElement(name, index, value);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Could not assign array "${name}".`;
      throw new RuntimeExecutionError(line, message);
    }
  }

  private safeGet(scope: SymbolTable, name: string, line: number) {
    try {
      return scope.get(name);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Could not read variable "${name}".`;
      throw new RuntimeExecutionError(line, message);
    }
  }

  private safeGetArrayType(scope: SymbolTable, name: string, line: number): CType {
    try {
      return scope.getArrayType(name);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Could not read array "${name}".`;
      throw new RuntimeExecutionError(line, message);
    }
  }

  private safeGetArrayElement(scope: SymbolTable, name: string, index: number, line: number): RuntimeValue {
    try {
      return scope.getArrayElement(name, index);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Could not read array "${name}".`;
      throw new RuntimeExecutionError(line, message);
    }
  }

  private bumpFunctionOperations(line: number): void {
    this.functionOperationCount += 1;
    if (this.functionOperationCount > MAX_FUNCTION_OPERATIONS) {
      throw new RuntimeExecutionError(line, "Function execution limit exceeded.");
    }
  }
}

class ExpressionEvaluator {
  private position = 0;
  private readonly tokens: ExpressionToken[];
  private readonly symbols: SymbolTable;
  private readonly line: number;
  private readonly callFunction: (name: string, args: RuntimeValue[], line: number) => RuntimeValue;
  private readonly getArrayElement: (name: string, index: number, line: number) => RuntimeValue;

  constructor(
    tokens: ExpressionToken[],
    symbols: SymbolTable,
    line: number,
    callFunction: (name: string, args: RuntimeValue[], line: number) => RuntimeValue,
    getArrayElement: (name: string, index: number, line: number) => RuntimeValue,
  ) {
    this.tokens = tokens;
    this.symbols = symbols;
    this.line = line;
    this.callFunction = callFunction;
    this.getArrayElement = getArrayElement;
  }

  evaluate(): RuntimeValue {
    if (this.tokens.length === 0) {
      throw new RuntimeExecutionError(this.line, "Expression cannot be empty.");
    }

    const value = this.parseLogicalOr();
    if (this.position < this.tokens.length) {
      const token = this.tokens[this.position];
      const label = token.type === "operator" ? token.value : token.type;
      throw new RuntimeExecutionError(this.line, `Unexpected token "${label}" in expression.`);
    }

    return value;
  }

  private parseLogicalOr(): RuntimeValue {
    let left = this.parseLogicalAnd();

    while (this.matchOperator("||")) {
      const right = this.parseLogicalAnd();
      left = toBoolean(left) || toBoolean(right) ? 1 : 0;
    }

    return left;
  }

  private parseLogicalAnd(): RuntimeValue {
    let left = this.parseEquality();

    while (this.matchOperator("&&")) {
      const right = this.parseEquality();
      left = toBoolean(left) && toBoolean(right) ? 1 : 0;
    }

    return left;
  }

  private parseEquality(): RuntimeValue {
    let left = this.parseComparison();

    while (true) {
      if (this.matchOperator("==")) {
        const right = this.parseComparison();
        left = toNumeric(left) === toNumeric(right) ? 1 : 0;
        continue;
      }

      if (this.matchOperator("!=")) {
        const right = this.parseComparison();
        left = toNumeric(left) !== toNumeric(right) ? 1 : 0;
        continue;
      }

      return left;
    }
  }

  private parseComparison(): RuntimeValue {
    let left = this.parseTerm();

    while (true) {
      if (this.matchOperator("<")) {
        const right = this.parseTerm();
        left = toNumeric(left) < toNumeric(right) ? 1 : 0;
        continue;
      }

      if (this.matchOperator("<=")) {
        const right = this.parseTerm();
        left = toNumeric(left) <= toNumeric(right) ? 1 : 0;
        continue;
      }

      if (this.matchOperator(">")) {
        const right = this.parseTerm();
        left = toNumeric(left) > toNumeric(right) ? 1 : 0;
        continue;
      }

      if (this.matchOperator(">=")) {
        const right = this.parseTerm();
        left = toNumeric(left) >= toNumeric(right) ? 1 : 0;
        continue;
      }

      return left;
    }
  }

  private parseTerm(): RuntimeValue {
    let left = this.parseFactor();

    while (true) {
      if (this.matchOperator("+")) {
        const right = this.parseFactor();
        left = toNumeric(left) + toNumeric(right);
        continue;
      }

      if (this.matchOperator("-")) {
        const right = this.parseFactor();
        left = toNumeric(left) - toNumeric(right);
        continue;
      }

      return left;
    }
  }

  private parseFactor(): RuntimeValue {
    let left = this.parseUnary();

    while (true) {
      if (this.matchOperator("*")) {
        const right = this.parseUnary();
        left = toNumeric(left) * toNumeric(right);
        continue;
      }

      if (this.matchOperator("/")) {
        const right = this.parseUnary();
        const divisor = toNumeric(right);
        if (divisor === 0) {
          throw new RuntimeExecutionError(this.line, "Division by zero.");
        }
        left = toNumeric(left) / divisor;
        continue;
      }

      if (this.matchOperator("%")) {
        const right = this.parseUnary();
        const divisor = toNumeric(right);
        if (divisor === 0) {
          throw new RuntimeExecutionError(this.line, "Modulo by zero.");
        }
        left = Math.trunc(toNumeric(left)) % Math.trunc(divisor);
        continue;
      }

      return left;
    }
  }

  private parseUnary(): RuntimeValue {
    if (this.matchOperator("!")) {
      const value = this.parseUnary();
      return toBoolean(value) ? 0 : 1;
    }

    if (this.matchOperator("-")) {
      const value = this.parseUnary();
      return -toNumeric(value);
    }

    return this.parsePrimary();
  }

  private parsePrimary(): RuntimeValue {
    const token = this.peek();
    if (!token) {
      throw new RuntimeExecutionError(this.line, "Unexpected end of expression.");
    }

    if (token.type === "number") {
      this.position += 1;
      return token.value;
    }

    if (token.type === "char") {
      this.position += 1;
      return token.value;
    }

    if (token.type === "identifier") {
      this.position += 1;
      if (this.matchOperator("(")) {
        const args = this.parseCallArguments();
        this.expectOperator(")");
        return this.callFunction(token.value, args, this.line);
      }

      if (this.matchOperator("[")) {
        const rawIndex = this.parseLogicalOr();
        this.expectOperator("]");
        const index = Math.trunc(toNumeric(rawIndex));
        return this.getArrayElement(token.value, index, this.line);
      }

      return this.getSymbol(token.value);
    }

    if (token.type === "operator" && token.value === "(") {
      this.position += 1;
      const nested = this.parseLogicalOr();
      this.expectOperator(")");
      return nested;
    }

    throw new RuntimeExecutionError(this.line, "Unexpected token in expression.");
  }

  private parseCallArguments(): RuntimeValue[] {
    if (this.checkOperator(")")) {
      return [];
    }

    const values: RuntimeValue[] = [];
    while (true) {
      values.push(this.parseLogicalOr());
      if (this.matchOperator(",")) {
        continue;
      }
      break;
    }

    return values;
  }

  private getSymbol(name: string): RuntimeValue {
    try {
      return this.symbols.get(name).value;
    } catch (error) {
      const message = error instanceof Error ? error.message : `Undefined variable: ${name}`;
      throw new RuntimeExecutionError(this.line, message);
    }
  }

  private checkOperator(operator: string): boolean {
    const token = this.peek();
    return Boolean(token && token.type === "operator" && token.value === operator);
  }

  private expectOperator(operator: string): void {
    if (!this.matchOperator(operator)) {
      throw new RuntimeExecutionError(this.line, `Expected "${operator}" in expression.`);
    }
  }

  private matchOperator(operator: string): boolean {
    const token = this.peek();
    if (!token || token.type !== "operator" || token.value !== operator) {
      return false;
    }

    this.position += 1;
    return true;
  }

  private peek(): ExpressionToken | undefined {
    return this.tokens[this.position];
  }
}

function tokenizeExpression(expression: string, line: number): ExpressionToken[] {
  const tokens: ExpressionToken[] = [];
  const source = expression.trim();
  let index = 0;

  while (index < source.length) {
    const character = source[index];

    if (/\s/.test(character)) {
      index += 1;
      continue;
    }

    const numberMatch = source.slice(index).match(/^\d+(\.\d+)?/);
    if (numberMatch) {
      tokens.push({
        type: "number",
        value: Number(numberMatch[0]),
      });
      index += numberMatch[0].length;
      continue;
    }

    const identifierMatch = source.slice(index).match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (identifierMatch) {
      tokens.push({
        type: "identifier",
        value: identifierMatch[0],
      });
      index += identifierMatch[0].length;
      continue;
    }

    if (character === "'") {
      const { value, nextIndex } = parseCharLiteral(source, index, line);
      tokens.push({
        type: "char",
        value,
      });
      index = nextIndex;
      continue;
    }

    const twoCharOperator = source.slice(index, index + 2);
    if (["==", "!=", "<=", ">=", "&&", "||", "++", "--"].includes(twoCharOperator)) {
      tokens.push({
        type: "operator",
        value: twoCharOperator,
      });
      index += 2;
      continue;
    }

    if (["+", "-", "*", "/", "%", "<", ">", "!", "=", "(", ")", ",", "[", "]"].includes(character)) {
      tokens.push({
        type: "operator",
        value: character,
      });
      index += 1;
      continue;
    }

    throw new RuntimeExecutionError(line, `Invalid token "${character}" in expression.`);
  }

  return tokens;
}

function parseCharLiteral(source: string, startIndex: number, line: number): { value: string; nextIndex: number } {
  let index = startIndex + 1;
  let value = "";

  if (index >= source.length) {
    throw new RuntimeExecutionError(line, "Invalid char literal.");
  }

  if (source[index] === "\\") {
    const escaped = source[index + 1];
    if (escaped === undefined) {
      throw new RuntimeExecutionError(line, "Invalid char escape sequence.");
    }
    value = decodeEscapedCharacter(escaped);
    index += 2;
  } else {
    value = source[index];
    index += 1;
  }

  if (source[index] !== "'") {
    throw new RuntimeExecutionError(line, "Char literal must contain one character.");
  }

  return { value, nextIndex: index + 1 };
}

function decodeEscapedCharacter(character: string): string {
  switch (character) {
    case "n":
      return "\n";
    case "t":
      return "\t";
    case "r":
      return "\r";
    case "0":
      return "\0";
    case "'":
      return "'";
    case '"':
      return '"';
    case "\\":
      return "\\";
    default:
      return character;
  }
}

function getNodeLine(node: RuntimeNode): number {
  switch (node.kind) {
    case "statement":
      return node.statement.line;
    case "whileRepeat":
      return node.statement.line;
    case "forRepeat":
      return node.statement.line;
    case "functionExit":
      return node.callLine;
    default: {
      const exhaustive: never = node;
      throw new RuntimeExecutionError(0, `Unknown runtime node: ${String(exhaustive)}`);
    }
  }
}

function getNodeScope(node: RuntimeNode): SymbolTable {
  switch (node.kind) {
    case "statement":
      return node.scope;
    case "whileRepeat":
      return node.scope;
    case "forRepeat":
      return node.loopScope;
    case "functionExit":
      return node.scope;
    default: {
      const exhaustive: never = node;
      throw new RuntimeExecutionError(0, `Unknown runtime node: ${String(exhaustive)}`);
    }
  }
}

function getNodeFunction(node: RuntimeNode): string {
  switch (node.kind) {
    case "statement":
      return node.functionName;
    case "whileRepeat":
      return node.functionName;
    case "forRepeat":
      return node.functionName;
    case "functionExit":
      return node.functionName;
    default: {
      const exhaustive: never = node;
      throw new RuntimeExecutionError(0, `Unknown runtime node: ${String(exhaustive)}`);
    }
  }
}

function coerceToType(type: CType, value: RuntimeValue, line: number): RuntimeValue {
  switch (type) {
    case "int":
      return Math.trunc(toNumeric(value));
    case "float":
      return toNumeric(value);
    case "char":
      if (typeof value === "string") {
        if (value.length === 0) {
          throw new RuntimeExecutionError(line, "Cannot assign empty string to char.");
        }
        return value[0];
      }
      return String.fromCharCode(Math.trunc(value));
    default: {
      const exhaustive: never = type;
      throw new RuntimeExecutionError(line, `Unsupported type "${exhaustive}".`);
    }
  }
}

function toNumeric(value: RuntimeValue): number {
  if (typeof value === "number") {
    return value;
  }

  if (value.length === 0) {
    return 0;
  }

  return value.charCodeAt(0);
}

function toBoolean(value: RuntimeValue): boolean {
  return toNumeric(value) !== 0;
}

function defaultValueForType(type: CType): RuntimeValue {
  switch (type) {
    case "int":
    case "float":
      return 0;
    case "char":
      return "\0";
    default: {
      const exhaustive: never = type;
      throw new RuntimeExecutionError(0, `Unsupported type "${exhaustive}".`);
    }
  }
}

function toChar(value: RuntimeValue): string {
  if (typeof value === "string") {
    return value.length > 0 ? value[0] : "\0";
  }

  return String.fromCharCode(Math.trunc(value));
}

function formatPrintf(format: string, values: RuntimeValue[], line: number): string {
  let result = "";
  let valueIndex = 0;

  for (let index = 0; index < format.length; index += 1) {
    const character = format[index];
    if (character !== "%") {
      result += character;
      continue;
    }

    const specifier = format[index + 1];
    if (specifier === undefined) {
      throw new RuntimeExecutionError(line, "Incomplete printf format specifier.");
    }

    if (specifier === "%") {
      result += "%";
      index += 1;
      continue;
    }

    const value = values[valueIndex];
    if (value === undefined) {
      throw new RuntimeExecutionError(line, "Not enough printf arguments for format string.");
    }
    valueIndex += 1;

    switch (specifier) {
      case "d":
      case "i":
        result += `${Math.trunc(toNumeric(value))}`;
        break;
      case "f":
        result += `${toNumeric(value)}`;
        break;
      case "c":
        result += toChar(value);
        break;
      case "s":
        result += typeof value === "string" ? value : `${value}`;
        break;
      default:
        throw new RuntimeExecutionError(line, `Unsupported printf format specifier "%${specifier}".`);
    }

    index += 1;
  }

  if (valueIndex < values.length) {
    throw new RuntimeExecutionError(line, "Too many printf arguments for format string.");
  }

  return result;
}
