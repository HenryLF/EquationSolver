import type { Lang } from "./lang";
import type { MathErrorCode } from "solver-math/errors";
import { useSolver } from "./store";

// Language detection lives in lang.ts, so that store.ts can use it without
// importing this file (this file imports the store: a cycle breaks the dev server).
export { detectLang, LANG_STORAGE_KEY, pickLang, type Lang } from "./lang";

const en = {
  "app.title": "Equation Solver",
  "lang.label": "Language",
  "form.left": "Left side",
  "form.right": "Right side",
  "form.start": "Start",
  "form.random": "Random equation",
  "status.solved": "Solved:",
  "status.identity": "Always true: every value of {variable} is a solution.",
  "status.contradiction": "Never true: this equation has no solution.",
  "drawing.scale": "Scale",
  "drawing.panels": "Panels",
  "drawing.negative": "negative",
  "op.add": "Add",
  "op.sub": "Subtract",
  "op.mul": "Multiply",
  "op.div": "Divide",
  "op.placeholder": "3 or 2x",
  "op.apply": "Apply to both sides",
  "history.title": "History",
  "history.undo": "Undo",
  "history.new": "New equation",
  "history.confirmGoTo":
    "Go back to this step? The {n} later steps will be deleted.",
  "history.confirmReset": "Start over? The history will be deleted.",
  "error.emptyExpression": "Empty expression",
  "error.invalidExpression": "Invalid expression",
  "error.unexpectedChar": 'Unexpected character "{char}"',
  "error.numberTooLong": "Number too long",
  "error.numberTooLarge": "Number too large",
  "error.divisionByZero": "Division by zero",
  "error.notFirstDegree": "This is not a first-degree equation",
  "error.divideByVariable": "Cannot divide by the variable",
  "error.oneVariable": "Use only one variable",
  "error.needVariable": "The equation must contain a variable",
  "error.useVariable": 'Use the variable "{variable}"',
  "error.constantOnly": "You can only multiply or divide by a number",
  "error.zeroFactor": "Cannot multiply or divide by 0",
};

export type MessageKey = keyof typeof en;

//   is the non-breaking space French puts before ":" and "?".
const fr: Record<MessageKey, string> = {
  "app.title": "Solveur d'équations",
  "lang.label": "Langue",
  "form.left": "Membre de gauche",
  "form.right": "Membre de droite",
  "form.start": "Commencer",
  "form.random": "Équation aléatoire",
  "status.solved": "Résolu :",
  "status.identity":
    "Toujours vrai : toute valeur de {variable} est solution.",
  "status.contradiction":
    "Jamais vrai : cette équation n'a pas de solution.",
  "drawing.scale": "Balance",
  "drawing.panels": "Panneaux",
  "drawing.negative": "négatif",
  "op.add": "Additionner",
  "op.sub": "Soustraire",
  "op.mul": "Multiplier",
  "op.div": "Diviser",
  "op.placeholder": "3 ou 2x",
  "op.apply": "Appliquer aux deux membres",
  "history.title": "Historique",
  "history.undo": "Annuler",
  "history.new": "Nouvelle équation",
  "history.confirmGoTo":
    "Revenir à cette étape ? Les {n} étapes suivantes seront supprimées.",
  "history.confirmReset": "Recommencer ? L'historique sera supprimé.",
  "error.emptyExpression": "Expression vide",
  "error.invalidExpression": "Expression invalide",
  "error.unexpectedChar": "Caractère inattendu « {char} »",
  "error.numberTooLong": "Nombre trop long",
  "error.numberTooLarge": "Nombre trop grand",
  "error.divisionByZero": "Division par zéro",
  "error.notFirstDegree": "Ce n'est pas une équation du premier degré",
  "error.divideByVariable": "Impossible de diviser par l'inconnue",
  "error.oneVariable": "Utilisez une seule inconnue",
  "error.needVariable": "L'équation doit contenir une inconnue",
  "error.useVariable": "Utilisez l'inconnue « {variable} »",
  "error.constantOnly": "On ne peut multiplier ou diviser que par un nombre",
  "error.zeroFactor": "Impossible de multiplier ou de diviser par 0",
};

export function translate(
  lang: Lang,
  key: MessageKey,
  params: Record<string, string | number> = {},
): string {
  const text = lang === "fr" ? fr[key] : en[key];
  return text.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

export function useT(): (
  key: MessageKey,
  params?: Record<string, string | number>,
) => string {
  const lang = useSolver((s) => s.lang);
  return (key, params) => translate(lang, key, params);
}

export function errorKey(code: MathErrorCode): MessageKey {
  return `error.${code}`;
}
