import assert from "node:assert/strict";
import test from "node:test";
import { resolveHeroBuilds } from "../src/lib/build-resolver.ts";

function makeMaps() {
	return {
		items: new Map([
			[
				"giay-du-muc",
				{
					slug: "giay-du-muc",
					name: "Giày du mục",
					sub: "Tốc chạy · 710 vàng",
					iconUrl: "https://cdn.namlav.me/items/boots/giay-du-muc.webp",
				},
			],
			[
				"kiem-fafnir",
				{
					slug: "kiem-fafnir",
					name: "Kiếm Fafnir",
					sub: "Công vật lý · 2030 vàng",
					iconUrl: "https://cdn.namlav.me/items/attack/kiem-fafnir.webp",
				},
			],
			[
				"chuy-bang-suong",
				{
					slug: "chuy-bang-suong",
					name: "Chùy băng sương",
					sub: "Công vật lý · 2050 vàng",
					iconUrl: "https://cdn.namlav.me/items/attack/chuy-bang-suong.webp",
				},
			],
			[
				"dao-truy-hon",
				{
					slug: "dao-truy-hon",
					name: "Đao Truy Hồn",
					sub: "Công vật lý · 1900 vàng",
					iconUrl: "https://cdn.namlav.me/items/attack/dao-truy-hon.webp",
				},
			],
			[
				"liem-doat-menh",
				{
					slug: "liem-doat-menh",
					name: "Liềm Đoạt Mệnh",
					sub: "Công vật lý · 2000 vàng",
					iconUrl: "https://cdn.namlav.me/items/attack/liem-doat-menh.webp",
				},
			],
			[
				"nanh-fenrir",
				{
					slug: "nanh-fenrir",
					name: "Nanh Fenrir",
					sub: "Công vật lý · 2950 vàng",
					iconUrl: "https://cdn.namlav.me/items/attack/nanh-fenrir.webp",
				},
			],
		]),
		enchantments: new Map([
			[
				"tuong-phan",
				{
					slug: "tuong-phan",
					name: "Tương phản",
					faction: "thap-quang-minh",
					factionLabel: "Tháp Quang Minh",
					iconUrl:
						"https://cdn.namlav.me/enchantments/thap-quang-minh/tuong-phan.webp",
				},
			],
			[
				"xuyen-tam",
				{
					slug: "xuyen-tam",
					name: "Xuyên tâm",
					faction: "thap-quang-minh",
					factionLabel: "Tháp Quang Minh",
					iconUrl:
						"https://cdn.namlav.me/enchantments/thap-quang-minh/xuyen-tam.webp",
				},
			],
			[
				"than-quang",
				{
					slug: "than-quang",
					name: "Thần quang",
					faction: "thap-quang-minh",
					factionLabel: "Tháp Quang Minh",
					iconUrl:
						"https://cdn.namlav.me/enchantments/thap-quang-minh/than-quang.webp",
				},
			],
			[
				"sieu-hoi-mau",
				{
					slug: "sieu-hoi-mau",
					name: "Siêu hồi máu",
					faction: "thanh-khoi-nguyen",
					factionLabel: "Thành Khởi Nguyên",
					iconUrl:
						"https://cdn.namlav.me/enchantments/thanh-khoi-nguyen/sieu-hoi-mau.webp",
				},
			],
			[
				"tho-san",
				{
					slug: "tho-san",
					name: "Thợ săn",
					faction: "thanh-khoi-nguyen",
					factionLabel: "Thành Khởi Nguyên",
					iconUrl:
						"https://cdn.namlav.me/enchantments/thanh-khoi-nguyen/tho-san.webp",
				},
			],
		]),
		arcana: new Map([
			[
				"do-iii-toc-danh-ti-le-chi-mang",
				{
					slug: "do-iii-toc-danh-ti-le-chi-mang",
					name: "Đỏ III Tốc đánh/Tỉ lệ chí mạng",
					color: "red",
					tier: 3,
					iconUrl:
						"https://cdn.namlav.me/arcana/do/3/do-iii-toc-danh-ti-le-chi-mang.webp",
				},
			],
			[
				"do-iii-ti-le-chi-mang",
				{
					slug: "do-iii-ti-le-chi-mang",
					name: "Đỏ III Tỉ lệ chí mạng",
					color: "red",
					tier: 3,
					iconUrl:
						"https://cdn.namlav.me/arcana/do/3/do-iii-ti-le-chi-mang.webp",
				},
			],
			[
				"tim-iii-toc-danh-toc-chay",
				{
					slug: "tim-iii-toc-danh-toc-chay",
					name: "Tím III Tốc đánh/Tốc chạy",
					color: "purple",
					tier: 3,
					iconUrl:
						"https://cdn.namlav.me/arcana/tim/3/tim-iii-toc-danh-toc-chay.webp",
				},
			],
			[
				"xanh-iii-cong-vat-ly-xuyen-giap",
				{
					slug: "xanh-iii-cong-vat-ly-xuyen-giap",
					name: "Xanh III Công vật lý/Xuyên giáp",
					color: "green",
					tier: 3,
					iconUrl:
						"https://cdn.namlav.me/arcana/xanh/3/xanh-iii-cong-vat-ly-xuyen-giap.webp",
				},
			],
			[
				"tim-iii-hut-mau-phep",
				{
					slug: "tim-iii-hut-mau-phep",
					name: "Tím III Hút máu phép",
					color: "purple",
					tier: 3,
					iconUrl:
						"https://cdn.namlav.me/arcana/tim/3/tim-iii-hut-mau-phep.webp",
				},
			],
			[
				"tim-iii-cong-vat-ly-toc-chay",
				{
					slug: "tim-iii-cong-vat-ly-toc-chay",
					name: "Tím III Công vật lý/Tốc chạy",
					color: "purple",
					tier: 3,
					iconUrl:
						"https://cdn.namlav.me/arcana/tim/3/tim-iii-cong-vat-ly-toc-chay.webp",
				},
			],
			[
				"custom-no-color-arcana",
				{
					slug: "custom-no-color-arcana",
					name: "Ngọc bổ sung đặc biệt",
					tier: 3,
					iconUrl: "https://cdn.namlav.me/arcana/custom.webp",
				},
			],
		]),
		spells: new Map([
			[
				"thanh-tay",
				{
					slug: "thanh-tay",
					name: "Thanh Tẩy",
					cooldown: 120,
					description: "Giải khống chế",
					iconUrl: "https://cdn.namlav.me/spells/thanh-tay.webp",
				},
			],
		]),
	};
}

