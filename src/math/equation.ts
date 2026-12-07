import { MathError } from "./errors";
import { equationTex, rawSideTex, shownTex } from "./format";
import { div, eq, frac, isZero, type Fraction } from "./fraction";
import {
  addLinear,
  isConstant,
  scaleLinear,
  subLinear,
  type Linear,
} from "./linear";
import { parseSide } from "./parser";

export interface Equation {
  readonly variable: string; // one letter
  readonly left: Linear;
  readonly right: Linear;
}

export type OperationKind = "add" | "sub" | "mul" | "div";

export interface Operation {
  readonly kind: OperationKind;
  readonly operand: Linear;
}

export interface Step {
  readonly op: Operation | null; // null only for the first step
  readonly shownTex: string | null; // the unsimplified line
  readonly equation: Equation; // the simplified result
}

export type Status =
  | { kind: "solved"; value: Fraction }
  | { kind: "identity" } // true for every value of the variable
  | { kind: "contradiction" } // no solution
  | { kind: "progress" };

export function createEquation(leftText: string, rightText: string): Equation {
  const left = parseSide(leftText);
  const right = parseSide(rightText);
  const variable = left.variable ?? right.variable;
  if (variable === null) throw new MathError("needVariable");
  if (right.variable !== null && right.variable !== variable) {
    throw new MathError("oneVariable");
  }
  return { variable, left: left.linear, right: right.linear };
}

export function parseOperation(
  kind: OperationKind,
  text: string,
  variable: string,
): Operation {
  const parsed = parseSide(text);
  if (parsed.variable !== null && parsed.variable !== variable) {
    throw new MathError("useVariable", { variable });
  }
  if (kind === "mul" || kind === "div") {
    if (!isConstant(parsed.linear)) throw new MathError("constantOnly");
    if (isZero(parsed.linear.b)) throw new MathError("zeroFactor");
  }
  return { kind, operand: parsed.linear };
}

export function applyOperation(equation: Equation, op: Operation): Equation {
  const apply = (side: Linear): Linear => {
    switch (op.kind) {
      case "add":
        return addLinear(side, op.operand);
      case "sub":
        return subLinear(side, op.operand);
      case "mul":
        return scaleLinear(side, op.operand.b);
      case "div":
        return scaleLinear(side, div(frac(1), op.operand.b));
    }
  };
  return {
    variable: equation.variable,
    left: apply(equation.left),
    right: apply(equation.right),
  };
}

export function firstStep(leftText: string, rightText: string): Step {
  const equation = createEquation(leftText, rightText);
  const typed = `${rawSideTex(leftText)} = ${rawSideTex(rightText)}`;
  const strip = (s: string): string => s.replace(/\s/g, "");
  return {
    op: null,
    shownTex: strip(typed) === strip(equationTex(equation)) ? null : typed,
    equation,
  };
}

export function nextStep(current: Equation, op: Operation): Step {
  return {
    op,
    shownTex: shownTex(current, op),
    equation: applyOperation(current, op),
  };
}

function isBareVariable(l: Linear): boolean {
  return eq(l.a, frac(1)) && isZero(l.b);
}

export function getStatus(equation: Equation): Status {
  const { left, right } = equation;
  if (isBareVariable(left) && isConstant(right)) {
    return { kind: "solved", value: right.b };
  }
  if (isBareVariable(right) && isConstant(left)) {
    return { kind: "solved", value: left.b };
  }
  if (eq(left.a, right.a)) {
    return { kind: eq(left.b, right.b) ? "identity" : "contradiction" };
  }
  return { kind: "progress" };
}
