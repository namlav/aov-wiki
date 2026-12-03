import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
	formatEntrySubtitle,
	formatLocalizedDate,
	formatMessage,
	getLocaleOption,
	getSearchableNames,
	isLocale,
	LOCALE_OPTIONS,
	matchesMultilingualSearch,
	normalizeLocale,
	normalizeSearchText,
	resolveLocalizedField,
	resolveLocalizedName,
	resolveLocalizedProse,
	SUPPORTED_LOCALES,
} from "../src/lib/i18n/core.ts";
import { en } from "../src/lib/i18n/messages/en.ts";
import { es } from "../src/lib/i18n/messages/es.ts";
import { ja } from "../src/lib/i18n/messages/ja.ts";
import { th } from "../src/lib/i18n/messages/th.ts";
import { vi } from "../src/lib/i18n/messages/vi.ts";
import { zhTW } from "../src/lib/i18n/messages/zh-tw.ts";

describe("i18n core locale metadata & normalization", () => {
	it("exposes all 6 supported locales and matching options", () => {
		assert.deepEqual(SUPPORTED_LOCALES, [
			"vi",
			"en",
			"th",
			"zh-TW",
			"ja",
			"es",
		]);
		assert.equal(LOCALE_OPTIONS.length, 6);
		assert.deepEqual(
			LOCALE_OPTIONS.map((opt) => ({
				code: opt.code,
				shortBadge: opt.shortBadge,
				htmlLang: opt.htmlLang,
				intlLocale: opt.intlLocale,
			})),
			[
				{ code: "vi", shortBadge: "VI", htmlLang: "vi", intlLocale: "vi-VN" },
				{ code: "en", shortBadge: "EN", htmlLang: "en", intlLocale: "en-US" },
				{ code: "th", shortBadge: "TH", htmlLang: "th", intlLocale: "th-TH" },
				{
					code: "zh-TW",
					shortBadge: "繁",
					htmlLang: "zh-Hant-TW",
					intlLocale: "zh-TW",
				},
				{ code: "ja", shortBadge: "JP", htmlLang: "ja", intlLocale: "ja-JP" },
				{ code: "es", shortBadge: "ES", htmlLang: "es", intlLocale: "es-ES" },
			]
		);
		assert.equal(getLocaleOption("zh-TW").nativeLabel, "繁體中文");
		assert.equal(getLocaleOption("th").nativeLabel, "ภาษาไทย");
	});

	it("validates exact locales with isLocale", () => {
		for (const code of SUPPORTED_LOCALES) {
			assert.equal(isLocale(code), true);
		}
		assert.equal(isLocale("zh-tw"), false);
		assert.equal(isLocale("fr"), false);
		assert.equal(isLocale(""), false);
		assert.equal(isLocale(null), false);
		assert.equal(isLocale(123), false);
	});

	it("normalizes exact, case-insensitive, and regional variants cleanly", () => {
		assert.equal(normalizeLocale("vi"), "vi");
		assert.equal(normalizeLocale("VI-vn"), "vi");
		assert.equal(normalizeLocale("en"), "en");
		assert.equal(normalizeLocale("en-US"), "en");
		assert.equal(normalizeLocale("th-TH"), "th");
		assert.equal(normalizeLocale("zh-TW"), "zh-TW");
		assert.equal(normalizeLocale("zh-tw"), "zh-TW");
		assert.equal(normalizeLocale("zh-Hant"), "zh-TW");
		assert.equal(normalizeLocale("zh-Hant-TW"), "zh-TW");
		assert.equal(normalizeLocale("zh_TW"), "zh-TW");
		assert.equal(normalizeLocale("ja-JP"), "ja");
		assert.equal(normalizeLocale("es-ES"), "es");
		assert.equal(normalizeLocale("es-419"), "es");

		// Invalid or unsupported locales fall back to vi
		assert.equal(normalizeLocale("zh-CN"), "vi");
		assert.equal(normalizeLocale("fr-FR"), "vi");
		assert.equal(normalizeLocale(""), "vi");
		assert.equal(normalizeLocale(null), "vi");
		assert.equal(normalizeLocale(undefined), "vi");
	});
});

