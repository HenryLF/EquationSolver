import { useState } from "preact/hooks";
import { errorKey, useT } from "../i18n";
import { firstStep } from "../math/equation";
import { MathError } from "../math/errors";
import { rawSideTex } from "../math/format";
import { randomEquation } from "../math/random";
import { useSolver } from "../store";
import KaTeX from "./KaTeX";

export default function EquationForm() {
  const t = useT();
  const start = useSolver((s) => s.start);
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const [error, setError] = useState<MathError | null>(null);

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    try {
      start(firstStep(left, right));
    } catch (err) {
      if (!(err instanceof MathError)) throw err;
      setError(err);
    }
  };

  const startRandom = () => {
    const r = randomEquation();
    start(firstStep(r.left, r.right));
  };

  return (
    <form class="form" onSubmit={submit}>
      <div class="form__row">
        <input
          class="form__input"
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck={false}
          placeholder="2x + 3"
          aria-label={t("form.left")}
          value={left}
          onInput={(e) => {
            setLeft(e.currentTarget.value);
            setError(null);
          }}
        />
        <span class="form__equals">=</span>
        <input
          class="form__input"
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck={false}
          placeholder="7"
          aria-label={t("form.right")}
          value={right}
          onInput={(e) => {
            setRight(e.currentTarget.value);
            setError(null);
          }}
        />
        <button class="button button--primary" type="submit">
          {t("form.start")}
        </button>
      </div>
      <div class="form__random">
        <button class="button" type="button" onClick={startRandom}>
          {t("form.random")}
        </button>
      </div>
      {(left.trim() !== "" || right.trim() !== "") && (
        <KaTeX
          class="form__preview"
          tex={`${rawSideTex(left)} = ${rawSideTex(right)}`}
        />
      )}
      {error && (
        <p class="error" role="alert">
          {t(errorKey(error.code), error.params)}
        </p>
      )}
    </form>
  );
}
