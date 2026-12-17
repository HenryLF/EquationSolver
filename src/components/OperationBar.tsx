import { useState } from "preact/hooks";
import { errorKey, useT, type MessageKey } from "../i18n";
import {
  nextStep,
  parseOperation,
  type OperationKind,
} from "solver-math/equation";
import { MathError } from "solver-math/errors";
import { useSolver } from "../store";

const KINDS: readonly {
  kind: OperationKind;
  symbol: string;
  label: MessageKey;
}[] = [
  { kind: "add", symbol: "+", label: "op.add" },
  { kind: "sub", symbol: "−", label: "op.sub" },
  { kind: "mul", symbol: "×", label: "op.mul" },
  { kind: "div", symbol: "÷", label: "op.div" },
];

export default function OperationBar() {
  const t = useT();
  const steps = useSolver((s) => s.steps);
  const push = useSolver((s) => s.push);
  const [kind, setKind] = useState<OperationKind>("add");
  const [text, setText] = useState("");
  const [error, setError] = useState<MathError | null>(null);

  const equation = steps[steps.length - 1]?.equation;
  if (equation === undefined) return null;

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    try {
      const op = parseOperation(kind, text, equation.variable);
      push(nextStep(equation, op));
      setText("");
    } catch (err) {
      if (!(err instanceof MathError)) throw err;
      setError(err);
    }
  };

  return (
    <form class="opbar" onSubmit={submit}>
      <div class="opbar__row">
        <div class="toggle">
          {KINDS.map((k) => (
            <button
              key={k.kind}
              type="button"
              class={`toggle__button opbar__kind${
                k.kind === kind ? " toggle__button--active" : ""
              }`}
              aria-label={t(k.label)}
              aria-pressed={k.kind === kind}
              onClick={() => {
                setKind(k.kind);
                setError(null);
              }}
            >
              {k.symbol}
            </button>
          ))}
        </div>
        <input
          class="opbar__input"
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck={false}
          placeholder={t("op.placeholder")}
          value={text}
          onInput={(e) => {
            setText(e.currentTarget.value);
            setError(null);
          }}
        />
        <button class="button button--primary" type="submit">
          {t("op.apply")}
        </button>
      </div>
      {error && (
        <p class="error" role="alert">
          {t(errorKey(error.code), error.params)}
        </p>
      )}
    </form>
  );
}
