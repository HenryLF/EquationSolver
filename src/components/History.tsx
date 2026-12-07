import { useT } from "../i18n";
import { equationTex, operationTex } from "../math/format";
import { useSolver } from "../store";
import KaTeX from "./KaTeX";

export default function History() {
  const t = useT();
  const steps = useSolver((s) => s.steps);
  const goTo = useSolver((s) => s.goTo);
  const undo = useSolver((s) => s.undo);
  const reset = useSolver((s) => s.reset);
  const last = steps.length - 1;

  const select = (index: number) => {
    const n = last - index; // steps that would be deleted
    if (n <= 0) return;
    if (n === 1 || window.confirm(t("history.confirmGoTo", { n }))) {
      goTo(index);
    }
  };

  const startOver = () => {
    if (steps.length <= 1 || window.confirm(t("history.confirmReset"))) {
      reset();
    }
  };

  return (
    <section class="history">
      <div class="history__header">
        <h2 class="history__title">{t("history.title")}</h2>
        <div class="history__actions">
          <button
            class="button"
            type="button"
            disabled={steps.length <= 1}
            onClick={undo}
          >
            {t("history.undo")}
          </button>
          <button class="button" type="button" onClick={startOver}>
            {t("history.new")}
          </button>
        </div>
      </div>
      <ol class="history__list">
        {steps.map((step, index) => (
          <li
            key={index}
            class={`history__step${
              index === last ? " history__step--current" : ""
            }`}
          >
            {step.op && (
              <KaTeX
                class="history__op"
                tex={operationTex(step.op, step.equation.variable)}
              />
            )}
            {step.shownTex !== null && (
              <KaTeX class="history__shown" tex={step.shownTex} />
            )}
            <button
              class="history__result"
              type="button"
              aria-current={index === last ? "step" : undefined}
              onClick={() => select(index)}
            >
              <KaTeX tex={equationTex(step.equation)} />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
