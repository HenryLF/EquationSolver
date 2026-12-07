# AGENT.md — Equation Solver

This file is the full specification of the app. Follow it exactly. When it conflicts with `CLAUDE.md`, this file wins.

## 1. What we are building

A single-page website that teaches how to solve a first-degree (linear) equation in one variable, such as `3(x - 1) = 2x + 5`.

1. The user types an equation.
2. The app displays the equation and a **drawing** of it, where the variable is replaced by an object (a box) and numbers are replaced by small weights.
3. The user applies an operation (add, subtract, multiply, divide) to **both sides** at once. The equation and the drawing update immediately.
4. Every step is kept in a **history**. The user can go back to an earlier step.
5. The interface is in French or English. The language is detected from the browser and can be switched by hand.

The app never solves the equation for the user. It only applies the operations the user chooses.

## 2. Stack and rules

- Runtime and bundler: **Bun**. UI: **Preact 11**. State: **zustand 5**. Math rendering: **KaTeX**. Language: TypeScript.
- All of these are already installed. **Do not add any other dependency.**
- There is no server file and there must not be one. Bun serves `src/index.html` directly.
- All source code lives in `src/`.
- Styling is plain CSS in `src/index.css`. No Tailwind, no CSS-in-JS.
- The UI is available in **English and French** (section 10). Components contain no hard-coded user-visible text: every string comes from the dictionaries.

Commands:

| Command | Purpose |
| --- | --- |
| `bun run dev` | Dev server with hot reload on `http://localhost:3000`. It never exits, so do not run it to verify your work. |
| `bun run build` | Production build into `dist/`. Use this to check that everything bundles. |
| `bun test` | Runs the unit tests. |

Things that are already set up and must not be undone:

- `tsconfig.json` maps `react` and `react-dom` to `preact/compat` through `paths`. zustand imports `react`, and this mapping is what makes it work with Preact. Import zustand normally: `import { create } from "zustand"`.
- `tsconfig.json` sets `jsxImportSource` to `preact`, so JSX needs no import.
- `global.d.ts` declares `*.css` modules.

TypeScript settings that will cause errors if ignored:

- `verbatimModuleSyntax`: import types with `import type { X }` or `import { type X }`.
- `noUncheckedIndexedAccess`: `array[i]` has type `T | undefined`. Check it before use.
- `strict` is on. Do not use `any`.

Code conventions (match the existing code):

- One component per file in `src/components/`, as a default export, file named after the component.
- Use Preact hooks from `preact/hooks`.
- For text inputs, read the value in `onInput` (not `onChange` or `onKeyUp`): `onInput={(e) => setText(e.currentTarget.value)}`.
- CSS class names follow `block__element--modifier`.

## 3. Current state of the repository

| File | State | What to do |
| --- | --- | --- |
| `src/index.html` | Done | Keep. |
| `src/index.tsx` | Prototype with two inputs | Replace its content: it must only import the CSS and render `<App />`. |
| `src/index.css` | Placeholder (red background) | Rewrite. |
| `src/components/KaTeX.tsx` | Working | Keep, with the two changes in section 9. |
| `src/components/EqSelector.tsx` | Broken draft | Delete. `EquationForm.tsx` replaces it. |

## 4. Target file layout

```
src/
  index.html
  index.tsx
  index.css
  store.ts                    zustand store
  i18n.ts                     dictionaries, language detection, translation hook
  math/
    errors.ts                 MathError and its codes
    fraction.ts               exact rational numbers
    linear.ts                 the type "a·x + b" and its arithmetic
    parser.ts                 text -> Linear
    equation.ts               Equation, Operation, steps, status
    format.ts                 everything that produces TeX or plain text
    tokens.ts                 Linear -> list of objects to draw
    *.test.ts                 unit tests, next to the file they test
  components/
    App.tsx
    LanguageSwitch.tsx        EN / FR buttons
    EquationForm.tsx          the two inputs used to enter the equation
    KaTeX.tsx
    StatusBanner.tsx
    Drawing.tsx               mode toggle, legend, picks one of the two drawings
    ScaleDrawing.tsx
    PanelsDrawing.tsx
    TokenView.tsx             draws one object
    OperationBar.tsx
    History.tsx
```

