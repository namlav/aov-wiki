import { NAMLAV_PROFILE } from "@/data/namlav-links";
import {
	ARCANA_COLOR_LABELS,
	buildR2Url,
	FACTION_LABELS,
	ITEM_CATEGORY_LABELS,
	ROLE_LABELS,
	TIER_ROMAN,
	type AovCatalog,
	type AovEntry,
	type BrandMedia,
	type HeroBuild,
} from "@/lib/aov-taxonomy";
import {
	type ArcanaLookupInfo,
	type BuildLookupMaps,
	type RawHeroBuildRow,
	resolveHeroBuilds,
} from "@/lib/build-resolver";
import { getSupabaseClient } from "@/lib/supabase";

export interface PortalData {
	catalog: AovCatalog;
	brandMedia: BrandMedia;
	buildsByHero: Record<string, HeroBuild[]>;
}

const EMPTY_CATALOG: AovCatalog = {
	heroes: [],
	items: [],
	arcana: [],
	enchantment: [],
	spells: [],
};

interface HeroRow {
	id: number;
	name: string;
	slug: string;
	role: string | null;
	icon_path: string;
}

interface ItemRow {
	id: number;
	name: string;
	slug: string;
	category: string | null;
	price: number | null;
	icon_path: string;
}

interface ArcanaRow {
	id: number;
	name: string;
	slug: string;
	color: string | null;
	tier: number | null;
	stats: { summary?: string } | null;
	icon_path: string;
}

interface EnchantmentRow {
	id: number;
	name: string;
	slug: string;
	faction: string | null;
	description: string | null;
	icon_path: string;
}

interface SpellRow {
	id: number;
	name: string;
	slug: string;
	cooldown: number | null;
	description: string | null;
	icon_path: string;
}

interface SiteAssetRow {
	key: string;
	icon_path: string;
}

export const HERO_BUILD_COLUMNS =
	"id, hero_slug, slot_order, title, lane, item_1, item_2, item_3, item_4, item_5, item_6, main_ench_1, main_ench_2, main_ench_3, sub_ench_1, sub_ench_2, arcana_red_slug, arcana_red_count, arcana_purple_slug, arcana_purple_count, arcana_green_slug, arcana_green_count, arcana_extra, spell_slug, note";

export function buildCatalogLookupMaps(
	items: AovEntry[],
	enchantments: AovEntry[],
	arcana: AovEntry[],
	spellRows: SpellRow[]
): BuildLookupMaps {
	const itemMap = new Map(
		items.map((it) => [
			it.slug,
			{ slug: it.slug, name: it.name, sub: it.sub, iconUrl: it.image },
		])
	);
	const enchMap = new Map(
		enchantments.map((en) => [
			en.slug,
			{
				slug: en.slug,
				name: en.name,
				faction: en.group ?? "",
				factionLabel:
					FACTION_LABELS[en.group ?? ""] ?? (en.group || "Phù hiệu"),
				iconUrl: en.image,
			},
		])
	);
	const arcanaMap = new Map<string, ArcanaLookupInfo>(
		arcana.map((ar) => [
			ar.slug,
			{
				slug: ar.slug,
				name: ar.name,
				tier: ar.tier ?? 3,
				iconUrl: ar.image,
			},
		])
	);
	const spellMap = new Map(
		spellRows
			.filter((sp) => Boolean(sp.icon_path))
			.map((sp) => [
				sp.slug,
				{
					slug: sp.slug,
					name: sp.name,
					cooldown: sp.cooldown,
					description: sp.description,
					iconUrl: buildR2Url(sp.icon_path),
				},
			])
	);
	return {
		items: itemMap,
		enchantments: enchMap,
		arcana: arcanaMap,
		spells: spellMap,
	};
}

