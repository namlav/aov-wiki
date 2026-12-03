import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveHeroBuilds } from "../src/lib/build-resolver.ts";
import {
	isMissingI18nColumnError,
	sanitizeI18nCatalogMap,
	selectWithI18nFallback,
} from "../src/lib/supabase.ts";

describe("isMissingI18nColumnError", () => {
	it("detects Postgres 42703 and missing i18n column error messages", () => {
		assert.equal(isMissingI18nColumnError({ code: "42703" }), true);
		assert.equal(
			isMissingI18nColumnError({
				code: "PGRST204",
				message: 'column heroes.i18n does not exist',
			}),
			true
		);
		assert.equal(
			isMissingI18nColumnError({
				message: "Could not find the 'i18n' column of 'items' in the schema cache",
			}),
			true
		);
		assert.equal(
			isMissingI18nColumnError({
				code: "42501",
				message: "permission denied for table heroes",
			}),
			false
		);
		assert.equal(isMissingI18nColumnError(null), false);
	});
});

describe("selectWithI18nFallback", () => {
	it("returns primary result when i18n column exists", async () => {
		const calls = [];
		const res = await selectWithI18nFallback(async (includeI18n) => {
			calls.push(includeI18n);
			return { data: [{ id: 1, name: "Murad" }], error: null };
		});

		assert.deepEqual(calls, [true]);
		assert.equal(res.error, null);
		assert.deepEqual(res.data, [{ id: 1, name: "Murad" }]);
	});

	it("retries without i18n column on 42703 error", async () => {
		const calls = [];
		const res = await selectWithI18nFallback(async (includeI18n) => {
			calls.push(includeI18n);
			if (includeI18n) {
				return {
					data: null,
					error: {
						code: "42703",
						message: "column heroes.i18n does not exist",
					},
				};
			}
			return { data: [{ id: 1, name: "Murad" }], error: null };
		});

		assert.deepEqual(calls, [true, false]);
		assert.equal(res.error, null);
		assert.deepEqual(res.data, [{ id: 1, name: "Murad" }]);
	});

	it("does not retry on unrelated database errors", async () => {
		const calls = [];
		const res = await selectWithI18nFallback(async (includeI18n) => {
			calls.push(includeI18n);
			return {
				data: null,
				error: { code: "42501", message: "permission denied" },
			};
		});

		assert.deepEqual(calls, [true]);
		assert.equal(res.data, null);
		assert.equal(res.error?.code, "42501");
	});
});

describe("sanitizeI18nCatalogMap", () => {
	it("returns undefined for null, primitives, arrays, or empty objects", () => {
		assert.equal(sanitizeI18nCatalogMap(null), undefined);
		assert.equal(sanitizeI18nCatalogMap(undefined), undefined);
		assert.equal(sanitizeI18nCatalogMap([]), undefined);
		assert.equal(sanitizeI18nCatalogMap({}), undefined);
		assert.equal(
			sanitizeI18nCatalogMap({
				en: "   ",
				th: { name: "", description: "   " },
				vi: { name: "Ignored" },
				fr: { name: "Unsupported" },
			}),
			undefined
		);
	});

	it("compacts valid entries and normalizes zh-TW key variants", () => {
		const sanitized = sanitizeI18nCatalogMap({
			en: { name: "  Soulreaver ", description: "", summary: " +10% CDR " },
			zh_tw: { name: " 狩魂之劍 " },
			ja: " ソウルリーバー ",
			es: { name: "   " },
		});

		assert.deepEqual(sanitized, {
			en: { name: "Soulreaver", summary: "+10% CDR" },
			"zh-TW": { name: "狩魂之劍" },
			ja: "ソウルリーバー",
		});
	});
});

describe("resolveHeroBuilds i18n propagation", () => {
	it("propagates arcana i18n metadata onto resolved BuildArcanaSlot", () => {
		const maps = {
			items: new Map(),
			enchantments: new Map(),
			arcana: new Map([
				[
					"do-iii-cong-vat-ly",
					{
						slug: "do-iii-cong-vat-ly",
						name: "Đỏ III Công vật lý",
						color: "red",
						tier: 3,
						iconUrl: "https://cdn.namlav.me/arcana/do.webp",
						i18n: { en: { name: "Red III Attack Damage" } },
					},
				],
			]),
			spells: new Map(),
		};

		const resolved = resolveHeroBuilds(
			[
				{
					id: "build-1",
					hero_slug: "hayate",
					slot_order: 1,
					title: "Standard",
					lane: "adc",
					item_1: "",
					item_2: null,
					item_3: null,
					item_4: null,
					item_5: null,
					item_6: null,
					main_ench_1: null,
					main_ench_2: null,
					main_ench_3: null,
					sub_ench_1: null,
					sub_ench_2: null,
					arcana_red_slug: "do-iii-cong-vat-ly",
					arcana_red_count: 10,
					arcana_purple_slug: null,
					arcana_purple_count: null,
					arcana_green_slug: null,
					arcana_green_count: null,
					arcana_extra: null,
					spell_slug: null,
					note: null,
				},
			],
			maps
		);

		assert.deepEqual(resolved.hayate[0].arcana[0].i18n, {
			en: { name: "Red III Attack Damage" },
		});
	});
});
