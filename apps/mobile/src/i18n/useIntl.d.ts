import type { InterfaceText } from "@fluency-arcade/core/i18n/en";

// Types use-intl's keys: a key missing from the English set fails the type check.
declare module "use-intl" {
  interface AppConfig {
    Locale: "en";
    Messages: InterfaceText;
  }
}
