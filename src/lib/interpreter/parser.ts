import type {
  ArrayAssignmentStatement,
  ArrayDeclarationStatement,
  CType,
  DeclarationStatement,
  Expression,
  ForInitializer,
  ForStatement,
  ForUpdate,
  FunctionCallStatement,
  FunctionDefinition,
  FunctionParameter,
  IfStatement,
  PrintfStatement,
  Program,
  ReturnStatement,
  ReturnType,
  Statement,
  WhileStatement,
} from "@/lib/interpreter/types";

export class ParserError extends Error {
  readonly line: number;

  constructor(line: number, message: string) {
    super(`Syntax error on line ${line}: ${message}`);
    this.name = "ParserError";
    this.line = line;
  }
}

type TokenKind = "identifier" | "keyword" | "number" | "string" | "char" | "symbol" | "eof";

type Token = {
  kind: TokenKind;
  value: string;
  line: number;
  start: number;
  end: number;
};

const TYPE_KEYWORDS = new Set(["int", "float", "char"]);
const RETURN_TYPE_KEYWORDS = new Set(["int", "float", "char", "void"]);
const KEYWORDS = new Set(["int", "float", "char", "void", "if", "else", "for", "while", "return"]);
const TWO_CHAR_SYMBOLS = new Set(["==", "!=", "<=", ">=", "&&", "||", "++", "--"]);
const ONE_CHAR_SYMBOLS = new Set(["+", "-", "*", "/", "%", "<", ">", "!", "=", ";", ",", "(", ")", "{", "}", "[", "]"]);

export function parseCProgram(code: string): Program {
  const tokens = lex(code);
  const parser = new ProgramParser(tokens, code);
  return parser.parseProgram();
}

class ProgramParser {
  private readonly tokens: Token[];
  private readonly source: string;
  private position = 0;

  constructor(tokens: Token[], source: string) {
    this.tokens = tokens;
    this.source = source;
  }

  parseProgram(): Program {
    const functions: Record<string, FunctionDefinition> = {};
    const statements: Statement[] = [];

    while (!this.isAtEnd()) {
      if (this.isFunctionDefinitionStart()) {
        const functionDefinition = this.parseFunctionDefinition();
        if (functions[functionDefinition.name]) {
          throw new ParserError(functionDefinition.line, `Function "${functionDefinition.name}" is defined more than once.`);
        }
        functions[functionDefinition.name] = functionDefinition;
        continue;
      }

      if (this.isFunctionPrototypeStart()) {
        this.skipFunctionPrototype();
        continue;
      }

      statements.push(this.parseStatement());
    }

    return { functions, statements };
  }

  private parseFunctionDefinition(): FunctionDefinition {
    const returnTypeToken = this.advance();
    const returnType = parseReturnType(returnTypeToken);
    const nameToken = this.expectIdentifier("Expected function name.");

    this.expectSymbol("(", 'Expected "(" after function name.');
    const parameters = this.parseFunctionParameters();
    this.expectSymbol(")", 'Expected ")" after function parameters.');

    const body = this.parseBlockStatements();

    return {
      line: nameToken.line,
      name: nameToken.value,
      returnType,
      parameters,
      body,
    };
  }

  private parseFunctionParameters(): FunctionParameter[] {
    if (this.checkSymbol(")")) {
      return [];
    }

    if (this.checkKeyword("void") && this.peek(1).value === ")") {
      this.advance();
      return [];
    }

    const parameters: FunctionParameter[] = [];

    while (!this.isAtEnd()) {
      const typeToken = this.advance();
      if (!isTypeKeywordToken(typeToken)) {
        throw new ParserError(typeToken.line, "Function parameter type must be int, float, or char.");
      }

      const nameToken = this.expectIdentifier("Expected parameter name.");

      parameters.push({
        type: typeToken.value as CType,
        name: nameToken.value,
      });

      if (this.matchSymbol(",")) {
        continue;
      }

      break;
    }

    return parameters;
  }

  private parseBlockStatements(): Statement[] {
    this.expectSymbol("{", 'Expected "{" to start block.');

    const statements: Statement[] = [];
    while (!this.checkSymbol("}") && !this.isAtEnd()) {
      statements.push(this.parseStatement());
    }

    this.expectSymbol("}", 'Expected "}" to close block.');
    return statements;
  }

