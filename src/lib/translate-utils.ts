import type { TargetLocale } from "./i18n/core";

export const TRANSLATABLE_TABLES = [
	"hero_builds",
	"hero_counters",
	"site_updates",
	"spells",
	"enchantments",
	"arcana",
] as const;

export type TranslatableTable = (typeof TRANSLATABLE_TABLES)[number];

export const TARGET_LOCALES: readonly TargetLocale[] = [
	"en",
	"th",
	"zh-TW",
	"ja",
	"es",
];

export const MAX_TRANSLATE_REFS = 25;
export const MAX_TRANSLATE_FIELD_CHARS = 2000;

const REF_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

const TARGET_LANG_LABELS: Record<TargetLocale, string> = {
	en: "English",
	th: "Thai",
	"zh-TW": "Traditional Chinese",
	ja: "Japanese",
	es: "Spanish",
};

const SIMPLE_TABLE_FIELDS: Record<
	Exclude<TranslatableTable, "arcana">,
	readonly string[]
> = {
	hero_builds: ["title", "note"],
	hero_counters: ["note"],
	site_updates: ["title", "content", "link_label"],
	spells: ["description"],
	enchantments: ["description"],
};

export interface TranslateRef {
	table: TranslatableTable;
	id: string;
}

export interface ValidatedTranslateRequest {
	targetLang: TargetLocale;
	refs: TranslateRef[];
}

export type ValidateTranslateResult =
	| { ok: true; data: ValidatedTranslateRequest }
	| { ok: false; error: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTargetLocale(value: unknown): value is TargetLocale {
	return (
		typeof value === "string" &&
		(TARGET_LOCALES as readonly string[]).includes(value)
	);
}

function isTranslatableTable(value: unknown): value is TranslatableTable {
	return (
		typeof value === "string" &&
		(TRANSLATABLE_TABLES as readonly string[]).includes(value)
	);
}

function normalizeRefId(value: unknown): string | null {
	if (typeof value === "number") {
		if (!Number.isInteger(value) || !Number.isFinite(value) || value <= 0) {
			return null;
		}
		const str = String(value);
		return REF_ID_RE.test(str) ? str : null;
	}
	if (typeof value === "string") {
		const trimmed = value.trim();
		return REF_ID_RE.test(trimmed) ? trimmed : null;
	}
	return null;
}

export function validateTranslateRequest(body: unknown): ValidateTranslateResult {
	if (!isPlainObject(body)) {
		return { ok: false, error: "Dữ liệu yêu cầu không hợp lệ." };
	}

	if (!isTargetLocale(body.targetLang)) {
		return { ok: false, error: "Ngôn ngữ đích không hợp lệ." };
	}

	if (!Array.isArray(body.refs) || body.refs.length === 0) {
		return { ok: false, error: "Danh sách refs không được để trống." };
	}

	if (body.refs.length > MAX_TRANSLATE_REFS) {
		return {
			ok: false,
			error: `Chỉ được dịch tối đa ${MAX_TRANSLATE_REFS} bản ghi mỗi lần.`,
		};
	}

	const seen = new Set<string>();
	const refs: TranslateRef[] = [];

	for (const item of body.refs) {
		if (!isPlainObject(item) || !isTranslatableTable(item.table)) {
			return { ok: false, error: "Bảng tham chiếu không hợp lệ." };
		}
		const normalizedId = normalizeRefId(item.id);
		if (!normalizedId) {
			return { ok: false, error: "Mã bản ghi không hợp lệ." };
		}
		const key = `${item.table}:${normalizedId}`;
		if (!seen.has(key)) {
			seen.add(key);
			refs.push({ table: item.table, id: normalizedId });
		}
	}

	return {
		ok: true,
		data: {
			targetLang: body.targetLang,
			refs,
		},
	};
}

function pickValidString(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	if (!trimmed || trimmed.length > MAX_TRANSLATE_FIELD_CHARS) return null;
	return trimmed;
}

export function extractTranslatableFields(
	table: TranslatableTable,
	row: unknown
): Record<string, string> {
	if (!isPlainObject(row)) return {};

	const result: Record<string, string> = {};

	if (table === "arcana") {
		if (isPlainObject(row.stats)) {
			const summary = pickValidString(row.stats.summary);
			if (summary) result.summary = summary;
		}
		return result;
	}

	if (table === "site_updates" && row.is_published !== true) {
		return result;
	}

	for (const field of SIMPLE_TABLE_FIELDS[table]) {
		const valid = pickValidString(row[field]);
		if (valid) result[field] = valid;
	}

	return result;
}

export async function sha256Hex(text: string): Promise<string> {
	const bytes = new TextEncoder().encode(text);
	const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
	return Array.from(new Uint8Array(digest), (b) =>
		b.toString(16).padStart(2, "0")
	).join("");
}

export function buildGeminiTranslationBatchPrompt(
	targetLang: TargetLocale,
	entries: Array<{ hash: string; text: string }>
): string {
	const langLabel = TARGET_LANG_LABELS[targetLang];
	const payload = JSON.stringify(entries);

	return [
		`Translate the following Vietnamese Arena of Valor (Liên Quân Mobile / RoV / 傳說對決) gaming notes and UI texts into ${langLabel} (${targetLang}).`,
		"Rules:",
		"- Keep translations natural, concise, and idiomatic for mobile MOBA players.",
		"- Preserve hero names, item/enchantment/arcana names, and standard gaming abbreviations accurately.",
		"- Never alter numeric values, percentages, cooldown seconds, or slot counts.",
		'- Return strictly valid JSON as an array of objects: [{"hash": "...", "translated": "..."}] with no extra commentary.',
		`Input JSON: ${payload}`,
	].join("\n");
}

function stripMarkdownFences(rawText: string): string {
	const trimmed = rawText.trim();
	const match = trimmed.match(/^```(?:json)?\s*\r?\n?([\s\S]*?)\r?\n?```$/i);
	return match ? match[1].trim() : trimmed;
}

export function parseGeminiTranslationResult(
	rawText: string,
	expectedHashes: string[]
): Map<string, string> {
	const result = new Map<string, string>();
	if (typeof rawText !== "string" || expectedHashes.length === 0) {
		return result;
	}

	const cleaned = stripMarkdownFences(rawText);
	if (!cleaned) return result;

	let parsed: unknown;
	try {
		parsed = JSON.parse(cleaned);
	} catch {
		return result;
	}

	const expectedSet = new Set(expectedHashes);
	const recordTranslation = (hash: unknown, translated: unknown) => {
		if (typeof hash !== "string" || !expectedSet.has(hash)) return;
		if (typeof translated !== "string") return;
		const trimmed = translated.trim();
		if (trimmed) result.set(hash, trimmed);
	};

	if (Array.isArray(parsed)) {
		for (const item of parsed) {
			if (isPlainObject(item)) {
				recordTranslation(item.hash, item.translated);
			}
		}
		return result;
	}

	if (isPlainObject(parsed)) {
		for (const [hash, translated] of Object.entries(parsed)) {
			recordTranslation(hash, translated);
		}
	}

	return result;
}
