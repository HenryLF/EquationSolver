import { useT, type Lang } from "../i18n";
import { useSolver } from "../store";

const LANGS: readonly Lang[] = ["en", "fr"];

export default function LanguageSwitch() {
  const t = useT();
  const lang = useSolver((s) => s.lang);
  const setLang = useSolver((s) => s.setLang);

  return (
    <div class="toggle" role="group" aria-label={t("lang.label")}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          class={`toggle__button${l === lang ? " toggle__button--active" : ""}`}
          aria-pressed={l === lang}
          onClick={() => setLang(l)}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
