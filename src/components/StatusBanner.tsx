import { useT } from "../i18n";
import { getStatus } from "solver-math/equation";
import { fractionTex } from "solver-math/format";
import { useSolver } from "../store";
import KaTeX from "./KaTeX";

export default function StatusBanner() {
  const t = useT();
  const steps = useSolver((s) => s.steps);
  const equation = steps[steps.length - 1]?.equation;
  if (equation === undefined) return null;

  const status = getStatus(equation);
  switch (status.kind) {
    case "solved":
      return (
        <p class="status status--solved" role="status">
          {t("status.solved")}{" "}
          <KaTeX tex={`${equation.variable} = ${fractionTex(status.value)}`} />
        </p>
      );
    case "identity":
      return (
        <p class="status status--identity" role="status">
          {t("status.identity", { variable: equation.variable })}
        </p>
      );
    case "contradiction":
      return (
        <p class="status status--contradiction" role="status">
          {t("status.contradiction")}
        </p>
      );
    case "progress":
      return null;
  }
}