Everything in `src/math/` is pure TypeScript: no Preact, no DOM, no store imports.

## 5. Math core

### 5.0 `errors.ts`

The math core never produces user-visible text, because the text depends on the language. It throws an error that carries a **code**. The UI turns the code into a message (section 10).

```ts
export type MathErrorCode =
  | "emptyExpression" | "invalidExpression" | "unexpectedChar"
  | "numberTooLong" | "numberTooLarge" | "divisionByZero"
  | "notFirstDegree" | "divideByVariable" | "oneVariable"
  | "needVariable" | "useVariable" | "constantOnly" | "zeroFactor";

export class MathError extends Error {
  constructor(
    readonly code: MathErrorCode,
    readonly params: Record<string, string> = {},
  ) {
    super(code);
  }
}
```

Every error thrown by `src/math/` is a `MathError`. Below, `MathError("code")` means `new MathError("code")`.

### 5.1 `fraction.ts`

All numbers are exact fractions. Never use floating-point arithmetic for equation values.

```ts
export interface Fraction {
  readonly n: number; // numerator, an integer, carries the sign
  readonly d: number; // denominator, an integer, always > 0
}
```

A `Fraction` is always reduced (`gcd(|n|, d) === 1`) and zero is always `{ n: 0, d: 1 }`.

Export these functions:

- `frac(n: number, d = 1): Fraction` — the only way to create a fraction. It normalizes the sign, reduces, throws `MathError("divisionByZero")` if `d === 0`, and throws `MathError("numberTooLarge")` if `n` or `d` is not a safe integer (`Number.isSafeInteger`).
- `add`, `sub`, `mul`, `div` — each takes two fractions and returns one. `div` throws `MathError("divisionByZero")` when the divisor is zero.
- `neg(f)`, `abs(f)`.
- `eq(a, b): boolean`, `isZero(f)`, `isNegative(f)`, `isInteger(f)` (true when `d === 1`).

### 5.2 `linear.ts`

```ts
export interface Linear {
  readonly a: Fraction; // coefficient of the variable
  readonly b: Fraction; // constant
}
```

A `Linear` means `a·x + b`. One side of an equation is one `Linear`. Sides are therefore always stored simplified.

Export: `constant(f: Fraction): Linear`, `variable(): Linear` (which is `1·x + 0`), `addLinear`, `subLinear`, `scaleLinear(l, k: Fraction)` (multiplies `a` and `b` by `k`), `isConstant(l)` (true when `a` is zero).

### 5.3 `parser.ts`

```ts
export function normalizeInput(text: string): string;
export function parseSide(text: string): { linear: Linear; variable: string | null };
```

`parseSide` parses **one side** of an equation (or the operand of an operation) and returns its simplified value. `variable` is the letter used, or `null` if the text contains no letter. Every failure throws a `MathError` (section 5.0).

`normalizeInput` replaces characters so that users can type naturally:

| Typed | Becomes |
| --- | --- |
| `×` or `·` | `*` |
| `÷` or `:` | `/` |
| `−` (U+2212) | `-` |
| `,` | `.` |

Tokens, after normalization. Whitespace between tokens is skipped.

- `NUMBER`: digits with an optional decimal part, such as `12`, `0.5`, `1.25`. Convert it to an exact fraction (`1.25` becomes `125/100`, reduced to `5/4`). More than 9 digits in total throws `MathError("numberTooLong")`.
- `VAR`: one letter, `a`–`z` or `A`–`Z`.
- `+`, `-`, `*`, `/`, `(`, `)`.
- Any other character throws `MathError("unexpectedChar", { char })`. This includes `=`.

Grammar:

```
expr    := term (("+" | "-") term)*
term    := unary (("*" | "/") unary | implicit)*
implicit:= unary        only when the next token is VAR or "("
unary   := ("-" | "+") unary | primary
primary := NUMBER | VAR | "(" expr ")"
```

Implicit multiplication is what makes `2x`, `2(x + 1)` and `(x + 1)(3)` work. It applies only when the next token is a `VAR` or `(`. `x2` and `2 3` are errors.

