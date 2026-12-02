import { unstable_cache } from "next/cache";
import { loadAovPortalData } from "@/lib/aov-data";
import type { AovLane, HeroBuild } from "@/lib/aov-taxonomy";
import { getSupabaseClient } from "@/lib/supabase";

export interface HeroBuildSummary {
	slug: string;
	name: string;
	role: string;
	roleLabel: string;
	iconUrl: string;
}

export interface HeroBuildPageData {
	hero: HeroBuildSummary;
	builds: HeroBuild[];
	allHeroes: HeroBuildSummary[];
	countersByLane: { lane: AovLane; counterCount: number }[];
	siteLogoUrl: string;
}

interface CounterLaneRow {
	lane: string;
	target_hero_slug: string;
}

const VALID_LANES = new Set<AovLane>([
	"top",
	"jungle",
	"mid",
	"adc",
	"support",
]);

export interface CachedBuildDirectory {
	allHeroes: HeroBuildSummary[];
	buildsByHero: Record<string, HeroBuild[]>;
	counterLanesByHero: Record<string, { lane: AovLane; counterCount: number }[]>;
	siteLogoUrl: string;
}

async function fetchBuildDirectoryRaw(): Promise<CachedBuildDirectory> {
	const [portal, countersRes] = await Promise.all([
		loadAovPortalData(),
		(async () => {
			const supabase = getSupabaseClient();
			if (!supabase) return null;
			return supabase
				.from("hero_counters")
				.select("lane, target_hero_slug")
				.limit(2000);
		})(),
	]);

	const allHeroes: HeroBuildSummary[] = portal.catalog.heroes
		.map((h) => ({
			slug: h.slug,
			name: h.name,
			role: h.group ?? "",
			roleLabel: h.sub || "Tướng",
			iconUrl: h.image,
		}))
		.sort((a, b) => a.name.localeCompare(b.name, "vi"));

	const counterLanesByHero: Record<
		string,
		{ lane: AovLane; counterCount: number }[]
	> = {};
	if (countersRes && !countersRes.error && Array.isArray(countersRes.data)) {
		const counts = new Map<string, Map<AovLane, number>>();
		for (const row of countersRes.data as CounterLaneRow[]) {
			if (!VALID_LANES.has(row.lane as AovLane)) continue;
			const lane = row.lane as AovLane;
			const byLane = counts.get(row.target_hero_slug) ?? new Map<AovLane, number>();
			byLane.set(lane, (byLane.get(lane) ?? 0) + 1);
			counts.set(row.target_hero_slug, byLane);
		}
		for (const [slug, byLane] of counts.entries()) {
			counterLanesByHero[slug] = Array.from(byLane.entries()).map(
				([lane, counterCount]) => ({ lane, counterCount })
			);
		}
	}

	return {
		allHeroes,
		buildsByHero: portal.buildsByHero,
		counterLanesByHero,
		siteLogoUrl: portal.brandMedia.logoUrl,
	};
}

const loadBuildDirectoryCached = unstable_cache(
	fetchBuildDirectoryRaw,
	["hero-build-catalog-v1"],
	{ revalidate: 60 }
);

export async function loadBuildDirectory(): Promise<CachedBuildDirectory> {
	return loadBuildDirectoryCached();
}

export async function loadHeroBuildPageData(
	slug: string
): Promise<HeroBuildPageData | null> {
	const directory = await loadBuildDirectoryCached();
	const normalizedSlug = slug.trim().toLowerCase();
	const hero = directory.allHeroes.find((h) => h.slug === normalizedSlug);
	if (!hero) return null;

	return {
		hero,
		builds: directory.buildsByHero[hero.slug] ?? [],
		allHeroes: directory.allHeroes,
		countersByLane: directory.counterLanesByHero[hero.slug] ?? [],
		siteLogoUrl: directory.siteLogoUrl,
	};
}