function makeFullRow(overrides = {}) {
	return {
		id: "b-1",
		hero_slug: "hayate",
		slot_order: 1,
		title: "Tốc đánh chí mạng",
		lane: "adc",
		item_1: "giay-du-muc",
		item_2: "kiem-fafnir",
		item_3: "chuy-bang-suong",
		item_4: "dao-truy-hon",
		item_5: "liem-doat-menh",
		item_6: "nanh-fenrir",
		main_ench_1: "tuong-phan",
		main_ench_2: "xuyen-tam",
		main_ench_3: "than-quang",
		sub_ench_1: "sieu-hoi-mau",
		sub_ench_2: "tho-san",
		arcana_red_slug: "do-iii-toc-danh-ti-le-chi-mang",
		arcana_red_count: 10,
		arcana_purple_slug: "tim-iii-toc-danh-toc-chay",
		arcana_purple_count: 10,
		arcana_green_slug: "xanh-iii-cong-vat-ly-xuyen-giap",
		arcana_green_count: 10,
		arcana_extra: null,
		spell_slug: "thanh-tay",
		note: "Ưu tiên 150% tốc đánh",
		...overrides,
	};
}

test("resolves empty or null build rows cleanly to an empty map", () => {
	const maps = makeMaps();
	assert.deepEqual(resolveHeroBuilds([], maps), {});
	assert.deepEqual(resolveHeroBuilds(null, maps), {});
});

test("resolves full 6-item build with 3+2 enchantments, 3x10 tier-3 arcana (level 90), and spell", () => {
	const resolved = resolveHeroBuilds([makeFullRow()], makeMaps());
	const hayateBuilds = resolved.hayate;
	assert.equal(hayateBuilds?.length, 1);

	const build = hayateBuilds[0];
	assert.equal(build.title, "Tốc đánh chí mạng");
	assert.equal(build.lane, "adc");
	assert.deepEqual(
		build.items.map((i) => i.slot),
		[1, 2, 3, 4, 5, 6]
	);
	assert.equal(build.mainEnchantments.length, 3);
	assert.equal(build.subEnchantments.length, 2);
	assert.equal(build.arcana.length, 3);
	assert.equal(build.arcanaTotalLevel, 90);
	assert.equal(build.spell?.name, "Thanh Tẩy");
});

test("resolves partial build skipping null and unknown FK slots cleanly", () => {
	const partialRow = makeFullRow({
		item_3: "unknown-item-slug",
		item_4: null,
		item_5: null,
		item_6: "nanh-fenrir",
		sub_ench_2: null,
		spell_slug: "unknown-spell",
	});
	const resolved = resolveHeroBuilds([partialRow], makeMaps());
	const build = resolved.hayate[0];
	assert.deepEqual(
		build.items.map((i) => i.slot),
		[1, 2, 6]
	);
	assert.equal(build.subEnchantments.length, 1);
	assert.equal(build.spell, null);
});

