import { useEffect, useRef } from "preact/hooks";
import { useT } from "../i18n";
import { equationTex, operationTex } from "../math/format";
import { useSolver } from "../store";
import KaTeX from "./KaTeX";

export default function History() {
  const t = useT();
  const steps = useSolver((s) => s.steps);
  const goTo = useSolver((s) => s.goTo);
  const open = useSolver((s) => s.historyOpen);
  const toggle = useSolver((s) => s.toggleHistory);
  const last = steps.length - 1;
  const list = useRef<HTMLOListElement>(null);

  // Keep the current step in view when the panel scrolls.
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [steps.length, open]);

  const select = (index: number) => {
    const n = last - index; // steps that would be deleted
    if (n <= 0) return;
    if (n === 1 || window.confirm(t("history.confirmGoTo", { n }))) {
      goTo(index);
    }
  };

  return (
    <aside class={`history${open ? "" : " history--collapsed"}`}>
      <h2 class="history__title">
        <button
          class="history__toggle"
          type="button"
          aria-expanded={open}
          aria-controls="history-list"
          onClick={toggle}
        >
          <span class="history__chevron" aria-hidden="true" />
          {t("history.title")}
        </button>
      </h2>
      {open && (
        <ol class="history__list" id="history-list" ref={list}>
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
      )}
    </aside>
  );
}