`*`, `/` and implicit multiplication have the same precedence and associate left to right, so `1/2x` means `(1/2)·x`.

Do not build a syntax tree. Each grammar function returns a `Linear` directly:

- `p + q` and `p - q`: use `addLinear` and `subLinear`.
- `p * q`: if both contain the variable, throw `MathError("notFirstDegree")`. Otherwise scale the one that contains the variable by the constant.
- `p / q`: if `q` contains the variable, throw `MathError("divideByVariable")`. If `q` is zero, throw `MathError("divisionByZero")`. Otherwise scale `p` by `1/q`.

Other errors:

- Empty or whitespace-only text: `MathError("emptyExpression")`.
- Two different letters in the same text: `MathError("oneVariable")`. Letters are case-sensitive.
- Missing `)`, leftover tokens, or an operator with nothing after it: `MathError("invalidExpression")`.

### 5.4 `equation.ts`

```ts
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
  readonly op: Operation | null;    // null only for the first step
  readonly shownTex: string | null; // the unsimplified line, see section 6
  readonly equation: Equation;      // the simplified result
}

export type Status =
  | { kind: "solved"; value: Fraction }
  | { kind: "identity" }      // true for every value of the variable
  | { kind: "contradiction" } // no solution
  | { kind: "progress" };
```

Functions:

- `createEquation(leftText, rightText): Equation` — parses both sides with `parseSide`.
  - Neither side contains a letter: `MathError("needVariable")`.
  - The two sides use different letters: `MathError("oneVariable")`.
- `parseOperation(kind, text, variable): Operation` — parses the operand with `parseSide`.
  - The operand uses a letter other than `variable`: `MathError("useVariable", { variable })`.
  - For `add` and `sub`, any linear operand is valid: `3`, `2x`, `2x + 1`. This is how the user moves variable terms from one side to the other.
  - For `mul` and `div`, the operand must be a constant. If it contains the variable: `MathError("constantOnly")`. If it is zero: `MathError("zeroFactor")`.
- `applyOperation(eq, op): Equation` — applies the operation to **both** sides and returns a new equation.
- `firstStep(leftText, rightText): Step` — calls `createEquation`. `op` is `null`. `shownTex` follows section 6.3.
- `nextStep(current: Equation, op: Operation): Step` — `equation` is `applyOperation(current, op)` and `shownTex` is `shownTex(current, op)` from section 6.2.
- `getStatus(eq): Status`, checked in this order:
  1. `left` is exactly `1·x + 0` and `right` is a constant: solved, value is `right.b`.
  2. `right` is exactly `1·x + 0` and `left` is a constant: solved, value is `left.b`.
  3. `left.a` equals `right.a`: identity if `left.b` equals `right.b`, otherwise contradiction.
  4. Otherwise: progress.

## 6. Formatting (`format.ts`)

All TeX strings are produced here. Components never build TeX themselves.

### 6.1 Basic formatters

`fractionTex(f)`: an integer gives `3` or `-3`. Otherwise `\frac{3}{2}` or `-\frac{3}{2}` (the minus sign goes in front of `\frac`).

`fractionText(f)`: plain text, `3`, `-3`, `3/2`, `-3/2`.

`linearTex(l, variable)`:

| `a` | `b` | Result |
| --- | --- | --- |
| 2 | 3 | `2x + 3` |
| 3 | -3 | `3x - 3` |
| 1 | 0 | `x` |
| -1 | 4 | `-x + 4` |
| 1/2 | -1 | `\frac{1}{2}x - 1` |
| -3/2 | 0 | `-\frac{3}{2}x` |
| 0 | 7 | `7` |
| 0 | -5/3 | `-\frac{5}{3}` |
| 0 | 0 | `0` |

Rules behind the table: a coefficient of `1` or `-1` is not written. A zero variable term is omitted. A zero constant is omitted unless the variable term is also zero. A negative constant after a variable term is written ` - ` followed by its absolute value.

`equationTex(eq)`: `linearTex(left) + " = " + linearTex(right)`.

`equationText(eq)`: the same in plain text, using `fractionText` (for example `1/2x - 1 = 3`). Used for accessibility labels.

### 6.2 Operations

