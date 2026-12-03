import type { I18nCatalogMap } from "./i18n/core";

export type AovCategory =
	| "heroes"
	| "items"
	| "arcana"
	| "enchantment"
	| "spells";

export interface AovEntry {
	id: string;
	slug: string;
	name: string;
	category: AovCategory;
	sub: string;
	image: string;
	/** Canonical R2/Supabase group key (hero role, item category, arcana color, enchantment faction) */
	group?: string;
	/** Arcana tier (1 | 2 | 3) */
	tier?: number;
	/** Multi-language catalog metadata from Supabase i18n JSONB */
	i18n?: I18nCatalogMap;
	/** Raw DB row ID for dynamic prose translation fallback */
	dbId?: string;
	/** Item gold price */
	price?: number | null;
	/** Spell cooldown in seconds */
	cooldown?: number | null;
	/** Raw Vietnamese prose (arcana stats.summary or enchantment/spell description) */
	description?: string | null;
}

export type AovCatalog = Record<AovCategory, AovEntry[]>;

export interface BrandMedia {
	logoUrl: string;
	donateQrUrl: string;
}

const CDN_BASE = (
	process.env.NEXT_PUBLIC_CDN_URL || "https://cdn.namlav.me"
).replace(/\/+$/, "");

export function buildR2Url(iconPath: string | null | undefined): string {
	if (!iconPath) return "";
	if (/^https?:\/\//i.test(iconPath)) return iconPath;
	return `${CDN_BASE}/${iconPath.replace(/^\/+/, "")}`;
}

export const CATEGORY_META: { id: AovCategory; label: string }[] = [
	{ id: "heroes", label: "Tướng" },
	{ id: "items", label: "Trang bị" },
	{ id: "arcana", label: "Bảng ngọc" },
	{ id: "enchantment", label: "Phù hiệu" },
	{ id: "spells", label: "Phụ trợ" },
];

export const ROLE_LABELS: Record<string, string> = {
	warrior: "Đấu sĩ",
	tanker: "Đỡ đòn",
	mage: "Pháp sư",
	assassin: "Sát thủ",
	support: "Trợ thủ",
	adc: "Xạ thủ",
};

export const ITEM_CATEGORY_LABELS: Record<string, string> = {
	ad: "Công vật lý",
	ap: "Công phép",
	defense: "Phòng thủ",
	speed: "Tốc chạy",
	jungle: "Đi rừng",
	support: "Trợ thủ",
};

export const ARCANA_COLOR_LABELS: Record<string, string> = {
	red: "Ngọc Đỏ",
	purple: "Ngọc Tím",
	green: "Ngọc Xanh",
};

export const TIER_ROMAN: Record<number, string> = {
	1: "I",
	2: "II",
	3: "III",
};

export const FACTION_LABELS: Record<string, string> = {
	"rung-nguyen-sinh": "Rừng nguyên sinh",
	"thanh-khoi-nguyen": "Thành khởi nguyên",
	"thap-quang-minh": "Tháp quang minh",
	"vuc-hon-mang": "Vực hỗn mang",
};

export type AovLane = "top" | "jungle" | "mid" | "adc" | "support";

export const LANE_IDS: AovLane[] = ["top", "jungle", "mid", "adc", "support"];

export function isAovLane(value: string | null | undefined): value is AovLane {
	return Boolean(value && LANE_IDS.includes(value as AovLane));
}

export interface HeroSummary {
	slug: string;
	name: string;
	role: string;
	roleLabel: string;
	iconUrl: string;
	i18n?: I18nCatalogMap;
}

export interface CounterPick {
	id?: string;
	hero: HeroSummary;
	priority: 1 | 2 | 3;
	sortOrder: number;
	note: string | null;
}

export interface LaneMatchup {
	lane: AovLane;
	target: HeroSummary;
	counters: CounterPick[];
}

export interface BuildCatalogItem {
	slug: string;
	name: string;
	sub: string;
	iconUrl: string;
	i18n?: I18nCatalogMap;
	price?: number | null;
}

export interface BuildItemSlot {
	slot: 1 | 2 | 3 | 4 | 5 | 6;
	item: BuildCatalogItem;
}

export interface BuildEnchantmentSlot {
	slug: string;
	name: string;
	faction: string;
	factionLabel: string;
	iconUrl: string;
	i18n?: I18nCatalogMap;
}

export interface BuildArcanaSlot {
	color: "red" | "purple" | "green" | "extra";
	slug: string;
	name: string;
	tier: number;
	count: number;
	iconUrl: string;
	i18n?: I18nCatalogMap;
}

export interface BuildSpellInfo {
	slug: string;
	name: string;
	cooldown: number | null;
	description: string | null;
	iconUrl: string;
	i18n?: I18nCatalogMap;
}

export interface HeroBuild {
	id: string;
	heroSlug: string;
	slotOrder: number;
	title: string;
	lane: AovLane | null;
	items: BuildItemSlot[];
	mainEnchantments: BuildEnchantmentSlot[];
	subEnchantments: BuildEnchantmentSlot[];
	arcana: BuildArcanaSlot[];
	arcanaTotalLevel: number;
	spell: BuildSpellInfo | null;
	note: string | null;
}


