import { COUNTER_HERO_FALLBACK, COUNTER_SEED } from "@/data/counter-seed";
import {
	type AovLane,
	buildR2Url,
	type CounterHeroInfo,
	type CounterPick,
	type LaneMatchup,
	ROLE_LABELS,
} from "@/lib/aov-taxonomy";
import { getSupabaseClient } from "@/lib/supabase";

export interface CounterCatalog {
	lanes: Record<AovLane, LaneMatchup[]>;
	siteLogoUrl: string | null;
}

interface RawHeroRow {
	slug: string;
	name: string;
	role: string | null;
	icon_path: string;
}

interface RawCounterRow {
	lane: string;
	target_hero_slug: string;
	counter_hero_slug: string;
	priority: number;
	sort_order: number;
	note: string | null;
}

const VALID_LANES: AovLane[] = ["top", "jungle", "mid", "adc", "support"];

function isValidLane(value: string): value is AovLane {
	return (VALID_LANES as string[]).includes(value);
}

function toCounterHero(
	slug: string,
	name: string,
	role: string | null,
	iconPath: string
): CounterHeroInfo {
	const normalizedRole = role ?? "";
	return {
		slug,
		name,
		role: normalizedRole,
		roleLabel: ROLE_LABELS[normalizedRole] ?? (normalizedRole || "Tướng"),
		iconUrl: buildR2Url(iconPath),
	};
}

function clampPriority(priority: number): 1 | 2 | 3 {
	if (priority >= 3) return 3;
	if (priority === 2) return 2;
	return 1;
}

export async function loadHeroCounters(): Promise<CounterCatalog> {
	const heroMap = new Map<string, CounterHeroInfo>();
	for (const h of COUNTER_HERO_FALLBACK) {
		heroMap.set(h.slug, toCounterHero(h.slug, h.name, h.role, h.iconPath));
	}

	let siteLogoUrl: string | null = null;
	let rawCounters: RawCounterRow[] = [];

	const supabase = getSupabaseClient();
	if (supabase) {
		const [heroesRes, countersRes, assetsRes] = await Promise.all([
			supabase
				.from("heroes")
				.select("slug, name, role, icon_path")
				.order("id", { ascending: true })
				.limit(500),
			supabase
				.from("hero_counters")
				.select(
					"lane, target_hero_slug, counter_hero_slug, priority, sort_order, note"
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

		if (heroesRes.data) {
			for (const row of heroesRes.data as RawHeroRow[]) {
				heroMap.set(
					row.slug,
					toCounterHero(row.slug, row.name, row.role, row.icon_path)
				);
			}
		}

		if (assetsRes.data?.icon_path) {
			siteLogoUrl = buildR2Url(assetsRes.data.icon_path);
		}

		if (!countersRes.error && countersRes.data && countersRes.data.length > 0) {
			rawCounters = countersRes.data as RawCounterRow[];
		}
	}

	if (rawCounters.length === 0) {
		rawCounters = COUNTER_SEED.map((row) => ({
			lane: row.lane,
			target_hero_slug: row.targetHeroSlug,
			counter_hero_slug: row.counterHeroSlug,
			priority: row.priority,
			sort_order: row.sortOrder,
			note: null,
		}));
	}

	const lanes: Record<AovLane, LaneMatchup[]> = {
		top: [],
		jungle: [],
		mid: [],
		adc: [],
		support: [],
	};

	const grouped = new Map<AovLane, Map<string, CounterPick[]>>([
		["top", new Map()],
		["jungle", new Map()],
		["mid", new Map()],
		["adc", new Map()],
		["support", new Map()],
	]);

	for (const row of rawCounters) {
		if (!isValidLane(row.lane)) continue;
		const targetHero = heroMap.get(row.target_hero_slug);
		const counterHero = heroMap.get(row.counter_hero_slug);
		if (!targetHero || !counterHero) continue;

		const laneGroup = grouped.get(row.lane);
		if (!laneGroup) continue;

		const existing = laneGroup.get(row.target_hero_slug) ?? [];
		existing.push({
			hero: counterHero,
			priority: clampPriority(row.priority),
			sortOrder: row.sort_order,
			note: row.note,
		});
		laneGroup.set(row.target_hero_slug, existing);
	}

	for (const lane of VALID_LANES) {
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
