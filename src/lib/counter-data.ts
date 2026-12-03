import { unstable_cache } from "next/cache";
import {
	type AovLane,
	buildR2Url,
	type CounterPick,
	type HeroSummary,
	isAovLane,
	LANE_IDS,
	type LaneMatchup,
	ROLE_LABELS,
} from "@/lib/aov-taxonomy";
import type { I18nCatalogMap } from "@/lib/i18n/core";
import {
	getSupabaseClient,
	sanitizeI18nCatalogMap,
	selectWithI18nFallback,
} from "@/lib/supabase";

export interface CounterCatalog {
	lanes: Record<AovLane, LaneMatchup[]>;
	siteLogoUrl: string | null;
}

interface RawHeroRow {
	slug: string;
	name: string;
	role: string | null;
	icon_path: string;
	i18n?: unknown;
}

interface RawCounterRow {
	id?: string | null;
	lane: string;
	target_hero_slug: string;
	counter_hero_slug: string;
	priority: number;
	sort_order: number;
	note: string | null;
}

function toCounterHero(
	slug: string,
	name: string,
	role: string | null,
	iconPath: string,
	i18n?: I18nCatalogMap
): HeroSummary {
	const normalizedRole = (role ?? "").trim().toLowerCase();
	return {
		slug,
		name,
		role: normalizedRole,
		roleLabel: ROLE_LABELS[normalizedRole] ?? (normalizedRole || "Tướng"),
		iconUrl: buildR2Url(iconPath),
		...(i18n ? { i18n } : {}),
	};
}

function clampPriority(priority: number): 1 | 2 | 3 {
	if (priority >= 3) return 3;
	if (priority === 2) return 2;
	return 1;
}

async function fetchHeroCountersRaw(): Promise<CounterCatalog> {
	const lanes: Record<AovLane, LaneMatchup[]> = {
		top: [],
		jungle: [],
		mid: [],
		adc: [],
		support: [],
	};

	const supabase = getSupabaseClient();
	if (!supabase) {
		return { lanes, siteLogoUrl: null };
	}

	const [heroesRes, countersRes, assetsRes] = await Promise.all([
		selectWithI18nFallback<RawHeroRow>((includeI18n) =>
			supabase
				.from("heroes")
				.select(
					includeI18n
						? "slug, name, role, icon_path, i18n"
						: "slug, name, role, icon_path"
				)
				.order("id", { ascending: true })
				.limit(500)
		),
		supabase
			.from("hero_counters")
			.select(
				"id, lane, target_hero_slug, counter_hero_slug, priority, sort_order, note"
			)
			.order("priority", { ascending: false })
			.order("sort_order", { ascending: true })
			.limit(2000),
		supabase
			.from("site_assets")
			.select("key, icon_path")
			.eq("key", "site_logo")
			.maybeSingle(),
	]);

	const siteLogoUrl = assetsRes.data?.icon_path
		? buildR2Url(assetsRes.data.icon_path)
		: null;

	if (
		heroesRes.error ||
		!heroesRes.data ||
		countersRes.error ||
		!countersRes.data
	) {
		return { lanes, siteLogoUrl };
	}

	const heroMap = new Map<string, HeroSummary>();
	for (const row of heroesRes.data) {
		const i18n = sanitizeI18nCatalogMap(row.i18n);
		heroMap.set(
			row.slug,
			toCounterHero(row.slug, row.name, row.role, row.icon_path, i18n)
		);
	}

	const grouped = new Map<AovLane, Map<string, CounterPick[]>>([
		["top", new Map()],
		["jungle", new Map()],
		["mid", new Map()],
		["adc", new Map()],
		["support", new Map()],
	]);

	for (const row of countersRes.data as RawCounterRow[]) {
		if (!isAovLane(row.lane)) continue;
		const targetHero = heroMap.get(row.target_hero_slug);
		const counterHero = heroMap.get(row.counter_hero_slug);
		if (!targetHero || !counterHero) continue;

		const laneGroup = grouped.get(row.lane);
		if (!laneGroup) continue;

		const existing = laneGroup.get(row.target_hero_slug) ?? [];
		existing.push({
			...(row.id ? { id: String(row.id) } : {}),
			hero: counterHero,
			priority: clampPriority(row.priority),
			sortOrder: row.sort_order,
			note: row.note,
		});
		laneGroup.set(row.target_hero_slug, existing);
	}

	for (const lane of LANE_IDS) {
		const laneGroup = grouped.get(lane);
		if (!laneGroup) continue;
		for (const [targetSlug, picks] of laneGroup.entries()) {
			const target = heroMap.get(targetSlug);
			if (!target) continue;
			picks.sort(
				(a, b) => b.priority - a.priority || a.sortOrder - b.sortOrder
			);
			lanes[lane].push({
				lane,
				target,
				counters: picks,
			});
		}
	}

	return {
		lanes,
		siteLogoUrl,
	};
}

export const loadHeroCounters = unstable_cache(
	fetchHeroCountersRaw,
	["hero-counters-catalog-v2"],
	{ revalidate: 60 }
);
