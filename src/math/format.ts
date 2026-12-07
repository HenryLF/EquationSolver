import type { Equation, Operation } from "./equation";
import { abs, isInteger, isNegative, isZero, type Fraction } from "./fraction";
import type { Linear } from "./linear";
import { normalizeInput } from "./parser";

export function fractionTex(f: Fraction): string {
  if (isInteger(f)) return String(f.n);
  return `${isNegative(f) ? "-" : ""}\\frac{${Math.abs(f.n)}}{${f.d}}`;
}

export function fractionText(f: Fraction): string {
  return isInteger(f) ? String(f.n) : `${f.n}/${f.d}`;
}

function formatLinear(
  l: Linear,
  variable: string,
  format: (f: Fraction) => string,
): string {
  if (isZero(l.a)) return format(l.b);
  let result: string;
  if (l.a.n === 1 && l.a.d === 1) result = variable;
  else if (l.a.n === -1 && l.a.d === 1) result = `-${variable}`;
  else result = format(l.a) + variable;
  if (isZero(l.b)) return result;
  return isNegative(l.b)
    ? `${result} - ${format(abs(l.b))}`
    : `${result} + ${format(l.b)}`;
}

export function linearTex(l: Linear, variable: string): string {
  return formatLinear(l, variable, fractionTex);
}

export function equationTex(eq: Equation): string {
  return `${linearTex(eq.left, eq.variable)} = ${linearTex(eq.right, eq.variable)}`;
}

export function equationText(eq: Equation): string {
  const left = formatLinear(eq.left, eq.variable, fractionText);
  const right = formatLinear(eq.right, eq.variable, fractionText);
  return `${left} = ${right}`;
}

function hasTwoTerms(l: Linear): boolean {
  return !isZero(l.a) && !isZero(l.b);
}

function paren(tex: string): string {
  return `\\left(${tex}\\right)`;
}

function operandTex(op: Operation, variable: string): string {
  const tex = linearTex(op.operand, variable);
  return hasTwoTerms(op.operand) || tex.startsWith("-") ? paren(tex) : tex;
}

export function operationTex(op: Operation, variable: string): string {
  const p = operandTex(op, variable);
  switch (op.kind) {
    case "add":
      return `+ ${p}`;
    case "sub":
      return `- ${p}`;
    case "mul":
      return `\\times ${p}`;
    case "div":
      return `\\div ${p}`;
  }
}

export function shownTex(eq: Equation, op: Operation): string {
  const p = operandTex(op, eq.variable);
  const side = (l: Linear): string => {
    const s = linearTex(l, eq.variable);
    switch (op.kind) {
      case "add":
        return `${s} + ${p}`;
      case "sub":
        return `${s} - ${p}`;
      case "mul":
        return `${hasTwoTerms(l) ? paren(s) : s} \\times ${p}`;
      case "div":
        return `\\frac{${s}}{${fractionTex(op.operand.b)}}`;
    }
  };
  return `${side(eq.left)} = ${side(eq.right)}`;
}

export function rawSideTex(text: string): string {
  return normalizeInput(text).trim().replaceAll("*", " \\cdot ");
}
