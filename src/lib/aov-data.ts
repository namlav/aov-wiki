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
} from "@/lib/aov-taxonomy";
import { getSupabaseClient } from "@/lib/supabase";

export interface PortalData {
	catalog: AovCatalog;
	brandMedia: BrandMedia;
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

export async function loadAovPortalData(): Promise<PortalData> {
	const brandMedia: BrandMedia = {
		logoUrl: NAMLAV_PROFILE.avatar,
		donateQrUrl: NAMLAV_PROFILE.donateQr,
	};

	const supabase = getSupabaseClient();
	if (!supabase) {
		return { catalog: EMPTY_CATALOG, brandMedia };
	}

	try {
		const [
			heroesRes,
			itemsRes,
			arcanaRes,
			enchantmentsRes,
			spellsRes,
			siteAssetsRes,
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
		]);

		const heroes: AovEntry[] = ((heroesRes.data as HeroRow[] | null) ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const group = (row.role ?? "").toLowerCase();
				return {
					id: `${row.slug}-${row.id}`,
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
					name: row.name,
					category: "enchantment",
					sub,
					group: group || undefined,
					image: buildR2Url(row.icon_path),
				};
			});

		const spells: AovEntry[] = ((spellsRes.data as SpellRow[] | null) ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const cooldownPrefix =
					row.cooldown && row.cooldown > 0 ? `${row.cooldown} giây hồi chiêu: ` : "";
				return {
					id: `${row.slug}-${row.id}`,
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

		return {
			catalog: { heroes, items, arcana, enchantment, spells },
			brandMedia,
		};
	} catch {
		return { catalog: EMPTY_CATALOG, brandMedia };
	}
}