describe("resolveLocalizedField / Name / Prose", () => {
	const sampleMap = {
		en: {
			name: "Soulreaver",
			description: "Deals bonus magic damage on hit.",
			summary: "+10% Cooldown Speed",
		},
		"zh-TW": {
			name: "狩魂之劍",
			description: "命中附帶額外魔法傷害。",
		},
		th: "   ",
		ja: "ソウルリーバー",
	};

	it("returns trimmed Vietnamese fallback when locale is vi", () => {
		assert.equal(
			resolveLocalizedName(" Kiếm Truy Hồn ", sampleMap, "vi"),
			"Kiếm Truy Hồn"
		);
		assert.equal(
			resolveLocalizedProse(" Gây thêm sát thương phép. ", sampleMap, "vi"),
			"Gây thêm sát thương phép."
		);
	});

	it("resolves target locale -> en -> vi for names (object and string)", () => {
		assert.equal(
			resolveLocalizedName("Kiếm Truy Hồn", sampleMap, "zh-TW"),
			"狩魂之劍"
		);
		assert.equal(
			resolveLocalizedName("Kiếm Truy Hồn", sampleMap, "ja"),
			"ソウルリーバー"
		);
		// Blank whitespace in th falls back to en
		assert.equal(
			resolveLocalizedName("Kiếm Truy Hồn", sampleMap, "th"),
			"Soulreaver"
		);
		// Missing es falls back to en
		assert.equal(
			resolveLocalizedName("Kiếm Truy Hồn", sampleMap, "es"),
			"Soulreaver"
		);
	});

	it("resolves prose fields and ignores string-only entries for description/summary", () => {
		assert.equal(
			resolveLocalizedProse("Mô tả VI", sampleMap, "zh-TW", "description"),
			"命中附帶額外魔法傷害。"
		);
		// zh-TW has no summary -> falls back to en summary
		assert.equal(
			resolveLocalizedProse("Tóm tắt VI", sampleMap, "zh-TW", "summary"),
			"+10% Cooldown Speed"
		);
		// ja is string-only -> falls back to en description
		assert.equal(
			resolveLocalizedProse("Mô tả VI", sampleMap, "ja", "description"),
			"Deals bonus magic damage on hit."
		);
		// When neither target nor en has field -> falls back to vi
		assert.equal(
			resolveLocalizedField(
				"Mô tả gốc",
				{ es: { name: "Espada" } },
				"es",
				"description"
			),
			"Mô tả gốc"
		);
		assert.equal(resolveLocalizedName("Triệu Vân", null, "en"), "Triệu Vân");
		assert.equal(
			resolveLocalizedName("Triệu Vân", undefined, "th"),
			"Triệu Vân"
		);
	});
});

describe("multilingual search helpers", () => {
	const heroI18n = {
		en: { name: "Butterfly" },
		th: { name: "บัตเตอร์ฟลาย" },
		"zh-TW": { name: "刀鋒寶貝" },
		ja: "バタフライ",
		es: "Butterfly",
	};

	it("normalizes Vietnamese đ/Đ and accents while preserving Thai/CJK/Japanese", () => {
		assert.equal(normalizeSearchText("Đấu Sĩ Đường Tà Thần"), "dau si duong ta than");
		assert.equal(normalizeSearchText("บัตเตอร์ฟลาย"), "บัตเตอร์ฟลาย");
		assert.equal(normalizeSearchText("刀鋒寶貝"), "刀鋒寶貝");
		assert.equal(normalizeSearchText("バタフライ"), "バタフライ");
		assert.equal(normalizeSearchText("Campeón"), "campeon");
	});

	it("builds deduplicated searchable names including slug variants", () => {
		const joined = getSearchableNames("Triệu Vân", {
			en: "Zanis",
			th: "Zanis",
			"zh-TW": "趙雲",
			ja: "   ",
		}, "trieu-van");
		assert.ok(joined.includes("Triệu Vân"));
		assert.ok(joined.includes("Zanis"));
		assert.ok(joined.includes("趙雲"));
		assert.ok(joined.includes("trieu-van"));
		assert.ok(joined.includes("trieu van"));
		// Zanis appears only once
		assert.equal(joined.match(/Zanis/g)?.length, 1);
	});

	it("matches across Vietnamese, English, Thai, Traditional Chinese, Japanese, Spanish, and slug", () => {
		assert.equal(
			matchesMultilingualSearch("đao phong", "Đao Phong", heroI18n, "Sát thủ", "butterfly"),
			true
		);
		assert.equal(
			matchesMultilingualSearch("dao phong", "Đao Phong", heroI18n, "Sát thủ", "butterfly"),
			true
		);
		assert.equal(
			matchesMultilingualSearch("butter", "Đao Phong", heroI18n, undefined, "butterfly"),
			true
		);
		assert.equal(
			matchesMultilingualSearch("บัตเตอร์", "Đao Phong", heroI18n),
			true
		);
		assert.equal(
			matchesMultilingualSearch("刀鋒寶貝", "Đao Phong", heroI18n),
			true
		);
		assert.equal(
			matchesMultilingualSearch("バタフライ", "Đao Phong", heroI18n),
			true
		);
		assert.equal(
			matchesMultilingualSearch("asesino", "Đao Phong", heroI18n, "Asesino"),
			true
		);
		assert.equal(
			matchesMultilingualSearch("trieu van", "Triệu Vân", null, undefined, "trieu-van"),
			true
		);
		assert.equal(matchesMultilingualSearch("   ", "Triệu Vân", null), true);
		assert.equal(
			matchesMultilingualSearch("florentino", "Triệu Vân", heroI18n, "Đấu sĩ", "trieu-van"),
			false
		);
	});
});