Let `P` be the operand written with `linearTex`, wrapped in `\left(` and `\right)` when it has two terms **or** starts with a minus sign.

`operationTex(op, variable)` is the short label shown in the history:

| Kind | Result | Example |
| --- | --- | --- |
| add | `+ P` | `+ 3` |
| sub | `- P` | `- 2x`, `- \left(2x + 1\right)` |
| mul | `\times P` | `\times 2`, `\times \left(-1\right)` |
| div | `\div P` | `\div \frac{1}{2}` |

`shownTex(eq, op)` is the unsimplified line: the operation written out on both sides, before simplifying. Build each side as follows, where `S` is `linearTex` of that side, then join the two sides with ` = `.

| Kind | One side |
| --- | --- |
| add | `S + P` |
| sub | `S - P` |
| mul | `S \times P`, with `S` wrapped in `\left(` `\right)` if it has two terms |
| div | `\frac{S}{K}`, where `K` is `fractionTex` of the operand |

Examples:

| Equation | Operation | `shownTex` |
| --- | --- | --- |
| `2x + 3 = 7` | sub `3` | `2x + 3 - 3 = 7 - 3` |
| `3x - 3 = 2x + 5` | sub `2x` | `3x - 3 - 2x = 2x + 5 - 2x` |
| `2x = 4` | div `2` | `\frac{2x}{2} = \frac{4}{2}` |
| `\frac{1}{2}x + 1 = 4` | mul `2` | `\left(\frac{1}{2}x + 1\right) \times 2 = 4 \times 2` |
| `3 = -x` | mul `-1` | `3 \times \left(-1\right) = -x \times \left(-1\right)` |

### 6.3 The equation as typed

`rawSideTex(text)`: `normalizeInput(text)`, trimmed, with every `*` replaced by ` \cdot `.

The first step's `shownTex` is `rawSideTex(leftText) + " = " + rawSideTex(rightText)`. Set it to `null` when it equals `equationTex(equation)` once all whitespace is removed from both strings. So typing `3(x - 1)` and `2x + 5` shows the typed line and then `3x - 3 = 2x + 5`, while typing `2x+3` and `7` shows only `2x + 3 = 7`.

## 7. Store (`store.ts`)

```ts
import { create } from "zustand";

export type DrawingMode = "scale" | "panels";

interface SolverState {
  steps: Step[];             // empty until an equation is entered
  drawingMode: DrawingMode;  // starts as "scale"
  lang: Lang;                // starts as detectLang(), see section 10
  start: (step: Step) => void;         // steps = [step]
  push: (step: Step) => void;          // append
  undo: () => void;                    // remove the last step, never the first one
  goTo: (index: number) => void;       // keep steps 0..index, drop the rest
  reset: () => void;                   // steps = []
  setDrawingMode: (mode: DrawingMode) => void;
  setLang: (lang: Lang) => void;       // also saves the choice, see section 10
}

export const useSolver = create<SolverState>()((set) => ({ /* ... */ }));
```

Rules:

- The current equation is always the `equation` of the **last** step.
- The store does no parsing and never throws. Components build a `Step` with `firstStep` or `nextStep` inside a `try`/`catch`, show the error message if it fails, and call the store only on success.
- `goTo` ignores an index that is out of range. `reset` does not change `drawingMode` or `lang`.
- Never mutate `steps`. Always set a new array.
- In components, select **one value per call**: `const steps = useSolver((s) => s.steps)`. Do not return a new object or array from a selector (`useSolver((s) => ({ ... }))`): with zustand 5 this re-renders forever.

## 8. Drawing

### 8.1 Tokens (`tokens.ts`)

The drawing is a list of objects ("tokens") for each side. This function is pure and unit-tested.

```ts
export interface Token {
  readonly kind: "var" | "unit"; // a box for the variable, a weight for 1
  readonly negative: boolean;
  readonly fill: Fraction;       // 0 < fill <= 1. 1 means a whole object.
  readonly badge: string | null; // for example "×25", otherwise null
}

export const MAX_TOKENS = 12;
export function sideTokens(side: Linear): Token[];
```

`sideTokens` returns the tokens for `side.a` (kind `var`) followed by the tokens for `side.b` (kind `unit`). For each quantity `q`:

1. If `q` is zero, it produces no token.
2. `negative` is true when `q < 0`. Let `m = |q|`, `whole = floor(m)` and `rest = m - whole`.
3. If `whole <= MAX_TOKENS`: produce `whole` tokens with `fill` 1, then, if `rest` is not zero, one more token with `fill = rest`. All have `badge: null`.
4. If `whole > MAX_TOKENS`: produce a single token with `fill` 1 and `badge: "×" + fractionText(m)`.

Examples:

| Side | Tokens |
| --- | --- |
| `2x + 3` | 2 whole boxes, 3 whole weights |
| `-x` | 1 negative box |
| `\frac{1}{2}x` | 1 box with fill 1/2 |
| `-\frac{5}{2}` | 2 negative whole weights, 1 negative weight with fill 1/2 |
| `25` | 1 weight with badge `×25` |
| `0` | no token |

### 8.2 One token (`TokenView.tsx`)

Props: `token: Token`, `variable: string`. Each token is a small inline SVG.

- **Box** (kind `var`): a 40×40 rounded square, amber fill, dark outline, with the variable letter centered inside.
- **Weight** (kind `unit`): a 24×24 circle, blue fill, dark outline.
- **Negative**: the same shape with a white fill, a red dashed outline, and red content. A negative box shows `−x` (with the real letter). A negative weight shows `−`.
- **Partial** (`fill` below 1): draw the shape twice, stacked. Underneath, a "ghost": outline only, light grey, no fill. On top, the normal shape inside a wrapper with `overflow: hidden` and `width: <fill as a percentage>`, so only the left part is visible. Under the token, a small caption with `fractionText(fill)`, such as `1/2`.
- **Badge**: when `badge` is not null, show it as small text next to the shape.

### 8.3 The two modes

`Drawing.tsx` reads the current equation and `drawingMode` from the store, computes `sideTokens` for both sides, and renders:

1. A toggle with two buttons, labelled `drawing.scale` and `drawing.panels`. The active one has `aria-pressed="true"`. Clicking calls `setDrawingMode`.
2. `ScaleDrawing` or `PanelsDrawing`. Both take the props `left: Token[]`, `right: Token[]`, `variable: string`.
3. A legend: a box `= x` (with the real letter), a weight `= 1`, a dashed red shape `=` followed by `drawing.negative`.

The wrapper around the drawing has `role="img"` and `aria-label={equationText(equation)}`.

Both drawings are built with HTML and CSS (flexbox). Only the tokens are SVG.

**`ScaleDrawing`**: a balance scale. Because both sides are always equal, the scale is always level and never tilts.

- Two pans side by side, same width. Each pan is a flex container in which tokens wrap and sit on the bottom edge. The bottom edge of each pan is a thick dark rounded line (the plate).
- Under both pans, one horizontal bar spanning the full width (the beam).
- Under the middle of the beam, a triangle (the stand).

**`PanelsDrawing`**: two bordered, rounded boxes side by side with a large `=` between them. Tokens wrap inside each box.

In both modes, a side with no token shows a muted `0`.

The drawing is derived from the current equation on every render, so it updates as soon as an operation is applied, undone, or a step is selected. Do not keep drawing data in state.

## 9. Components

### `KaTeX.tsx` (exists)

Keep the default export and its `tex` and `options` props. Make two changes:

1. Call KaTeX with `{ throwOnError: false, ...options }`, so invalid TeX never crashes the app.
2. Pass the remaining props (such as `class`) to the `<span>`.

### `App.tsx`

- Always render a header with the title (`app.title`) and `LanguageSwitch`.
- In an effect that depends on `lang`, set `document.documentElement.lang = lang` and `document.title = t("app.title")`.
- No steps in the store: render `EquationForm` under the header.
- Otherwise render, in this order: the current equation in large type (`KaTeX` with `equationTex`), `StatusBanner`, `Drawing`, `OperationBar`, `History`.

In this section, a name such as `form.start` is a key of the dictionaries in section 10. Render it with `t("form.start")`.

### `LanguageSwitch.tsx`

