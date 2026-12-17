import { useEffect, useRef } from "preact/hooks";
import { equationTex, operationTex } from "solver-math/equation";
import { useT } from "../i18n";
import { useSolver } from "../store";
import KaTeX from "./KaTeX";

/** A curved arrow going down, bulging outwards. Mirrored for the right side. */
function Arrow({ side }: { side: "left" | "right" }) {
  return (
    <svg
      class={`history__arrow history__arrow--${side}`}
      width="18"
      height="48"
      viewBox="0 0 18 48"
      aria-hidden="true"
    >
      <path d="M15 3 C 2 12, 2 37, 13 44" />
      <path d="M10.2 38.7 L13 44 L7 43.8" />
    </svg>
  );
}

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
          {steps.map((step, index) => {
            const opTex =
              step.op && operationTex(step.op, step.equation.variable);
            return (
              <li
                key={index}
                class={`history__step${
                  index === last ? " history__step--current" : ""
                }`}
              >
                {/* The grey line before simplifying. For an operation it is
                    flanked by the operation and an arrow coming down from
                    the line above. */}
                {opTex !== null && (
                  <span class="history__op history__op--left">
                    <KaTeX tex={opTex} />
                    <Arrow side="left" />
                  </span>
                )}
                {step.shownTex !== null && (
                  <KaTeX class="history__shown" tex={step.shownTex} />
                )}
                {opTex !== null && (
                  <span class="history__op history__op--right" aria-hidden="true">
                    <Arrow side="right" />
                    <KaTeX tex={opTex} />
                  </span>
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
            );
          })}
        </ol>
      )}
    </aside>
  );
}
