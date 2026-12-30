// The device suggests a new diary's language and currency. Saved currency wins.
export type DeviceLocale = {
  languageTag?: string | null;
  languageCode?: string | null;
  currencyCode?: string | null;
  decimalSeparator?: string | null;
};
export const supportedLanguages = ["en", "gu", "hi", "es", "fr"] as const;

// ISO 4217 codes supported by the bundled ICU data. Intl.NumberFormat also
// formats arbitrary three-letter strings, so it cannot validate codes alone.
const currencyCodes = new Set(`AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HRK HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SLL SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XCG XDR XOF XPF XSU YER ZAR ZMW ZWG ZWL`.split(" "));

export function readDeviceLocales(): DeviceLocale[] {
  try {
    // Kept inside the function so pure financial tests can run without native Expo.
    const { getLocales } = require("expo-localization") as typeof import("expo-localization");
    return getLocales();
  } catch {
    return [{ languageTag: Intl.DateTimeFormat().resolvedOptions().locale }];
  }
}
export const readDeviceLocale = (): DeviceLocale => readDeviceLocales()[0] || {};

export function preferredLanguage(locales: DeviceLocale[]): string {
  for (const locale of locales) {
    const language = (locale.languageCode || locale.languageTag || "")
      .split(/[-_]/)[0]
      .toLowerCase();
    if (supportedLanguages.some((supported) => supported === language))
      return language;
  }
  return "en";
}

export function currencyDigits(code: string): number | null {
  if (!currencyCodes.has(code)) return null;
  try {
    const digits = new Intl.NumberFormat("en", {
      style: "currency",
      currency: code,
    }).resolvedOptions().maximumFractionDigits;
    return typeof digits === "number" && Number.isInteger(digits) && digits >= 0 && digits <= 4
      ? digits
      : null;
  } catch {
    return null;
  }
}

export function currencyScale(code: string): number {
  const digits = currencyDigits(code);
  if (digits === null) throw Error("Currency");
  return 10 ** digits;
}

export function firstRunLocale(device: DeviceLocale | DeviceLocale[]) {
  const locales = Array.isArray(device) ? device : [device];
  const code = (locales[0]?.currencyCode || "").toUpperCase();
  return {
    lang: preferredLanguage(locales),
    currency: currencyDigits(code) === null ? "USD" : code,
  };
}

export function numberLocale(locale: DeviceLocale): string {
  const tag = locale.languageTag || "en-US";
  try {
    return new Intl.NumberFormat(tag).resolvedOptions().locale;
  } catch {
    return "en-US";
  }
}

export function normalizeDecimalInput(value: string, separator?: string | null) {
  return separator === "," ? value.replace(",", ".") : value;
}