Two buttons, `EN` and `FR`, inside an element with `aria-label={t("lang.label")}`. The active one has `aria-pressed="true"`. Clicking calls `setLang`. The texts `EN` and `FR` are not translated.

### `EquationForm.tsx`

- Two text inputs, left side and right side, with `=` between them, and a `form.start` button, all inside a `<form>`. Pressing Enter submits. Call `preventDefault()` on submit.
- Placeholders: `2x + 3` and `7` (not translated). `aria-label`s: `form.left` and `form.right`.
- Under the inputs, a live preview: `KaTeX` with `rawSideTex(left) + " = " + rawSideTex(right)`. Show it only when at least one input is not empty.
- On submit: call `firstStep(left, right)` in a `try`/`catch`. On success call `start(step)`. On a `MathError`, keep it in component state and show `t(errorKey(error.code), error.params)` (section 10) under the form in an element with `role="alert"`. Clear the error when the user types.

### `StatusBanner.tsx`

Uses `getStatus` on the current equation.

| Status | Text |
| --- | --- |
| solved | `status.solved` followed by `KaTeX` with `<variable> = <fractionTex(value)>` |
| identity | `status.identity`, with the parameter `variable` |
| contradiction | `status.contradiction` |
| progress | Render nothing. |

Operations stay available whatever the status.

### `OperationBar.tsx`

- Four buttons to choose the kind: `+`, `−`, `×`, `÷`. Exactly one is selected (`aria-pressed="true"`). `+` is selected at first. Their `aria-label`s are `op.add`, `op.sub`, `op.mul`, `op.div`.
- A text input for the operand, placeholder `op.placeholder`.
- An `op.apply` button. The buttons and the input are inside a `<form>`, so Enter applies. The four kind buttons need `type="button"`.
- On submit: `parseOperation(kind, text, variable)` then `nextStep(currentEquation, op)`, in a `try`/`catch`. On success call `push(step)` and empty the input. On a `MathError`, keep it in component state and show `t(errorKey(error.code), error.params)` with `role="alert"`. Clear the error when the user types or changes the kind.

### `History.tsx`

A heading `history.title`, then an ordered list with one item per step, oldest first. Each item shows, top to bottom:

1. For steps after the first: the operation label, `KaTeX` with `operationTex(op, variable)`.
2. If `shownTex` is not null: the unsimplified line, in class `history__shown`. It must be visibly **smaller and lighter** than the result line.
3. The result line: `KaTeX` with `equationTex(equation)`, inside a `<button>`.

The last item is the current step. It has the modifier class `history__step--current`.

Going back:

Confirmation is asked only when the user goes back **several steps at once**. Going back a single step never asks.

- Clicking the result line of the **current** step does nothing.
- Clicking the result line of the step **just before** the current one goes back one step: call `goTo(index)` directly, without confirmation.
- Clicking the result line of **any earlier** step would delete two or more steps: ask first with `window.confirm(t("history.confirmGoTo", { n }))`, where `n` is the number of steps after the clicked one (so `n` is at least 2). If confirmed, call `goTo(index)`.
- A `history.undo` button removes the last step, without confirmation. It is disabled when there is only one step.
- A `history.new` button calls `reset()`, which brings back the form. If there is more than one step, ask first with `window.confirm(t("history.confirmReset"))`.

## 10. Internationalization (`i18n.ts`)

The site is in English and French. Do not use an i18n library.

### 10.1 API

```ts
export type Lang = "en" | "fr";
export const LANG_STORAGE_KEY = "solver.lang";

export function pickLang(languages: readonly string[]): Lang;
export function detectLang(): Lang;
export function translate(lang: Lang, key: MessageKey, params?: Record<string, string | number>): string;
export function useT(): (key: MessageKey, params?: Record<string, string | number>) => string;
export function errorKey(code: MathErrorCode): MessageKey; // "error." + code
```

- The dictionaries are two objects, `en` and `fr`. `MessageKey` is `keyof typeof en`, and `fr` is typed `Record<MessageKey, string>`, so a missing French key is a type error.
- `translate` looks up the key in the dictionary of `lang` and replaces each `{name}` with `params.name`.
- `useT` reads `lang` from the store (`useSolver((s) => s.lang)`) and returns a function bound to it. Every component gets its text with `const t = useT()`.
- To display a `MathError`: `t(errorKey(error.code), error.params)`. Components keep the **error object** in state, not the translated string, so the message changes when the language changes.