  private parseStatementOrBlock(): Statement[] {
    if (this.checkSymbol("{")) {
      return this.parseBlockStatements();
    }

    return [this.parseStatement()];
  }

  private parseStatement(): Statement {
    const next = this.peek();

    if (next.kind === "keyword") {
      switch (next.value) {
        case "if":
          return this.parseIfStatement();
        case "while":
          return this.parseWhileStatement();
        case "for":
          return this.parseForStatement();
        case "return":
          return this.parseReturnStatement();
        case "int":
        case "float":
        case "char":
          return this.parseDeclarationStatement(true);
        default:
          throw new ParserError(next.line, `Unsupported statement starting with keyword "${next.value}".`);
      }
    }

    return this.parseSimpleStatement(true);
  }

  private parseIfStatement(): IfStatement {
    const ifToken = this.expectKeyword("if");
    this.expectSymbol("(", 'Expected "(" after if.');
    const condition = this.parseExpressionUntil([")"]);
    this.expectSymbol(")", 'Expected ")" after if condition.');

    const thenBranch = this.parseStatementOrBlock();
    const elseBranch = this.matchKeyword("else") ? this.parseStatementOrBlock() : [];

    return {
      kind: "if",
      line: ifToken.line,
      condition,
      thenBranch,
      elseBranch,
    };
  }

  private parseWhileStatement(): WhileStatement {
    const whileToken = this.expectKeyword("while");
    this.expectSymbol("(", 'Expected "(" after while.');
    const condition = this.parseExpressionUntil([")"]);
    this.expectSymbol(")", 'Expected ")" after while condition.');

    const body = this.parseStatementOrBlock();
    return {
      kind: "while",
      line: whileToken.line,
      condition,
      body,
    };
  }

  private parseForStatement(): ForStatement {
    const forToken = this.expectKeyword("for");
    this.expectSymbol("(", 'Expected "(" after for.');

    const initializer = this.parseForInitializer();
    this.expectSymbol(";", 'Expected ";" after for initializer.');

    const condition = this.checkSymbol(";") ? undefined : this.parseExpressionUntil([";"]);
    this.expectSymbol(";", 'Expected ";" after for condition.');

    const update = this.checkSymbol(")") ? undefined : this.parseForUpdate();
    this.expectSymbol(")", 'Expected ")" after for update.');

    const body = this.parseStatementOrBlock();

    return {
      kind: "for",
      line: forToken.line,
      initializer,
      condition,
      update,
      body,
    };
  }

  private parseForInitializer(): ForInitializer | undefined {
    if (this.checkSymbol(";")) {
      return undefined;
    }

    if (isTypeKeywordToken(this.peek())) {
      const declaration = this.parseDeclarationStatement(false);
      if (declaration.kind === "arrayDeclaration") {
        throw new ParserError(declaration.line, "Array declarations are not supported in for-loop initializer.");
      }
      return declaration;
    }

    const statement = this.parseSimpleStatement(false);
    if (
      statement.kind === "return" ||
      statement.kind === "if" ||
      statement.kind === "while" ||
      statement.kind === "for" ||
      statement.kind === "arrayAssignment"
    ) {
      throw new ParserError(statement.line, "Invalid for initializer.");
    }

    return statement as ForInitializer;
  }

  private parseForUpdate(): ForUpdate | undefined {
    if (this.checkSymbol(")")) {
      return undefined;
    }

    const statement = this.parseSimpleStatement(false);
    switch (statement.kind) {
      case "assignment":
      case "arrayAssignment":
      case "increment":
      case "functionCall":
        return statement;
      default:
        throw new ParserError(statement.line, "For update must be assignment, increment/decrement, or function call.");
    }
  }

  private parseReturnStatement(): ReturnStatement {
    const returnToken = this.expectKeyword("return");
    if (this.matchSymbol(";")) {
      return {
        kind: "return",
        line: returnToken.line,
      };
    }

    const expression = this.parseExpressionUntil([";"]);
    this.expectSymbol(";", 'Expected ";" after return expression.');

    return {
      kind: "return",
      line: returnToken.line,
      expression,
    };
  }