describe("formatMessage & formatLocalizedDate", () => {
	it("interpolates variables cleanly", () => {
		assert.equal(
			formatMessage("{count} tướng · {items} trang bị", { count: 120, items: 0 }),
			"120 tướng · 0 trang bị"
		);
		assert.equal(formatMessage("No vars here"), "No vars here");
		assert.equal(formatMessage("Keep {unknown}", { other: 1 }), "Keep {unknown}");
	});

	it("formats valid ISO dates across all 6 locales and rejects invalid input", () => {
		const iso = "2026-03-15T10:00:00.000Z";
		for (const locale of SUPPORTED_LOCALES) {
			const formatted = formatLocalizedDate(iso, locale);
			assert.ok(formatted.length > 0, `expected formatted date for ${locale}`);
			const expectedYear = locale === "th" ? "2569" : "2026";
			assert.ok(
				formatted.includes(expectedYear),
				`expected year ${expectedYear} in ${locale}: ${formatted}`
			);
			assert.ok(
				formatted.includes("15") && formatted.includes("03"),
				`expected day/month in ${locale}: ${formatted}`
			);
		}
		assert.equal(formatLocalizedDate("", "vi"), "");
		assert.equal(formatLocalizedDate("not-a-date", "en"), "");
	});
});

describe("formatEntrySubtitle", () => {
	it("formats hero, item, arcana, enchantment, and spell subtitles per locale", () => {
		assert.equal(
			formatEntrySubtitle({ category: "heroes", group: "adc" }, "vi", vi),
			"Xạ thủ"
		);
		assert.equal(
			formatEntrySubtitle({ category: "heroes", group: "adc" }, "en", en),
			"Marksman"
		);
		assert.equal(
			formatEntrySubtitle({ category: "heroes", group: "unknown" }, "ja", ja),
			"ヒーロー"
		);

		assert.equal(
			formatEntrySubtitle(
				{ category: "items", group: "ad", price: 2100 },
				"en",
				en
			),
			"Attack · 2100 gold"
		);
		assert.equal(
			formatEntrySubtitle(
				{ category: "items", group: "support", price: 0 },
				"vi",
				vi
			),
			"Trợ thủ · Miễn phí"
		);
		assert.equal(
			formatEntrySubtitle(
				{ category: "items", group: "defense", price: null },
				"th",
				th
			),
			"ป้องกัน"
		);

		assert.equal(
			formatEntrySubtitle(
				{ category: "arcana", group: "red", tier: 3, description: null },
				"en",
				en
			),
			"Red Arcana · Tier III"
		);
		assert.equal(
			formatEntrySubtitle(
				{
					category: "arcana",
					group: "red",
					tier: 3,
					description: "Công vật lý +2",
				},
				"en",
				en,
				"Attack Damage +2"
			),
			"Attack Damage +2"
		);

		assert.equal(
			formatEntrySubtitle(
				{
					category: "enchantment",
					group: "vuc-hon-mang",
					description: "Gây sát thương chuẩn",
				},
				"en",
				en,
				"Deals true damage"
			),
			"Lokheim · Deals true damage"
		);

		assert.equal(
			formatEntrySubtitle(
				{
					category: "spells",
					cooldown: 90,
					description: "Dịch chuyển tức thời",
				},
				"en",
				en,
				"Teleport a short distance"
			),
			"90s cooldown: Teleport a short distance"
		);
		assert.equal(
			formatEntrySubtitle(
				{ category: "spells", cooldown: 60, description: null },
				"zh-TW",
				zhTW
			),
			"冷卻時間：60 秒"
		);
	});

	it("suppresses untranslated Vietnamese prose in non-vi subtitles by default and preserves structured search", () => {
		const arcanaEntry = {
			category: "arcana",
			group: "red",
			tier: 3,
			description: "Công vật lý +3.2",
			i18n: { en: { name: "Onslaught" } },
			slug: "cong-vat-ly-3",
		};
		const arcanaEnSub = formatEntrySubtitle(arcanaEntry, "en", en);
		assert.equal(arcanaEnSub, "Red Arcana · Tier III");
		assert.equal(
			matchesMultilingualSearch("Red Arcana", "Công vật lý III", arcanaEntry.i18n, arcanaEnSub, arcanaEntry.slug),
			true
		);
		assert.equal(
			matchesMultilingualSearch("Tier III", "Công vật lý III", arcanaEntry.i18n, arcanaEnSub, arcanaEntry.slug),
			true
		);
		assert.equal(formatEntrySubtitle(arcanaEntry, "vi", vi), "Công vật lý +3.2");
		assert.equal(
			formatEntrySubtitle(arcanaEntry, "en", en, "Physical Attack +3.2"),
			"Physical Attack +3.2"
		);
		assert.equal(
			formatEntrySubtitle(arcanaEntry, "en", en, undefined, {
				allowVietnameseProseFallback: true,
			}),
			"Công vật lý +3.2"
		);

		const enchantmentEntry = {
			category: "enchantment",
			group: "vuc-hon-mang",
			description: "Gây sát thương chuẩn",
			i18n: { en: { name: "Curse of Death" } },
		};
		assert.equal(formatEntrySubtitle(enchantmentEntry, "en", en), "Lokheim");
		assert.equal(
			formatEntrySubtitle(enchantmentEntry, "vi", vi),
			"Vực hỗn mang · Gây sát thương chuẩn"
		);
		assert.equal(
			formatEntrySubtitle(enchantmentEntry, "en", en, "Deals true damage"),
			"Lokheim · Deals true damage"
		);

		const spellEntry = {
			category: "spells",
			cooldown: 90,
			description: "Dịch chuyển tức thời",
			i18n: { en: { name: "Flicker" } },
		};
		assert.equal(formatEntrySubtitle(spellEntry, "en", en), "Cooldown: 90s");
		assert.equal(
			formatEntrySubtitle(spellEntry, "vi", vi),
			"90 giây hồi chiêu: Dịch chuyển tức thời"
		);
		assert.equal(
			formatEntrySubtitle(spellEntry, "en", en, "Teleport a short distance"),
			"90s cooldown: Teleport a short distance"
		);

		// When i18n explicitly includes localized prose, non-vi renders it without needing translatedProse
		const localizedArcana = {
			category: "arcana",
			group: "red",
			tier: 3,
			description: "Công vật lý +3.2",
			i18n: { en: { name: "Onslaught", summary: "Physical Attack +3.2" } },
		};
		assert.equal(
			formatEntrySubtitle(localizedArcana, "en", en),
			"Physical Attack +3.2"
		);
	});
});