### 10.2 Language detection

`pickLang(languages)` is pure and unit-tested. It walks the list in order, lower-cases each entry, and returns `"fr"` for the first entry starting with `fr`, or `"en"` for the first entry starting with `en`, whichever comes first. If no entry matches, it returns `"en"`.

`detectLang()`, in this order:

1. If `localStorage.getItem(LANG_STORAGE_KEY)` is `"en"` or `"fr"`, return it.
2. Otherwise return `pickLang(navigator.languages)`. If `navigator.languages` is missing or empty, use `[navigator.language]`.

`setLang` in the store updates `lang` and calls `localStorage.setItem(LANG_STORAGE_KEY, lang)`. Wrap every `localStorage` access in `try`/`catch` and ignore failures (private browsing can throw).

The language is the only thing saved in `localStorage`.

### 10.3 What is translated

- All interface text, including `aria-label`s, confirmation dialogs and error messages.
- Not translated: the equations, the placeholders `2x + 3` and `7`, and the `EN` / `FR` buttons.
- Numbers are displayed as fractions in both languages, so there is no decimal separator to localize. Input accepts both `1.5` and `1,5` in both languages.

### 10.4 Dictionaries

Use these texts exactly. French puts a space before `:` and `?`. Write it as a non-breaking space (` `) in the code.

| Key | English | French |
| --- | --- | --- |
| `app.title` | Equation Solver | Résolveur d'équations |
| `lang.label` | Language | Langue |
| `form.left` | Left side | Membre de gauche |
| `form.right` | Right side | Membre de droite |
| `form.start` | Start | Commencer |
| `status.solved` | Solved: | Résolu : |
| `status.identity` | Always true: every value of {variable} is a solution. | Toujours vrai : toute valeur de {variable} est solution. |
| `status.contradiction` | Never true: this equation has no solution. | Jamais vrai : cette équation n'a pas de solution. |
| `drawing.scale` | Scale | Balance |
| `drawing.panels` | Panels | Panneaux |
| `drawing.negative` | negative | négatif |
| `op.add` | Add | Additionner |
| `op.sub` | Subtract | Soustraire |
| `op.mul` | Multiply | Multiplier |
| `op.div` | Divide | Diviser |
| `op.placeholder` | 3 or 2x | 3 ou 2x |
| `op.apply` | Apply to both sides | Appliquer aux deux membres |
| `history.title` | History | Historique |
| `history.undo` | Undo | Annuler |
| `history.new` | New equation | Nouvelle équation |
| `history.confirmGoTo` | Go back to this step? The {n} later steps will be deleted. | Revenir à cette étape ? Les {n} étapes suivantes seront supprimées. |
| `history.confirmReset` | Start over? The history will be deleted. | Recommencer ? L'historique sera supprimé. |
| `error.emptyExpression` | Empty expression | Expression vide |
| `error.invalidExpression` | Invalid expression | Expression invalide |
| `error.unexpectedChar` | Unexpected character "{char}" | Caractère inattendu « {char} » |
| `error.numberTooLong` | Number too long | Nombre trop long |
| `error.numberTooLarge` | Number too large | Nombre trop grand |
| `error.divisionByZero` | Division by zero | Division par zéro |
| `error.notFirstDegree` | This is not a first-degree equation | Ce n'est pas une équation du premier degré |
| `error.divideByVariable` | Cannot divide by the variable | Impossible de diviser par l'inconnue |
| `error.oneVariable` | Use only one variable | Utilisez une seule inconnue |
| `error.needVariable` | The equation must contain a variable | L'équation doit contenir une inconnue |
| `error.useVariable` | Use the variable "{variable}" | Utilisez l'inconnue « {variable} » |
| `error.constantOnly` | You can only multiply or divide by a number | On ne peut multiplier ou diviser que par un nombre |
| `error.zeroFactor` | Cannot multiply or divide by 0 | Impossible de multiplier ou de diviser par 0 |