  private parseDeclarationStatement(expectSemicolon: boolean): DeclarationStatement | ArrayDeclarationStatement {
    const typeToken = this.advance();
    if (!isTypeKeywordToken(typeToken)) {
      throw new ParserError(typeToken.line, "Declaration type must be int, float, or char.");
    }

    const nameToken = this.expectIdentifier("Expected variable name.");

    if (this.matchSymbol("[")) {
      const size = this.parseExpressionUntil(["]"]);
      this.expectSymbol("]", 'Expected "]" after array size.');

      let initializer: Expression[] | undefined;
      if (this.matchSymbol("=")) {
        initializer = this.parseArrayInitializer();
      }

      if (expectSemicolon) {
        this.expectSymbol(";", 'Expected ";" after declaration.');
      }

      return {
        kind: "arrayDeclaration",
        line: typeToken.line,
        varType: typeToken.value as CType,
        name: nameToken.value,
        size,
        initializer,
      };
    }

    let initializer: Expression | undefined;
    if (this.matchSymbol("=")) {
      initializer = this.parseExpressionUntil(expectSemicolon ? [";"] : [";", ")"]);
    }

    if (expectSemicolon) {
      this.expectSymbol(";", 'Expected ";" after declaration.');
    }

    return {
      kind: "declaration",
      line: typeToken.line,
      varType: typeToken.value as CType,
      name: nameToken.value,
      initializer,
    };
  }

  private parseSimpleStatement(expectSemicolon: boolean): Statement {
    const next = this.peek();
    const line = next.line;

    if (this.checkSymbol("++") || this.checkSymbol("--")) {
      const operator = this.advance();
      const nameToken = this.expectIdentifier("Expected variable name after increment/decrement.");
      if (expectSemicolon) {
        this.expectSymbol(";", 'Expected ";" after increment/decrement.');
      }
      return {
        kind: "increment",
        line,
        name: nameToken.value,
        delta: operator.value === "++" ? 1 : -1,
      };
    }

    if (next.kind === "identifier" && (this.peek(1).value === "++" || this.peek(1).value === "--")) {
      const nameToken = this.advance();
      const operator = this.advance();
      if (expectSemicolon) {
        this.expectSymbol(";", 'Expected ";" after increment/decrement.');
      }
      return {
        kind: "increment",
        line,
        name: nameToken.value,
        delta: operator.value === "++" ? 1 : -1,
      };
    }

    if (next.kind === "identifier" && this.peek(1).value === "[") {
      const arrayAssignment = this.parseArrayAssignmentStatement(expectSemicolon);
      return arrayAssignment;
    }

    if (next.kind === "identifier" && this.peek(1).value === "=") {
      const nameToken = this.advance();
      this.expectSymbol("=", 'Expected "=" in assignment.');
      const expression = this.parseExpressionUntil(expectSemicolon ? [";"] : [";", ")"]);
      if (expectSemicolon) {
        this.expectSymbol(";", 'Expected ";" after assignment.');
      }

      return {
        kind: "assignment",
        line,
        name: nameToken.value,
        expression,
      };
    }

    if (isCallableToken(next) && this.peek(1).value === "(") {
      const callStatement = this.parseFunctionCallStatement(expectSemicolon);
      if (callStatement.kind === "printf") {
        return callStatement;
      }

      return callStatement;
    }

    throw new ParserError(line, "Unsupported statement.");
  }

  private parseArrayAssignmentStatement(expectSemicolon: boolean): ArrayAssignmentStatement {
    const nameToken = this.expectIdentifier("Expected array name.");
    const line = nameToken.line;
    this.expectSymbol("[", 'Expected "[" after array name.');
    const index = this.parseExpressionUntil(["]"]);
    this.expectSymbol("]", 'Expected "]" after array index.');
    this.expectSymbol("=", 'Expected "=" in array assignment.');
    const expression = this.parseExpressionUntil(expectSemicolon ? [";"] : [";", ")"]);

    if (expectSemicolon) {
      this.expectSymbol(";", 'Expected ";" after assignment.');
    }

    return {
      kind: "arrayAssignment",
      line,
      name: nameToken.value,
      index,
      expression,
    };
  }

