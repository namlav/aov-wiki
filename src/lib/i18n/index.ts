import type { Locale, Messages } from "./core";
import { en } from "./messages/en";
import { es } from "./messages/es";
import { ja } from "./messages/ja";
import { th } from "./messages/th";
import { vi } from "./messages/vi";
import { zhTW } from "./messages/zh-tw";

export * from "./core";
export { en, es, ja, th, vi, zhTW };

export const MESSAGES: Record<Locale, Messages> = {
	vi,
	en,
	th,
	"zh-TW": zhTW,
	ja,
	es,
};

export function getMessages(locale: Locale): Messages {
	return MESSAGES[locale] ?? vi;
}