## 11. Styling

Rewrite `src/index.css`. Remove the red background. Requirements:

- A centered column, at most about 900px wide, readable on a phone (the drawing sides wrap, nothing overflows horizontally).
- The current equation is the largest text on the page.
- `history__shown` is smaller and lighter than the result line under it.
- Selected toggle buttons and the current history step are clearly highlighted.
- Error messages are red.

## 12. Tests

Write tests with `bun:test`, next to the file they test. At minimum, cover the cases below. All values are exact fractions.

Parsing (`a` and `b` of the result):

| Text | `a` | `b` |
| --- | --- | --- |
| `2x + 3` | 2 | 3 |
| `3(x - 1)` | 3 | -3 |
| `x/2 + 1` | 1/2 | 1 |
| `1.5x` | 3/2 | 0 |
| `1,5` | 0 | 3/2 |
| `-(x - 4)` | -1 | 4 |
| `2x - x` | 1 | 0 |
| `1/2x` | 1/2 | 0 |
| `2 × 3 − 1` | 0 | 5 |

Parsing errors (must throw `MathError`; also check the `code` for a few of them): empty string, `x*x`, `xx`, `1/x`, `2x + y`, `1/0`, `(x + 1`, `2 +`, `x2`, `2 = 3`, `2 $ 3`.

`createEquation` errors: `3` and `3` (no variable), `x` and `y`.

Full solving sequences (check the equation after each step and the final status):

| Start | Operations | Result |
| --- | --- | --- |
| `2x + 3 = 7` | sub `3`, div `2` | `2x = 4`, then `x = 2`. Solved, value 2. |
| `3(x - 1) = 2x + 5` | sub `2x`, add `3` | Starts as `3x - 3 = 2x + 5`, then `x - 3 = 5`, then `x = 8`. Solved, value 8. |
| `x/2 + 1 = 4` | mul `2`, sub `2` | `x + 2 = 8`, then `x = 6`. Solved, value 6. |
| `5 = 2 - x` | sub `2`, mul `-1` | `3 = -x`, then `-3 = x`. Solved, value -3. |
| `0.5x = 1,5` | div `1/2` | `x = 3`. Solved, value 3. |

Status: `x + 1 = x + 2` is a contradiction. `2(x + 1) = 2x + 2` is an identity. `x = x` is an identity. `2x = 4` is progress.

`parseOperation` errors: mul by `x`, div by `0`, mul by `0`, add `y` when the variable is `x`.

Formatting: every row of the tables in sections 6.1 and 6.2.

Tokens: every row of the table in section 8.1.

Language (`src/i18n.test.ts`):

| `pickLang` input | Result |
| --- | --- |
| `["fr-FR", "en"]` | `fr` |
| `["en-US", "fr"]` | `en` |
| `["de", "FR-ca", "en"]` | `fr` |
| `["de", "es"]` | `en` |
| `[]` | `en` |

Also check that `translate("fr", "error.useVariable", { variable: "x" })` contains `x` and no `{`.

## 13. Order of work

1. `errors.ts`, `fraction.ts`, `linear.ts`, `parser.ts` and their tests.
2. `equation.ts`, `format.ts`, `tokens.ts` and their tests.
3. `i18n.ts` and its test, then `store.ts`.
4. `KaTeX.tsx` changes, `App.tsx`, `LanguageSwitch.tsx`, `EquationForm.tsx`, `index.tsx`. Delete `EqSelector.tsx`.
5. `OperationBar.tsx`, `History.tsx`, `StatusBanner.tsx`.
6. `TokenView.tsx`, `PanelsDrawing.tsx`, `ScaleDrawing.tsx`, `Drawing.tsx`.
7. `index.css`.

The work is done when `bun test` passes, `bun run build` succeeds with no error, and every behavior in sections 5 to 10 is implemented.

## 14. Out of scope

Do not build any of these:

- Solving the equation automatically, or hints.
- Equations of degree 2 or more, several variables, inequalities.
- Redo, URLs or routing, saving anything other than the language to `localStorage`.
- Languages other than English and French, or an i18n library.
- Animations in the drawing.
- A backend or a server file.
- Extra dependencies.
