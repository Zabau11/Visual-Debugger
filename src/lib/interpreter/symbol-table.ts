import type { ArraySnapshot, CType, RuntimeValue, VariableSnapshot } from "@/lib/interpreter/types";

export class SymbolTable {
  private readonly variables = new Map<string, VariableSnapshot>();
  private readonly arrays = new Map<string, ArraySnapshot>();
  private readonly parentScope: SymbolTable | null;

  constructor(parentScope: SymbolTable | null = null) {
    this.parentScope = parentScope;
  }

  createChildScope(): SymbolTable {
    return new SymbolTable(this);
  }

  declare(name: string, variable: VariableSnapshot): void {
    if (this.variables.has(name) || this.arrays.has(name)) {
      throw new Error(`Variable "${name}" is already defined in this scope.`);
    }

    this.variables.set(name, variable);
  }

  declareArray(name: string, array: ArraySnapshot): void {
    if (this.variables.has(name) || this.arrays.has(name)) {
      throw new Error(`Variable "${name}" is already defined in this scope.`);
    }

    this.arrays.set(name, array);
  }

  assign(name: string, value: RuntimeValue): void {
    if (this.variables.has(name)) {
      const existing = this.variables.get(name);
      if (!existing) {
        throw new Error(`Unable to assign value to "${name}".`);
      }

      this.variables.set(name, { ...existing, value });
      return;
    }

    if (this.parentScope) {
      this.parentScope.assign(name, value);
      return;
    }

    throw new Error(`Undefined variable: ${name}`);
  }

  assignArrayElement(name: string, index: number, value: RuntimeValue): void {
    if (this.arrays.has(name)) {
      const existing = this.arrays.get(name);
      if (!existing) {
        throw new Error(`Unable to assign array "${name}".`);
      }

      if (index < 0 || index >= existing.values.length) {
        throw new Error(`Array index out of bounds for "${name}": ${index}`);
      }

      const updatedValues = [...existing.values];
      updatedValues[index] = value;
      this.arrays.set(name, { ...existing, values: updatedValues });
      return;
    }

    if (this.parentScope) {
      this.parentScope.assignArrayElement(name, index, value);
      return;
    }

    throw new Error(`Undefined array: ${name}`);
  }

  get(name: string): VariableSnapshot {
    const localValue = this.variables.get(name);
    if (localValue) {
      return localValue;
    }

    if (this.parentScope) {
      return this.parentScope.get(name);
    }

    throw new Error(`Undefined variable: ${name}`);
  }

  getArray(name: string): ArraySnapshot {
    const localValue = this.arrays.get(name);
    if (localValue) {
      return localValue;
    }

    if (this.parentScope) {
      return this.parentScope.getArray(name);
    }

    throw new Error(`Undefined array: ${name}`);
  }

  getArrayElement(name: string, index: number): RuntimeValue {
    const array = this.getArray(name);
    if (index < 0 || index >= array.values.length) {
      throw new Error(`Array index out of bounds for "${name}": ${index}`);
    }

    return array.values[index];
  }

  has(name: string): boolean {
    if (this.variables.has(name) || this.arrays.has(name)) {
      return true;
    }

    return this.parentScope ? this.parentScope.has(name) : false;
  }

  toObject(): Record<string, RuntimeValue> {
    const parentValues = this.parentScope ? this.parentScope.toObject() : {};
    const localValues = Array.from(this.variables.entries()).reduce<Record<string, RuntimeValue>>(
      (accumulator, [name, variable]) => {
        accumulator[name] = variable.value;
        return accumulator;
      },
      {},
    );

    return { ...parentValues, ...localValues };
  }

  toArraysObject(): Record<string, RuntimeValue[]> {
    const parentValues = this.parentScope ? this.parentScope.toArraysObject() : {};
    const localValues = Array.from(this.arrays.entries()).reduce<Record<string, RuntimeValue[]>>(
      (accumulator, [name, array]) => {
        accumulator[name] = [...array.values];
        return accumulator;
      },
      {},
    );

    return { ...parentValues, ...localValues };
  }

  toTypedObject(): Record<string, VariableSnapshot> {
    const parentValues = this.parentScope ? this.parentScope.toTypedObject() : {};
    const localValues = Array.from(this.variables.entries()).reduce<Record<string, VariableSnapshot>>(
      (accumulator, [name, variable]) => {
        accumulator[name] = { ...variable };
        return accumulator;
      },
      {},
    );

    return { ...parentValues, ...localValues };
  }

  getType(name: string): CType {
    return this.get(name).type;
  }

  getArrayType(name: string): CType {
    return this.getArray(name).type;
  }
}
