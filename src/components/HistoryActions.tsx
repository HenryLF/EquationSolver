import { useT } from "../i18n";
import { useSolver } from "../store";

export default function HistoryActions() {
  const t = useT();
  const steps = useSolver((s) => s.steps);
  const undo = useSolver((s) => s.undo);
  const reset = useSolver((s) => s.reset);

  const startOver = () => {
    if (steps.length <= 1 || window.confirm(t("history.confirmReset"))) {
      reset();
    }
  };

  return (
    <div class="actions">
      <button class="button" type="button" onClick={startOver}>
        {t("history.new")}
      </button>
      <button
        class="button"
        type="button"
        disabled={steps.length <= 1}
        onClick={undo}
      >
        {t("history.undo")}
      </button>
    </div>
  );
}
