import { createClient } from "@supabase/supabase-js";
import localCatalog from "@/data/aov-catalog.json";
import { NAMLAV_PROFILE } from "@/data/namlav-links";
import type { AovCatalog, AovCategory, AovEntry } from "@/components/NamlavPortal";

const CDN_BASE = (
	process.env.NEXT_PUBLIC_CDN_URL || "https://cdn.namlav.me"
).replace(/\/+$/, "");

const ROLE_LABELS: Record<string, string> = {
	adc: "Xạ thủ",
	assassin: "Sát thủ",
	mage: "Pháp sư",
	support: "Trợ thủ",
	tanker: "Đỡ đòn",
	warrior: "Đấu sĩ",
};

const ITEM_CATEGORY_LABELS: Record<string, string> = {
	ad: "Công vật lý",
	ap: "Công phép",
	defense: "Phòng thủ",
	jungle: "Đi rừng",
	speed: "Tốc chạy",
	support: "Trợ thủ",
};

const ARCANA_COLOR_LABELS: Record<string, string> = {
	red: "Ngọc Đỏ",
	purple: "Ngọc Tím",
	green: "Ngọc Xanh",
};

const TIER_ROMAN: Record<number, string> = {
	1: "I",
	2: "II",
	3: "III",
};

const FACTION_LABELS: Record<string, string> = {
	"rung-nguyen-sinh": "Rừng nguyên sinh",
	"thanh-khoi-nguyen": "Thành khởi nguyên",
	"thap-quang-minh": "Tháp quang minh",
	"vuc-hon-mang": "Vực hỗn mang",
};

export interface BrandMedia {
	logoUrl: string;
	donateQrUrl: string;
}

export interface PortalData {
	catalog: AovCatalog;
	brandMedia: BrandMedia;
}

export function buildR2Url(iconPath: string | null | undefined): string {
	if (!iconPath) return "";
	if (/^https?:\/\//i.test(iconPath)) return iconPath;
	return `${CDN_BASE}/${iconPath.replace(/^\/+/, "")}`;
}

function hasVietnameseDiacritics(text: string): boolean {
	return /[^\x00-\x7F]/.test(text);
}

function toTitleCase(input: string): string {
	return input
		.trim()
		.split(/[\s-]+/)
		.filter(Boolean)
		.map((word) => {
			const lower = word.toLowerCase();
			if (lower === "i" || lower === "ii" || lower === "iii") {
				return lower.toUpperCase();
			}
			return lower.charAt(0).toUpperCase() + lower.slice(1);
		})
		.join(" ");
}

function buildLocalLookup(): Record<AovCategory, Map<string, AovEntry>> {
	const raw = localCatalog as AovCatalog;
	return {
		heroes: new Map(raw.heroes.map((e) => [e.id, e])),
		items: new Map(raw.items.map((e) => [e.id, e])),
		arcana: new Map(raw.arcana.map((e) => [e.id, e])),
		enchantment: new Map(raw.enchantment.map((e) => [e.id, e])),
		spells: new Map(raw.spells.map((e) => [e.id, e])),
	};
}

function pickDisplayName(
	dbName: string | null | undefined,
	slug: string,
	localMatch?: AovEntry
): string {
	const trimmed = (dbName ?? "").trim();
	// If Supabase already stores Vietnamese accented or explicitly capitalized name, prefer it
	if (trimmed && (hasVietnameseDiacritics(trimmed) || /[A-Z]/.test(trimmed))) {
		return trimmed;
	}
	if (localMatch?.name) {
		return localMatch.name;
	}
	return toTitleCase(trimmed || slug);
}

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
	passive: string | null;
	icon_path: string;
}

interface ArcanaRow {
	id: number;
	name: string;
	slug: string;
	color: string | null;
	tier: number | null;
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
	const defaultBrandMedia: BrandMedia = {
		logoUrl: NAMLAV_PROFILE.avatar,
		donateQrUrl: NAMLAV_PROFILE.donateQr,
	};

	const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

	if (!supabaseUrl || !supabaseKey) {
		return {
			catalog: localCatalog as AovCatalog,
			brandMedia: defaultBrandMedia,
		};
	}