describe("6 locale message bundles parity", () => {
	const bundles = {
		vi,
		en,
		th,
		"zh-TW": zhTW,
		ja,
		es,
	};

	function collectLeafEntries(obj, prefix = "") {
		const entries = [];
		for (const [key, value] of Object.entries(obj)) {
			const path = prefix ? `${prefix}.${key}` : key;
			if (value && typeof value === "object" && !Array.isArray(value)) {
				entries.push(...collectLeafEntries(value, path));
			} else {
				entries.push([path, value]);
			}
		}
		return entries;
	}

	function getByPath(obj, path) {
		return path.split(".").reduce((acc, part) => (acc ? acc[part] : undefined), obj);
	}

	function extractPlaceholders(str) {
		return [...str.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort();
	}

	it("ensures every key in vi exists as a non-empty string with matching placeholders in all locales", () => {
		const viLeaves = collectLeafEntries(vi);
		assert.ok(viLeaves.length > 80, "expected substantial message coverage");

		for (const [path, viVal] of viLeaves) {
			assert.equal(typeof viVal, "string", `vi.${path} must be a string`);
			assert.ok(viVal.trim().length > 0, `vi.${path} must be non-empty`);
			const expectedVars = extractPlaceholders(viVal);

			for (const [localeCode, bundle] of Object.entries(bundles)) {
				const targetVal = getByPath(bundle, path);
				assert.equal(
					typeof targetVal,
					"string",
					`${localeCode}.${path} must exist and be a string`
				);
				assert.ok(
					targetVal.trim().length > 0,
					`${localeCode}.${path} must be non-empty`
				);
				assert.deepEqual(
					extractPlaceholders(targetVal),
					expectedVars,
					`${localeCode}.${path} placeholders must match vi.${path}`
				);
			}
		}

		const viKeySet = new Set(viLeaves.map(([path]) => path));
		for (const [localeCode, bundle] of Object.entries(bundles)) {
			for (const [path] of collectLeafEntries(bundle)) {
				assert.ok(
					viKeySet.has(path),
					`Unexpected extra key ${localeCode}.${path} not present in vi`
				);
			}
		}
	});
});
