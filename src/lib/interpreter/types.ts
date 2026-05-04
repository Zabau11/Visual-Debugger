export type CType = "int" | "float" | "char";
export type ReturnType = CType | "void";

export type RuntimeValue = number | string;
export type RuntimeInputValue = RuntimeValue | RuntimeValue[] | RuntimeValue[][];

export type Expression = {
  raw: string;
};

export type DeclarationStatement = {
  kind: "declaration";
  line: number;
  varType: CType;
  name: string;
  initializer?: Expression;
};

export type AssignmentStatement = {
  kind: "assignment";
  line: number;
  name: string;
  expression: Expression;
};

export type ArrayDeclarationStatement = {
  kind: "arrayDeclaration";
  line: number;
  varType: CType;
  name: string;
  size: Expression;
  initializer?: Expression[];
};

export type ArrayAssignmentStatement = {
  kind: "arrayAssignment";
  line: number;
  name: string;
  index: Expression;
  expression: Expression;
};

export type IncrementStatement = {
  kind: "increment";
  line: number;
  name: string;
  delta: 1 | -1;
};

export type FunctionCallStatement = {
  kind: "functionCall";
  line: number;
  name: string;
  args: Expression[];
};

export type PrintfStatement = {
  kind: "printf";
  line: number;
  format: string;
  args: Expression[];
};

export type ReturnStatement = {
  kind: "return";
  line: number;
  expression?: Expression;
};

export type IfStatement = {
  kind: "if";
  line: number;
  condition: Expression;
  thenBranch: Statement[];
  elseBranch: Statement[];
};

export type WhileStatement = {
  kind: "while";
  line: number;
  condition: Expression;
  body: Statement[];
};

export type ForInitializer = DeclarationStatement | AssignmentStatement | IncrementStatement | FunctionCallStatement;
export type ForUpdate = AssignmentStatement | ArrayAssignmentStatement | IncrementStatement | FunctionCallStatement;

export type ForStatement = {
  kind: "for";
  line: number;
  initializer?: ForInitializer;
  condition?: Expression;
  update?: ForUpdate;
  body: Statement[];
};

export type Statement =
  | DeclarationStatement
  | ArrayDeclarationStatement
  | AssignmentStatement
  | ArrayAssignmentStatement
  | IncrementStatement
  | FunctionCallStatement
  | PrintfStatement
  | ReturnStatement
  | IfStatement
  | WhileStatement
  | ForStatement;

export type FunctionParameter = {
  type: CType;
  name: string;
};

export type FunctionDefinition = {
  line: number;
  name: string;
  returnType: ReturnType;
  parameters: FunctionParameter[];
  body: Statement[];
};

export type Program = {
  functions: Record<string, FunctionDefinition>;
  statements: Statement[];
};

export type VariableSnapshot = {
  type: CType;
  value: RuntimeValue;
};

export type ArraySnapshot = {
  type: CType;
  values: RuntimeValue[];
};

export type ExecutionState = {
  currentLine: number;
  currentStep: number;
  isFinished: boolean;
  currentFunction: string;
  variables: Record<string, RuntimeValue>;
  arrays: Record<string, RuntimeValue[]>;
  callStack: Array<{ function: string; lineNumber: number; locals: Record<string, RuntimeValue> }>;
  output: string;
};
