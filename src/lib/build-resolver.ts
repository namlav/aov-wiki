import type {
	AovLane,
	BuildArcanaSlot,
	BuildCatalogItem,
	BuildEnchantmentSlot,
	BuildItemSlot,
	BuildSpellInfo,
	HeroBuild,
} from "./aov-taxonomy";

export interface RawHeroBuildRow {
	id: string;
	hero_slug: string;
	slot_order: number;
	title: string | null;
	lane: string | null;
	item_1: string;
	item_2: string | null;
	item_3: string | null;
	item_4: string | null;
	item_5: string | null;
	item_6: string | null;
	main_ench_1: string | null;
	main_ench_2: string | null;
	main_ench_3: string | null;
	sub_ench_1: string | null;
	sub_ench_2: string | null;
	arcana_red_slug: string | null;
	arcana_red_count: number | null;
	arcana_purple_slug: string | null;
	arcana_purple_count: number | null;
	arcana_green_slug: string | null;
	arcana_green_count: number | null;
	arcana_extra: unknown;
	spell_slug: string | null;
	note: string | null;
}

export interface ArcanaLookupInfo {
	slug: string;
	name: string;
	tier: number;
	iconUrl: string;
}

export interface BuildLookupMaps {
	items: Map<string, BuildCatalogItem>;
	enchantments: Map<string, BuildEnchantmentSlot>;
	arcana: Map<string, ArcanaLookupInfo>;
	spells: Map<string, BuildSpellInfo>;
}

const VALID_LANES = new Set<AovLane>([
	"top",
	"jungle",
	"mid",
	"adc",
	"support",
]);

function normalizeLane(lane: string | null): AovLane | null {
	if (lane && VALID_LANES.has(lane as AovLane)) return lane as AovLane;
	return null;
}

function clampArcanaCount(count: number | null | undefined): number {
	if (typeof count !== "number" || !Number.isFinite(count)) return 10;
	return Math.max(0, Math.min(10, Math.trunc(count)));
}

function resolveItems(
	row: RawHeroBuildRow,
	itemMap: Map<string, BuildCatalogItem>
): BuildItemSlot[] {
	const itemSlugs: [1 | 2 | 3 | 4 | 5 | 6, string | null][] = [
		[1, row.item_1],
		[2, row.item_2],
		[3, row.item_3],
		[4, row.item_4],
		[5, row.item_5],
		[6, row.item_6],
	];
	const resolved: BuildItemSlot[] = [];
	for (const [slot, slug] of itemSlugs) {
		if (!slug) continue;
		const item = itemMap.get(slug);
		if (item) resolved.push({ slot, item });
	}
	return resolved;
}

function resolveEnchantmentList(
	slugs: (string | null)[],
	enchMap: Map<string, BuildEnchantmentSlot>
): BuildEnchantmentSlot[] {
	const resolved: BuildEnchantmentSlot[] = [];
	for (const slug of slugs) {
		if (!slug) continue;
		const ench = enchMap.get(slug);
		if (ench) resolved.push(ench);
	}
	return resolved;
}

function resolveArcana(
	row: RawHeroBuildRow,
	arcanaMap: Map<string, ArcanaLookupInfo>
): { slots: BuildArcanaSlot[]; totalLevel: number } {
	const primaries: [
		"red" | "purple" | "green",
		string | null,
		number | null,
	][] = [
		["red", row.arcana_red_slug, row.arcana_red_count],
		["purple", row.arcana_purple_slug, row.arcana_purple_count],
		["green", row.arcana_green_slug, row.arcana_green_count],
	];

	const slots: BuildArcanaSlot[] = [];
	for (const [color, slug, rawCount] of primaries) {
		if (!slug) continue;
		const info = arcanaMap.get(slug);
		const count = clampArcanaCount(rawCount);
		if (!info || count <= 0) continue;
		slots.push({
			color,
			slug: info.slug,
			name: info.name,
			tier: info.tier || 3,
			count,
			iconUrl: info.iconUrl,
		});
	}

	if (Array.isArray(row.arcana_extra)) {
		for (const rawEntry of row.arcana_extra) {
			if (!rawEntry || typeof rawEntry !== "object") continue;
			const candidate = rawEntry as { slug?: unknown; count?: unknown };
			if (typeof candidate.slug !== "string") continue;
			if (
				typeof candidate.count !== "number" ||
				!Number.isInteger(candidate.count) ||
				candidate.count < 1 ||
				candidate.count > 10
			) {
				continue;
			}
			const info = arcanaMap.get(candidate.slug);
			if (!info) continue;
			slots.push({
				color: "extra",
				slug: info.slug,
				name: info.name,
				tier: info.tier || 3,
				count: candidate.count,
				iconUrl: info.iconUrl,
			});
		}
	}

	const totalLevel = slots.reduce(
		(sum, entry) => sum + entry.count * (entry.tier || 3),
		0
	);

	return { slots, totalLevel };
}

export function resolveHeroBuilds(
	rows: RawHeroBuildRow[] | null | undefined,
	maps: BuildLookupMaps
): Record<string, HeroBuild[]> {
	if (!rows || rows.length === 0) return {};

	const byHero: Record<string, HeroBuild[]> = {};
	for (const row of rows) {
		if (!row.hero_slug) continue;
		const { slots: arcana, totalLevel } = resolveArcana(row, maps.arcana);
		const build: HeroBuild = {
			id: row.id,
			heroSlug: row.hero_slug,
			slotOrder: Number.isFinite(row.slot_order) ? row.slot_order : 1,
			title: (row.title ?? "").trim() || "Khuyên dùng",
			lane: normalizeLane(row.lane),
			items: resolveItems(row, maps.items),
			mainEnchantments: resolveEnchantmentList(
				[row.main_ench_1, row.main_ench_2, row.main_ench_3],
				maps.enchantments
			),
			subEnchantments: resolveEnchantmentList(
				[row.sub_ench_1, row.sub_ench_2],
				maps.enchantments
			),
			arcana,
			arcanaTotalLevel: totalLevel,
			spell: row.spell_slug ? (maps.spells.get(row.spell_slug) ?? null) : null,
			note: row.note?.trim() || null,
		};

		if (!byHero[row.hero_slug]) {
			byHero[row.hero_slug] = [];
		}
		byHero[row.hero_slug].push(build);
	}

	for (const list of Object.values(byHero)) {
		list.sort((a, b) => a.slotOrder - b.slotOrder);
	}

	return byHero;
}
