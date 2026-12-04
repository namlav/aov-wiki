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
import {
	getSupabaseClient,
	sanitizeI18nCatalogMap,
	selectWithI18nFallback,
} from "@/lib/supabase";

interface PortalData {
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
	i18n?: unknown;
}

interface ItemRow {
	id: number;
	name: string;
	slug: string;
	category: string | null;
	price: number | null;
	icon_path: string;
	i18n?: unknown;
}

interface ArcanaRow {
	id: number;
	name: string;
	slug: string;
	color: string | null;
	tier: number | null;
	stats: { summary?: string } | null;
	icon_path: string;
	i18n?: unknown;
}

interface EnchantmentRow {
	id: number;
	name: string;
	slug: string;
	faction: string | null;
	description: string | null;
	icon_path: string;
	i18n?: unknown;
}

interface SpellRow {
	id: number;
	name: string;
	slug: string;
	cooldown: number | null;
	description: string | null;
	icon_path: string;
	i18n?: unknown;
}

interface SiteAssetRow {
	key: string;
	icon_path: string;
}

function buildCatalogLookupMaps(
	items: AovEntry[],
	enchantments: AovEntry[],
	arcana: AovEntry[],
	spellRows: SpellRow[]
): BuildLookupMaps {
	const itemMap = new Map(
		items.map((it) => [
			it.slug,
			{
				slug: it.slug,
				name: it.name,
				sub: it.sub,
				iconUrl: it.image,
				...(it.i18n ? { i18n: it.i18n } : {}),
				...(it.price !== undefined ? { price: it.price } : {}),
			},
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
				...(en.i18n ? { i18n: en.i18n } : {}),
			},
		])
	);
	const arcanaMap = new Map<string, ArcanaLookupInfo>(
		arcana.map((ar) => [
			ar.slug,
			{
				slug: ar.slug,
				name: ar.name,
				color:
					ar.group === "red" || ar.group === "purple" || ar.group === "green"
						? ar.group
						: null,
				tier: ar.tier ?? 3,
				iconUrl: ar.image,
				...(ar.i18n ? { i18n: ar.i18n } : {}),
			},
		])
	);
	const spellMap = new Map(
		spellRows
			.filter((sp) => Boolean(sp.icon_path))
			.map((sp) => {
				const i18n = sanitizeI18nCatalogMap(sp.i18n);
				return [
					sp.slug,
					{
						slug: sp.slug,
						name: sp.name,
						cooldown: sp.cooldown,
						description: sp.description,
						iconUrl: buildR2Url(sp.icon_path),
						...(i18n ? { i18n } : {}),
					},
				];
			})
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
			selectWithI18nFallback<HeroRow>((includeI18n) =>
				supabase
					.from("heroes")
					.select(
						includeI18n
							? "id, name, slug, role, icon_path, i18n"
							: "id, name, slug, role, icon_path"
					)
					.order("id", { ascending: true })
					.limit(500)
			),
			selectWithI18nFallback<ItemRow>((includeI18n) =>
				supabase
					.from("items")
					.select(
						includeI18n
							? "id, name, slug, category, price, icon_path, i18n"
							: "id, name, slug, category, price, icon_path"
					)
					.order("id", { ascending: true })
					.limit(500)
			),
			selectWithI18nFallback<ArcanaRow>((includeI18n) =>
				supabase
					.from("arcana")
					.select(
						includeI18n
							? "id, name, slug, color, tier, stats, icon_path, i18n"
							: "id, name, slug, color, tier, stats, icon_path"
					)
					.order("id", { ascending: true })
					.limit(500)
			),
			selectWithI18nFallback<EnchantmentRow>((includeI18n) =>
				supabase
					.from("enchantments")
					.select(
						includeI18n
							? "id, name, slug, faction, description, icon_path, i18n"
							: "id, name, slug, faction, description, icon_path"
					)
					.order("id", { ascending: true })
					.limit(500)
			),
			selectWithI18nFallback<SpellRow>((includeI18n) =>
				supabase
					.from("spells")
					.select(
						includeI18n
							? "id, name, slug, cooldown, description, icon_path, i18n"
							: "id, name, slug, cooldown, description, icon_path"
					)
					.order("id", { ascending: true })
					.limit(100)
			),
			supabase
				.from("site_assets")
				.select("key, icon_path")
				.in("key", ["site_logo", "site_qr", "donate_qr"]),
			supabase
				.from("hero_builds")
				.select("*")
				.order("slot_order", { ascending: true })
				.limit(1000),
		]);

		const heroes: AovEntry[] = (heroesRes.data ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const group = (row.role ?? "").toLowerCase();
				const i18n = sanitizeI18nCatalogMap(row.i18n);
				return {
					id: `${row.slug}-${row.id}`,
					slug: row.slug,
					name: row.name,
					category: "heroes" as const,
					sub: (group && ROLE_LABELS[group]) || "",
					group: group || undefined,
					image: buildR2Url(row.icon_path),
					...(i18n ? { i18n } : {}),
				};
			})
			.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

		const items: AovEntry[] = (itemsRes.data ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const group = (row.category ?? "").toLowerCase();
				const catLabel = group ? ITEM_CATEGORY_LABELS[group] ?? row.category : "";
				const priceText = row.price && row.price > 0 ? `${row.price} vàng` : "";
				const i18n = sanitizeI18nCatalogMap(row.i18n);
				return {
					id: `${row.slug}-${row.id}`,
					slug: row.slug,
					name: row.name,
					category: "items",
					sub: [catLabel, priceText].filter(Boolean).join(" · "),
					group: group || undefined,
					price: row.price ?? null,
					image: buildR2Url(row.icon_path),
					...(i18n ? { i18n } : {}),
				};
			});

		const arcana: AovEntry[] = (arcanaRes.data ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const group = (row.color ?? "").toLowerCase();
				const colorLabel = group ? ARCANA_COLOR_LABELS[group] ?? row.color : "";
				const tierLabel = row.tier ? `Bậc ${TIER_ROMAN[row.tier] ?? row.tier}` : "";
				const summary =
					typeof row.stats?.summary === "string" ? row.stats.summary.trim() : "";
				const i18n = sanitizeI18nCatalogMap(row.i18n);
				return {
					id: `${row.slug}-${row.id}`,
					dbId: String(row.id),
					slug: row.slug,
					name: row.name,
					category: "arcana",
					sub: summary || [colorLabel, tierLabel].filter(Boolean).join(" · "),
					description: summary || null,
					group: group || undefined,
					tier: row.tier ?? undefined,
					image: buildR2Url(row.icon_path),
					...(i18n ? { i18n } : {}),
				};
			});

		const enchantment: AovEntry[] = (enchantmentsRes.data ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const group = (row.faction ?? "").toLowerCase();
				const factionLabel = group ? FACTION_LABELS[group] ?? row.faction : "";
				const rawDescription =
					typeof row.description === "string" ? row.description.trim() : "";
				const sub = rawDescription
					? [factionLabel, rawDescription].filter(Boolean).join(" · ")
					: factionLabel || "";
				const i18n = sanitizeI18nCatalogMap(row.i18n);
				return {
					id: `${row.slug}-${row.id}`,
					dbId: String(row.id),
					slug: row.slug,
					name: row.name,
					category: "enchantment",
					sub,
					description: rawDescription || null,
					group: group || undefined,
					image: buildR2Url(row.icon_path),
					...(i18n ? { i18n } : {}),
				};
			});

		const spellRows = spellsRes.data ?? [];
		const spells: AovEntry[] = spellRows
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const cooldownPrefix =
					row.cooldown && row.cooldown > 0 ? `${row.cooldown} giây hồi chiêu: ` : "";
				const rawDescription =
					typeof row.description === "string" ? row.description.trim() : "";
				const i18n = sanitizeI18nCatalogMap(row.i18n);
				return {
					id: `${row.slug}-${row.id}`,
					dbId: String(row.id),
					slug: row.slug,
					name: row.name,
					category: "spells",
					sub: rawDescription ? `${cooldownPrefix}${rawDescription}` : "",
					cooldown: row.cooldown ?? null,
					description: rawDescription || null,
					image: buildR2Url(row.icon_path),
					...(i18n ? { i18n } : {}),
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