export async function loadAovPortalData(): Promise<PortalData> {
	const brandMedia: BrandMedia = {
		logoUrl: NAMLAV_PROFILE.avatar,
		donateQrUrl: NAMLAV_PROFILE.donateQr,
	};

	const supabase = getSupabaseClient();
	if (!supabase) {
		return { catalog: EMPTY_CATALOG, brandMedia, buildsByHero: {} };
	}

	try {
		const [
			heroesRes,
			itemsRes,
			arcanaRes,
			enchantmentsRes,
			spellsRes,
			siteAssetsRes,
			buildsRes,
		] = await Promise.all([
			supabase
				.from("heroes")
				.select("id, name, slug, role, icon_path")
				.order("id", { ascending: true })
				.limit(500),
			supabase
				.from("items")
				.select("id, name, slug, category, price, icon_path")
				.order("id", { ascending: true })
				.limit(500),
			supabase
				.from("arcana")
				.select("id, name, slug, color, tier, stats, icon_path")
				.order("id", { ascending: true })
				.limit(500),
			supabase
				.from("enchantments")
				.select("id, name, slug, faction, description, icon_path")
				.order("id", { ascending: true })
				.limit(500),
			supabase
				.from("spells")
				.select("id, name, slug, cooldown, description, icon_path")
				.order("id", { ascending: true })
				.limit(100),
			supabase
				.from("site_assets")
				.select("key, icon_path")
				.in("key", ["site_logo", "site_qr", "donate_qr"]),
			supabase
				.from("hero_builds")
				.select(HERO_BUILD_COLUMNS)
				.order("slot_order", { ascending: true })
				.limit(1000),
		]);

		const heroes: AovEntry[] = ((heroesRes.data as HeroRow[] | null) ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const group = (row.role ?? "").toLowerCase();
				return {
					id: `${row.slug}-${row.id}`,
					slug: row.slug,
					name: row.name,
					category: "heroes",
					sub: (group && ROLE_LABELS[group]) || "",
					group: group || undefined,
					image: buildR2Url(row.icon_path),
				};
			});

		const items: AovEntry[] = ((itemsRes.data as ItemRow[] | null) ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const group = (row.category ?? "").toLowerCase();
				const catLabel = group ? ITEM_CATEGORY_LABELS[group] ?? row.category : "";
				const priceText = row.price && row.price > 0 ? `${row.price} vàng` : "";
				return {
					id: `${row.slug}-${row.id}`,
					slug: row.slug,
					name: row.name,
					category: "items",
					sub: [catLabel, priceText].filter(Boolean).join(" · "),
					group: group || undefined,
					image: buildR2Url(row.icon_path),
				};
			});

		const arcana: AovEntry[] = ((arcanaRes.data as ArcanaRow[] | null) ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const group = (row.color ?? "").toLowerCase();
				const colorLabel = group ? ARCANA_COLOR_LABELS[group] ?? row.color : "";
				const tierLabel = row.tier ? `Bậc ${TIER_ROMAN[row.tier] ?? row.tier}` : "";
				const summary =
					typeof row.stats?.summary === "string" ? row.stats.summary.trim() : "";
				return {
					id: `${row.slug}-${row.id}`,
					slug: row.slug,
					name: row.name,
					category: "arcana",
					sub: summary || [colorLabel, tierLabel].filter(Boolean).join(" · "),
					group: group || undefined,
					tier: row.tier ?? undefined,
					image: buildR2Url(row.icon_path),
				};
			});

		const enchantment: AovEntry[] = (
			(enchantmentsRes.data as EnchantmentRow[] | null) ?? []
		)
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const group = (row.faction ?? "").toLowerCase();
				const factionLabel = group ? FACTION_LABELS[group] ?? row.faction : "";
				const sub = row.description
					? [factionLabel, row.description].filter(Boolean).join(" · ")
					: factionLabel || "";
				return {
					id: `${row.slug}-${row.id}`,
					slug: row.slug,
					name: row.name,
					category: "enchantment",
					sub,
					group: group || undefined,
					image: buildR2Url(row.icon_path),
				};
			});

		const spellRows = (spellsRes.data as SpellRow[] | null) ?? [];
		const spells: AovEntry[] = spellRows
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const cooldownPrefix =
					row.cooldown && row.cooldown > 0 ? `${row.cooldown} giây hồi chiêu: ` : "";
				return {
					id: `${row.slug}-${row.id}`,
					slug: row.slug,
					name: row.name,
					category: "spells",
					sub: row.description ? `${cooldownPrefix}${row.description}` : "",
					image: buildR2Url(row.icon_path),
				};
			});

		if (!siteAssetsRes.error && Array.isArray(siteAssetsRes.data)) {
			for (const asset of siteAssetsRes.data as SiteAssetRow[]) {
				if (asset.key === "site_logo" && asset.icon_path) {
					brandMedia.logoUrl = buildR2Url(asset.icon_path);
				}
				if (
					(asset.key === "site_qr" || asset.key === "donate_qr") &&
					asset.icon_path
				) {
					brandMedia.donateQrUrl = buildR2Url(asset.icon_path);
				}
			}
		}

		const buildsByHero =
			!buildsRes.error && Array.isArray(buildsRes.data)
				? resolveHeroBuilds(
						buildsRes.data as RawHeroBuildRow[],
						buildCatalogLookupMaps(items, enchantment, arcana, spellRows)
					)
				: {};

		return {
			catalog: { heroes, items, arcana, enchantment, spells },
			brandMedia,
			buildsByHero,
		};
	} catch {
		return { catalog: EMPTY_CATALOG, brandMedia, buildsByHero: {} };
	}
}
