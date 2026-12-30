import { strict as assert } from "node:assert";
import { test } from "node:test";
import i18n from "../src/utils/i18n";
import { languages, translate } from "../src/offline/words";
import { firstRunLocale, preferredLanguage } from "../src/offline/locale";

test("device locale selects bundled language and regional currency", () => {
  assert.deepEqual(firstRunLocale({ languageTag: "es-MX", currencyCode: "MXN" }), {
    lang: "es",
    currency: "MXN",
  });
  assert.deepEqual(firstRunLocale([
    { languageTag: "fr-CA", currencyCode: "CAD" },
    { languageTag: "es-MX", currencyCode: "MXN" },
  ]), { lang: "fr", currency: "CAD" });
  assert.equal(preferredLanguage([{ languageTag: "de-DE" }]), "en");
});

test("Spanish and French labels are bundled for offline and active dashboard screens", () => {
  assert.equal(languages.es, "Español");
  assert.equal(translate("es")("Payment"), "Pago");
  assert.equal(translate("es")("Outstanding"), "Pendiente de cobro");
  assert.equal(i18n.t("home.totalBalance", { lng: "es" }), "Saldo total");
  assert.equal(i18n.t("work.workEntries", { lng: "es" }), "Registros de trabajo");
  assert.equal(languages.fr, "Français");
  assert.equal(translate("fr")("Payment"), "Paiement");
  assert.equal(i18n.t("home.totalBalance", { lng: "fr" }), "Solde total");
});
