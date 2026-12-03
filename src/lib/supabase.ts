import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
	I18nCatalogEntry,
	I18nCatalogMap,
	TargetLocale,
} from "./i18n/core";

export interface SupabaseQueryError {
	code?: string | null;
	message?: string | null;
	details?: string | null;
}

export interface SupabaseQueryResult<Row> {
	data: Row[] | null;
	error: SupabaseQueryError | null;
}

const TARGET_LOCALE_KEY_MAP: Record<string, TargetLocale> = {
	en: "en",
	th: "th",
	"zh-tw": "zh-TW",
	"zh-hant": "zh-TW",
	"zh-hant-tw": "zh-TW",
	ja: "ja",
	es: "es",
};

function resolveTargetLocaleKey(rawKey: string): TargetLocale | null {
	const normalized = rawKey.trim().toLowerCase().replace(/_/g, "-");
	return TARGET_LOCALE_KEY_MAP[normalized] ?? null;
}

/** Normalize and compact DB `i18n` JSONB so empty/invalid values do not bloat RSC payloads. */
export function sanitizeI18nCatalogMap(raw: unknown): I18nCatalogMap | undefined {
	if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
		return undefined;
	}

	const cleaned: I18nCatalogMap = {};
	let hasEntries = false;

	for (const [rawKey, rawVal] of Object.entries(raw)) {
		const localeKey = resolveTargetLocaleKey(rawKey);
		if (!localeKey || rawVal === null || rawVal === undefined) continue;

		if (typeof rawVal === "string") {
			const trimmed = rawVal.trim();
			if (trimmed) {
				cleaned[localeKey] = trimmed;
				hasEntries = true;
			}
			continue;
		}

		if (typeof rawVal === "object" && !Array.isArray(rawVal)) {
			const candidate = rawVal as Record<string, unknown>;
			const entry: I18nCatalogEntry = {};
			let hasField = false;

			for (const field of ["name", "description", "summary"] as const) {
				const value = candidate[field];
				if (typeof value === "string") {
					const trimmed = value.trim();
					if (trimmed) {
						entry[field] = trimmed;
						hasField = true;
					}
				}
			}

			if (hasField) {
				cleaned[localeKey] = entry;
				hasEntries = true;
			}
		}
	}

	return hasEntries ? cleaned : undefined;
}

export function isMissingI18nColumnError(
	error: SupabaseQueryError | null | undefined
): boolean {
	if (!error) return false;
	if (error.code === "42703") return true;
	const text = `${error.message ?? ""} ${error.details ?? ""}`.toLowerCase();
	return (
		text.includes("i18n") &&
		(text.includes("does not exist") || text.includes("column"))
	);
}

/** Retry without `i18n` column if Postgres returns 42703 before migration 008 runs. */
export async function selectWithI18nFallback<Row>(
	runQuery: (
		includeI18n: boolean
	) => PromiseLike<{ data: unknown; error: SupabaseQueryError | null }>
): Promise<SupabaseQueryResult<Row>> {
	const primary = await runQuery(true);
	if (!primary.error || !isMissingI18nColumnError(primary.error)) {
		return {
			data: Array.isArray(primary.data) ? (primary.data as Row[]) : null,
			error: primary.error,
		};
	}

	const fallback = await runQuery(false);
	return {
		data: Array.isArray(fallback.data) ? (fallback.data as Row[]) : null,
		error: fallback.error,
	};
}

export function getSupabaseClient(): SupabaseClient | null {
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
	if (!url || !key) return null;

	return createClient(url, key, {
		auth: { persistSession: false, autoRefreshToken: false },
	});
}

export function getSupabaseServiceClient(): SupabaseClient | null {
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
	if (!url || !key) return null;

	return createClient(url, key, {
		auth: { persistSession: false, autoRefreshToken: false },
	});
}