test("ignores malformed arcana_extra entries, resolves color from lookup, and falls back to extra", () => {
	const splitRow = makeFullRow({
		arcana_purple_count: 6,
		arcana_extra: [
			{ slug: "tim-iii-hut-mau-phep", count: 3 },
			{ slug: "custom-no-color-arcana", count: 1 },
			{ slug: "missing-arcana", count: 5 },
			{ slug: "tim-iii-hut-mau-phep", count: -2 },
			"not-an-object",
			null,
		],
	});
	const resolved = resolveHeroBuilds([splitRow], makeMaps());
	const build = resolved.hayate[0];
	assert.equal(build.arcana.length, 5);
	const purpleSlots = build.arcana.filter((s) => s.color === "purple");
	assert.deepEqual(
		purpleSlots.map((s) => [s.slug, s.count]),
		[
			["tim-iii-toc-danh-toc-chay", 6],
			["tim-iii-hut-mau-phep", 3],
		]
	);
	const extraSlot = build.arcana.find((s) => s.slug === "custom-no-color-arcana");
	assert.equal(extraSlot?.color, "extra");
	assert.equal(extraSlot?.count, 1);
	assert.equal(build.arcanaTotalLevel, 90);
});

test("resolves secondary FK arcana slots within the same color branch (e.g. Purple 6 + 4)", () => {
	const mixedPurpleRow = makeFullRow({
		arcana_purple_slug: "tim-iii-hut-mau-phep",
		arcana_purple_count: 6,
		arcana_purple_2_slug: "tim-iii-toc-danh-toc-chay",
		arcana_purple_2_count: 4,
	});
	const resolved = resolveHeroBuilds([mixedPurpleRow], makeMaps());
	const build = resolved.hayate[0];
	const purpleSlots = build.arcana.filter((s) => s.color === "purple");
	assert.deepEqual(
		purpleSlots.map((s) => [s.slug, s.count]),
		[
			["tim-iii-hut-mau-phep", 6],
			["tim-iii-toc-danh-toc-chay", 4],
		]
	);
	assert.equal(build.arcanaTotalLevel, 90);
});

test("supports 3+ mixed types sorted by branch (red -> purple -> green -> extra)", () => {
	const multiMixedRow = makeFullRow({
		arcana_red_count: 7,
		arcana_red_2_slug: "do-iii-ti-le-chi-mang",
		arcana_red_2_count: 3,
		arcana_purple_slug: "tim-iii-hut-mau-phep",
		arcana_purple_count: 4,
		arcana_purple_2_slug: "tim-iii-toc-danh-toc-chay",
		arcana_purple_2_count: 4,
		arcana_extra: [
			{ slug: "tim-iii-cong-vat-ly-toc-chay", count: 2 },
			{ slug: "custom-no-color-arcana", count: 1 },
		],
	});
	const resolved = resolveHeroBuilds([multiMixedRow], makeMaps());
	const build = resolved.hayate[0];
	assert.deepEqual(
		build.arcana.map((s) => [s.color, s.slug, s.count]),
		[
			["red", "do-iii-toc-danh-ti-le-chi-mang", 7],
			["red", "do-iii-ti-le-chi-mang", 3],
			["purple", "tim-iii-hut-mau-phep", 4],
			["purple", "tim-iii-toc-danh-toc-chay", 4],
			["purple", "tim-iii-cong-vat-ly-toc-chay", 2],
			["green", "xanh-iii-cong-vat-ly-xuyen-giap", 10],
			["extra", "custom-no-color-arcana", 1],
		]
	);
	assert.equal(build.arcanaTotalLevel, 93);
});

test("merges duplicate arcana slugs clamped to 10 and ignores pre-migration or zero secondary slots", () => {
	const dupRow = makeFullRow({
		arcana_purple_slug: "tim-iii-toc-danh-toc-chay",
		arcana_purple_count: 6,
		arcana_purple_2_slug: "tim-iii-toc-danh-toc-chay",
		arcana_purple_2_count: 6,
		arcana_red_2_slug: "do-iii-ti-le-chi-mang",
		arcana_red_2_count: 0,
		arcana_green_2_slug: "xanh-iii-cong-vat-ly-xuyen-giap",
		arcana_green_2_count: null,
	});
	const resolved = resolveHeroBuilds([dupRow], makeMaps());
	const build = resolved.hayate[0];
	const purpleSlots = build.arcana.filter((s) => s.color === "purple");
	assert.equal(purpleSlots.length, 1);
	assert.equal(purpleSlots[0].count, 10);
	assert.equal(build.arcana.length, 3);
	assert.equal(build.arcanaTotalLevel, 90);
});

test("sorts multiple builds per hero ascending by slotOrder", () => {
	const slot2 = makeFullRow({ id: "b-2", slot_order: 2, title: "Build 2" });
	const slot1 = makeFullRow({ id: "b-1", slot_order: 1, title: "Build 1" });
	const resolved = resolveHeroBuilds([slot2, slot1], makeMaps());
	assert.deepEqual(
		resolved.hayate.map((b) => [b.slotOrder, b.title]),
		[
			[1, "Build 1"],
			[2, "Build 2"],
		]
	);
});