  private parseFunctionCallStatement(expectSemicolon: boolean): FunctionCallStatement | PrintfStatement {
    const nameToken = this.advance();
    if (!isCallableToken(nameToken)) {
      throw new ParserError(nameToken.line, "Expected function name.");
    }

    this.expectSymbol("(", 'Expected "(" after function name.');
    const args = this.parseExpressionList();
    this.expectSymbol(")", 'Expected ")" after function arguments.');

    if (expectSemicolon) {
      this.expectSymbol(";", 'Expected ";" after function call.');
    }

    if (nameToken.value === "printf") {
      if (args.length === 0) {
        throw new ParserError(nameToken.line, "printf requires at least a format string.");
      }
      const [formatExpression, ...formatArgs] = args;
      const format = decodeStringLiteral(formatExpression.raw, nameToken.line);
      return {
        kind: "printf",
        line: nameToken.line,
        format,
        args: formatArgs,
      };
    }

    return {
      kind: "functionCall",
      line: nameToken.line,
      name: nameToken.value,
      args,
    };
  }

  private parseExpressionList(): Expression[] {
    if (this.checkSymbol(")")) {
      return [];
    }

    const expressions: Expression[] = [];
    while (!this.isAtEnd()) {
      const expression = this.parseExpressionUntil([",", ")"]);
      expressions.push(expression);
      if (this.matchSymbol(",")) {
        continue;
      }
      break;
    }

    return expressions;
  }

  private parseArrayInitializer(): Expression[] {
    this.expectSymbol("{", 'Expected "{" after "=" for array initializer.');

    if (this.checkSymbol("}")) {
      this.advance();
      return [];
    }

    const values: Expression[] = [];
    while (!this.isAtEnd()) {
      values.push(this.parseExpressionUntil([",", "}"]));
      if (this.matchSymbol(",")) {
        continue;
      }
      break;
    }

    this.expectSymbol("}", 'Expected "}" after array initializer.');
    return values;
  }

  private parseExpressionUntil(stoppers: string[]): Expression {
    const start = this.position;
    let depthParentheses = 0;
    let depthBrackets = 0;

    while (!this.isAtEnd()) {
      const token = this.peek();

      if (token.kind === "symbol") {
        if (token.value === "(") {
          depthParentheses += 1;
          this.advance();
          continue;
        }

        if (token.value === ")") {
          if (depthParentheses === 0 && depthBrackets === 0 && stoppers.includes(")")) {
            break;
          }

          depthParentheses -= 1;
          if (depthParentheses < 0) {
            throw new ParserError(token.line, "Mismatched ')' in expression.");
          }
          this.advance();
          continue;
        }

        if (token.value === "[") {
          depthBrackets += 1;
          this.advance();
          continue;
        }

        if (token.value === "]") {
          if (depthParentheses === 0 && depthBrackets === 0 && stoppers.includes("]")) {
            break;
          }

          depthBrackets -= 1;
          if (depthBrackets < 0) {
            throw new ParserError(token.line, "Mismatched ']' in expression.");
          }
          this.advance();
          continue;
        }

        if (depthParentheses === 0 && depthBrackets === 0 && stoppers.includes(token.value)) {
          break;
        }
      }

      this.advance();
    }

    if (this.position === start) {
      throw new ParserError(this.peek().line, "Expression cannot be empty.");
    }

    const firstToken = this.tokens[start];
    const lastToken = this.tokens[this.position - 1];
    const raw = this.source.slice(firstToken.start, lastToken.end).trim();
    if (raw.length === 0) {
      throw new ParserError(firstToken.line, "Expression cannot be empty.");
    }

    return { raw };
  }

  private isFunctionDefinitionStart(): boolean {
    if (!isReturnTypeKeywordToken(this.peek())) {
      return false;
    }

    if (this.peek(1).kind !== "identifier") {
      return false;
    }

    if (this.peek(2).value !== "(") {
      return false;
    }

    const closeParenthesisIndex = this.findMatchingParenthesis(this.position + 2);
    const afterClose = this.tokens[closeParenthesisIndex + 1];
    return afterClose.value === "{";
  }

