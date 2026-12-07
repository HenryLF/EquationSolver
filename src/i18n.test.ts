import { expect, test } from "bun:test";
import { errorKey, pickLang, translate } from "./i18n";

test("pickLang", () => {
  expect(pickLang(["fr-FR", "en"])).toBe("fr");
  expect(pickLang(["en-US", "fr"])).toBe("en");
  expect(pickLang(["de", "FR-ca", "en"])).toBe("fr");
  expect(pickLang(["de", "es"])).toBe("en");
  expect(pickLang([])).toBe("en");
});

test("translate fills in parameters", () => {
  const text = translate("fr", "error.useVariable", { variable: "x" });
  expect(text).toContain("x");
  expect(text).not.toContain("{");
  expect(translate("en", "history.confirmGoTo", { n: 3 })).toBe(
    "Go back to this step? The 3 later steps will be deleted.",
  );
});

test("French puts a non-breaking space before : and ?", () => {
  expect(translate("fr", "status.solved")).toBe("Résolu :");
  expect(translate("fr", "history.confirmReset")).toContain(" ?");
});

test("errorKey", () => {
  expect(errorKey("zeroFactor")).toBe("error.zeroFactor");
  expect(translate("en", errorKey("zeroFactor"))).toBe(
    "Cannot multiply or divide by 0",
  );
});