	try {
		const supabase = createClient(supabaseUrl, supabaseKey, {
			auth: { persistSession: false, autoRefreshToken: false },
		});

		const [heroesRes, itemsRes, arcanaRes, enchantmentsRes, spellsRes, siteAssetsRes] =
			await Promise.all([
				supabase
					.from("heroes")
					.select("id, name, slug, role, icon_path")
					.order("id", { ascending: true })
					.limit(500),
				supabase
					.from("items")
					.select("id, name, slug, category, price, passive, icon_path")
					.order("id", { ascending: true })
					.limit(500),
				supabase
					.from("arcana")
					.select("id, name, slug, color, tier, icon_path")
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
					.in("key", ["site_logo", "donate_qr"]),
			]);

		const localLookup = buildLocalLookup();

		const heroes: AovEntry[] = ((heroesRes.data as HeroRow[] | null) ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const local = localLookup.heroes.get(row.slug);
				const group = (row.role ?? "").toLowerCase();
				const roleLabel = (group && ROLE_LABELS[group]) || local?.sub || "";
				return {
					id: `${row.slug}-${row.id}`,
					name: pickDisplayName(row.name, row.slug, local),
					category: "heroes",
					sub: roleLabel,
					group: group || undefined,
					image: buildR2Url(row.icon_path),
				};
			});

		const items: AovEntry[] = ((itemsRes.data as ItemRow[] | null) ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const local = localLookup.items.get(row.slug);
				const group = (row.category ?? "").toLowerCase();
				const catLabel = group ? ITEM_CATEGORY_LABELS[group] ?? row.category : "";
				const priceText =
					row.price && row.price > 0
						? `${row.price} vàng`
						: local?.sub || "";
				const sub = [catLabel, priceText].filter(Boolean).join(" · ");
				return {
					id: `${row.slug}-${row.id}`,
					name: pickDisplayName(row.name, row.slug, local),
					category: "items",
					sub,
					group: group || undefined,
					image: buildR2Url(row.icon_path),
				};
			});

		const arcana: AovEntry[] = ((arcanaRes.data as ArcanaRow[] | null) ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const local = localLookup.arcana.get(row.slug);
				const group = (row.color ?? "").toLowerCase();
				const colorLabel = group ? ARCANA_COLOR_LABELS[group] ?? row.color : "";
				const tierLabel = row.tier ? `Bậc ${TIER_ROMAN[row.tier] ?? row.tier}` : "";
				const fallbackSub = [colorLabel, tierLabel].filter(Boolean).join(" · ");
				return {
					id: `${row.slug}-${row.id}`,
					name: pickDisplayName(row.name, row.slug, local),
					category: "arcana",
					sub: local?.sub || fallbackSub,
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
				const local = localLookup.enchantment.get(row.slug);
				const group = (row.faction ?? "").toLowerCase();
				const factionLabel = group ? FACTION_LABELS[group] ?? row.faction : "";
				const sub = row.description
					? [factionLabel, row.description].filter(Boolean).join(" · ")
					: factionLabel || local?.sub || "";
				return {
					id: `${row.slug}-${row.id}`,
					name: pickDisplayName(row.name, row.slug, local),
					category: "enchantment",
					sub,
					group: group || undefined,
					image: buildR2Url(row.icon_path),
				};
			});

		const spells: AovEntry[] = ((spellsRes.data as SpellRow[] | null) ?? [])
			.filter((r) => Boolean(r.icon_path))
			.map((row) => {
				const local = localLookup.spells.get(row.slug);
				const cooldownPrefix =
					row.cooldown && row.cooldown > 0 ? `${row.cooldown}s hồi chiêu: ` : "";
				const sub = row.description
					? `${cooldownPrefix}${row.description}`
					: local?.sub || "";
				return {
					id: `${row.slug}-${row.id}`,
					name: pickDisplayName(row.name, row.slug, local),
					category: "spells",
					sub,
					image: buildR2Url(row.icon_path),
				};
			});

		const brandMedia: BrandMedia = { ...defaultBrandMedia };
		if (!siteAssetsRes.error && Array.isArray(siteAssetsRes.data)) {
			for (const asset of siteAssetsRes.data as SiteAssetRow[]) {
				if (asset.key === "site_logo" && asset.icon_path) {
					brandMedia.logoUrl = buildR2Url(asset.icon_path);
				}
				if (asset.key === "donate_qr" && asset.icon_path) {
					brandMedia.donateQrUrl = buildR2Url(asset.icon_path);
				}
			}
		}

		// Use Supabase data whenever rows were returned; fall back to local catalog if empty
		const hasSupabaseData =
			heroes.length > 0 ||
			items.length > 0 ||
			arcana.length > 0 ||
			enchantment.length > 0 ||
			spells.length > 0;

		return {
			catalog: hasSupabaseData
				? { heroes, items, arcana, enchantment, spells }
				: (localCatalog as AovCatalog),
			brandMedia,
		};
	} catch {
		return {
			catalog: localCatalog as AovCatalog,
			brandMedia: defaultBrandMedia,
		};
	}
}