  private isFunctionPrototypeStart(): boolean {
    if (!isReturnTypeKeywordToken(this.peek())) {
      return false;
    }

    if (this.peek(1).kind !== "identifier") {
      return false;
    }

    if (this.peek(2).value !== "(") {
      return false;
    }

    const closeParenthesisIndex = this.findMatchingParenthesis(this.position + 2);
    const afterClose = this.tokens[closeParenthesisIndex + 1];
    return afterClose.value === ";";
  }

  private skipFunctionPrototype(): void {
    const closeParenthesisIndex = this.findMatchingParenthesis(this.position + 2);
    this.position = closeParenthesisIndex + 1;
    this.expectSymbol(";", 'Expected ";" after function prototype.');
  }

  private findMatchingParenthesis(openIndex: number): number {
    if (this.tokens[openIndex]?.value !== "(") {
      const token = this.tokens[openIndex];
      throw new ParserError(token?.line ?? this.peek().line, "Expected '(' while matching parenthesis.");
    }

    let depth = 0;
    for (let index = openIndex; index < this.tokens.length; index += 1) {
      const token = this.tokens[index];
      if (token.value === "(") {
        depth += 1;
      } else if (token.value === ")") {
        depth -= 1;
        if (depth === 0) {
          return index;
        }
      }
    }

    throw new ParserError(this.tokens[openIndex].line, "Unclosed parenthesis.");
  }

  private checkKeyword(value: string): boolean {
    const token = this.peek();
    return token.kind === "keyword" && token.value === value;
  }

  private matchKeyword(value: string): boolean {
    if (!this.checkKeyword(value)) {
      return false;
    }

    this.advance();
    return true;
  }

  private expectKeyword(value: string): Token {
    const token = this.peek();
    if (token.kind === "keyword" && token.value === value) {
      return this.advance();
    }

    throw new ParserError(token.line, `Expected keyword "${value}".`);
  }

  private checkSymbol(value: string): boolean {
    const token = this.peek();
    return token.kind === "symbol" && token.value === value;
  }

  private matchSymbol(value: string): boolean {
    if (!this.checkSymbol(value)) {
      return false;
    }

    this.advance();
    return true;
  }

  private expectSymbol(value: string, message: string): Token {
    const token = this.peek();
    if (token.kind === "symbol" && token.value === value) {
      return this.advance();
    }

    throw new ParserError(token.line, message);
  }

  private expectIdentifier(message: string): Token {
    const token = this.peek();
    if (token.kind === "identifier") {
      return this.advance();
    }

    throw new ParserError(token.line, message);
  }

  private isAtEnd(): boolean {
    return this.peek().kind === "eof";
  }

  private advance(): Token {
    const token = this.tokens[this.position];
    this.position += 1;
    return token;
  }

  private peek(offset = 0): Token {
    const index = this.position + offset;
    if (index >= this.tokens.length) {
      return this.tokens[this.tokens.length - 1];
    }

    return this.tokens[index];
  }
}

function isTypeKeywordToken(token: Token): boolean {
  return token.kind === "keyword" && TYPE_KEYWORDS.has(token.value);
}

function isReturnTypeKeywordToken(token: Token): boolean {
  return token.kind === "keyword" && RETURN_TYPE_KEYWORDS.has(token.value);
}

function parseReturnType(token: Token): ReturnType {
  if (!isReturnTypeKeywordToken(token)) {
    throw new ParserError(token.line, "Return type must be int, float, char, or void.");
  }

  return token.value as ReturnType;
}

function isCallableToken(token: Token): boolean {
  return token.kind === "identifier" || (token.kind === "keyword" && token.value === "printf");
}

function lex(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  let line = 1;

  while (index < source.length) {
    const character = source[index];
    const nextCharacter = index + 1 < source.length ? source[index + 1] : "";

    if (character === "\n") {
      line += 1;
      index += 1;
      continue;
    }

    if (/\s/.test(character)) {
      index += 1;
      continue;
    }

    if (character === "/" && nextCharacter === "/") {
      index += 2;
      while (index < source.length && source[index] !== "\n") {
        index += 1;
      }
      continue;
    }

    if (character === "/" && nextCharacter === "*") {
      index += 2;
      while (index < source.length) {
        if (source[index] === "\n") {
          line += 1;
        }

        if (source[index] === "*" && source[index + 1] === "/") {
          index += 2;
          break;
        }

        index += 1;
      }
      continue;
    }

    if (/[A-Za-z_]/.test(character)) {
      const start = index;
      index += 1;
      while (index < source.length && /[A-Za-z0-9_]/.test(source[index])) {
        index += 1;
      }

      const value = source.slice(start, index);
      tokens.push({
        kind: KEYWORDS.has(value) ? "keyword" : "identifier",
        value,
        line,
        start,
        end: index,
      });
      continue;
    }

    if (/\d/.test(character)) {
      const start = index;
      index += 1;
      while (index < source.length && /\d/.test(source[index])) {
        index += 1;
      }
      if (source[index] === ".") {
        index += 1;
        while (index < source.length && /\d/.test(source[index])) {
          index += 1;
        }
      }

      tokens.push({
        kind: "number",
        value: source.slice(start, index),
        line,
        start,
        end: index,
      });
      continue;
    }

    if (character === '"') {
      const start = index;
      index += 1;
      let escaped = false;

      while (index < source.length) {
        const current = source[index];
        if (!escaped && current === '"') {
          index += 1;
          break;
        }

        if (!escaped && current === "\\") {
          escaped = true;
          index += 1;
          continue;
        }

        escaped = false;
        if (current === "\n") {
          line += 1;
        }
        index += 1;
      }

      if (index > source.length || source[index - 1] !== '"') {
        throw new ParserError(line, "Unterminated string literal.");
      }

      tokens.push({
        kind: "string",
        value: source.slice(start, index),
        line,
        start,
        end: index,
      });
      continue;
    }

    if (character === "'") {
      const start = index;
      index += 1;
      let escaped = false;

      while (index < source.length) {
        const current = source[index];
        if (!escaped && current === "'") {
          index += 1;
          break;
        }

        if (!escaped && current === "\\") {
          escaped = true;
          index += 1;
          continue;
        }

        escaped = false;
        if (current === "\n") {
          throw new ParserError(line, "Unterminated char literal.");
        }
        index += 1;
      }

      if (index > source.length || source[index - 1] !== "'") {
        throw new ParserError(line, "Unterminated char literal.");
      }

      tokens.push({
        kind: "char",
        value: source.slice(start, index),
        line,
        start,
        end: index,
      });
      continue;
    }

    const twoCharacterSymbol = source.slice(index, index + 2);
    if (TWO_CHAR_SYMBOLS.has(twoCharacterSymbol)) {
      tokens.push({
        kind: "symbol",
        value: twoCharacterSymbol,
        line,
        start: index,
        end: index + 2,
      });
      index += 2;
      continue;
    }

    if (ONE_CHAR_SYMBOLS.has(character)) {
      tokens.push({
        kind: "symbol",
        value: character,
        line,
        start: index,
        end: index + 1,
      });
      index += 1;
      continue;
    }

    throw new ParserError(line, `Unexpected token "${character}".`);
  }

  tokens.push({
    kind: "eof",
    value: "",
    line,
    start: source.length,
    end: source.length,
  });

  return tokens;
}

function decodeStringLiteral(raw: string, line: number): string {
  if (!(raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2)) {
    throw new ParserError(line, "The first printf argument must be a string literal.");
  }

  const inner = raw.slice(1, -1);
  return decodeEscapes(inner, line);
}

function decodeEscapes(value: string, line: number): string {
  let output = "";

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (character !== "\\") {
      output += character;
      continue;
    }

    const escaped = value[index + 1];
    if (escaped === undefined) {
      throw new ParserError(line, "Invalid trailing escape sequence.");
    }

    switch (escaped) {
      case "n":
        output += "\n";
        break;
      case "t":
        output += "\t";
        break;
      case "r":
        output += "\r";
        break;
      case "0":
        output += "\0";
        break;
      case "\\":
        output += "\\";
        break;
      case '"':
        output += '"';
        break;
      case "'":
        output += "'";
        break;
      default:
        output += escaped;
        break;
    }

    index += 1;
  }

  return output;
}
