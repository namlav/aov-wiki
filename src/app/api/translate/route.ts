import { NextResponse } from "next/server";
import { getSupabaseClient, getSupabaseServiceClient } from "@/lib/supabase";
import {
	buildGeminiTranslationBatchPrompt,
	extractTranslatableFields,
	parseGeminiTranslationResult,
	sha256Hex,
	type TranslatableTable,
	validateTranslateRequest,
} from "@/lib/translate-utils";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const GEMINI_TIMEOUT_MS = 8000;
const UUID_RE =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INTEGER_ID_RE = /^[1-9]\d*$/;

const rateLimitStore = new Map<string, number[]>();

const TABLE_SELECT_COLUMNS: Record<TranslatableTable, string> = {
	hero_builds: "id, title, note",
	hero_counters: "id, note",
	site_updates: "id, title, content, link_label, is_published",
	spells: "id, description",
	enchantments: "id, description",
	arcana: "id, stats",
};

const UUID_PK_TABLES = new Set<TranslatableTable>([
	"hero_builds",
	"hero_counters",
]);

function getClientIp(request: Request): string {
	const cfIp = request.headers.get("cf-connecting-ip")?.trim();
	if (cfIp) return cfIp;
	const forwarded = request.headers.get("x-forwarded-for");
	if (forwarded) {
		const first = forwarded.split(",")[0]?.trim();
		if (first) return first;
	}
	return "unknown";
}

function isRateLimited(ip: string, now: number): boolean {
	const cutoff = now - RATE_LIMIT_WINDOW_MS;
	for (const [key, timestamps] of rateLimitStore.entries()) {
		const active = timestamps.filter((t) => t > cutoff);
		if (active.length === 0) {
			rateLimitStore.delete(key);
		} else if (active.length !== timestamps.length) {
			rateLimitStore.set(key, active);
		}
	}

	const recent = (rateLimitStore.get(ip) ?? []).filter((t) => t > cutoff);
	if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
		rateLimitStore.set(ip, recent);
		return true;
	}
	recent.push(now);
	rateLimitStore.set(ip, recent);
	return false;
}

function filterQueryIds(table: TranslatableTable, ids: string[]): string[] {
	const pattern = UUID_PK_TABLES.has(table) ? UUID_RE : INTEGER_ID_RE;
	return ids.filter((id) => pattern.test(id));
}

async function fetchTableRows(
	supabase: NonNullable<ReturnType<typeof getSupabaseClient>>,
	table: TranslatableTable,
	ids: string[]
): Promise<Array<Record<string, unknown>>> {
	const queryIds = filterQueryIds(table, ids);
	if (queryIds.length === 0) return [];

	try {
		const baseQuery = supabase
			.from(table)
			.select(TABLE_SELECT_COLUMNS[table])
			.in("id", queryIds);
		const finalQuery =
			table === "site_updates"
				? baseQuery.eq("is_published", true)
				: baseQuery;

		const { data, error } = await finalQuery;
		if (error || !Array.isArray(data)) return [];
		return data as unknown as Array<Record<string, unknown>>;
	} catch {
		return [];
	}
}

function extractGeminiCandidateText(payload: unknown): string {
	if (typeof payload !== "object" || payload === null) return "";
	const candidates = (payload as { candidates?: unknown }).candidates;
	if (!Array.isArray(candidates) || candidates.length === 0) return "";
	const first = candidates[0] as {
		content?: { parts?: Array<{ text?: unknown }> };
	};
	const parts = first?.content?.parts;
	if (!Array.isArray(parts)) return "";
	return parts
		.map((part) => (typeof part?.text === "string" ? part.text : ""))
		.join("")
		.trim();
}

export async function POST(request: Request) {
	const clientIp = getClientIp(request);
	if (isRateLimited(clientIp, Date.now())) {
		return NextResponse.json(
			{
				ok: false,
				error: "Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.",
			},
			{ status: 429 }
		);
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{ ok: false, error: "Dữ liệu JSON không hợp lệ." },
			{ status: 400 }
		);
	}

	const validation = validateTranslateRequest(body);
	if (!validation.ok) {
		return NextResponse.json(
			{ ok: false, error: validation.error },
			{ status: 400 }
		);
	}

	const supabase = getSupabaseClient();
	if (!supabase) {
		return NextResponse.json({
			ok: true,
			translations: {},
			fallback: true,
		});
	}

	const { targetLang, refs } = validation.data;

	const idsByTable = new Map<TranslatableTable, string[]>();
	for (const ref of refs) {
		const list = idsByTable.get(ref.table) ?? [];
		list.push(ref.id);
		idsByTable.set(ref.table, list);
	}

	const tableEntries = Array.from(idsByTable.entries());
	const tableResults = await Promise.all(
		tableEntries.map(async ([table, ids]) => ({
			table,
			rows: await fetchTableRows(supabase, table, ids),
		}))
	);

	let matchedRowCount = 0;
	const extractedByRef = new Map<
		string,
		Array<{ field: string; text: string; hash: string }>
	>();
	const uniqueTexts = new Map<string, string>();

	for (const { table, rows } of tableResults) {
		for (const row of rows) {
			if (row.id === null || row.id === undefined) continue;
			matchedRowCount += 1;

			const fields = extractTranslatableFields(table, row);
			const fieldEntries = Object.entries(fields);
			if (fieldEntries.length === 0) continue;

			const refKey = `${table}:${String(row.id)}`;
			const hashedFields = await Promise.all(
				fieldEntries.map(async ([field, text]) => {
					const hash = await sha256Hex(text);
					if (!uniqueTexts.has(hash)) {
						uniqueTexts.set(hash, text);
					}
					return { field, text, hash };
				})
			);
			extractedByRef.set(refKey, hashedFields);
		}
	}

	if (matchedRowCount === 0) {
		return NextResponse.json(
			{ ok: false, error: "Không tìm thấy bản ghi hợp lệ." },
			{ status: 400 }
		);
	}

	if (uniqueTexts.size === 0) {
		return NextResponse.json({
			ok: true,
			translations: {},
			cached: 0,
			translated: 0,
			fallback: false,
		});
	}

	const uniqueHashes = Array.from(uniqueTexts.keys());
	const resolvedByHash = new Map<string, string>();

	try {
		const { data: cacheRows, error: cacheError } = await supabase
			.from("translation_cache")
			.select("source_hash, translated_text")
			.eq("target_lang", targetLang)
			.in("source_hash", uniqueHashes);

		if (!cacheError && Array.isArray(cacheRows)) {
			for (const row of cacheRows as Array<{
				source_hash?: unknown;
				translated_text?: unknown;
			}>) {
				if (
					typeof row.source_hash === "string" &&
					typeof row.translated_text === "string"
				) {
					const trimmed = row.translated_text.trim();
					if (trimmed) {
						resolvedByHash.set(row.source_hash, trimmed);
					}
				}
			}
		}
	} catch {
		// Fallback gracefully when cache read fails
	}

	const cacheHitCount = resolvedByHash.size;
	const misses = Array.from(uniqueTexts.entries())
		.filter(([hash]) => !resolvedByHash.has(hash))
		.map(([hash, text]) => ({ hash, text }));

	let geminiHitCount = 0;
	const geminiApiKey = process.env.GEMINI_API_KEY?.trim();

	if (misses.length > 0 && geminiApiKey) {
		try {
			const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash-lite";
			const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
			const prompt = buildGeminiTranslationBatchPrompt(targetLang, misses);

			const geminiRes = await fetch(endpoint, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"x-goog-api-key": geminiApiKey,
				},
				body: JSON.stringify({
					contents: [{ parts: [{ text: prompt }] }],
					generationConfig: {
						responseMimeType: "application/json",
						temperature: 0.2,
					},
				}),
				signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
			});

			if (geminiRes.ok) {
				const geminiJson: unknown = await geminiRes.json();
				const rawText = extractGeminiCandidateText(geminiJson);
				const parsedMap = parseGeminiTranslationResult(
					rawText,
					misses.map((m) => m.hash)
				);

				for (const [hash, translatedText] of parsedMap.entries()) {
					resolvedByHash.set(hash, translatedText);
					geminiHitCount += 1;
				}

				if (parsedMap.size > 0) {
					const serviceSupabase = getSupabaseServiceClient();
					if (serviceSupabase) {
						const upsertRows = Array.from(parsedMap.entries()).map(
							([source_hash, translated_text]) => ({
								source_hash,
								target_lang: targetLang,
								source_text: uniqueTexts.get(source_hash) ?? "",
								translated_text,
							})
						);
						await serviceSupabase
							.from("translation_cache")
							.upsert(upsertRows, { onConflict: "source_hash,target_lang" });
					}
				}
			}
		} catch {
			// Fallback gracefully to Vietnamese text on Gemini timeout/error
		}
	}

	const translations: Record<string, Record<string, string>> = {};
	for (const [refKey, fieldEntries] of extractedByRef.entries()) {
		const translatedFields: Record<string, string> = {};
		for (const { field, text, hash } of fieldEntries) {
			translatedFields[field] = resolvedByHash.get(hash) ?? text;
		}
		translations[refKey] = translatedFields;
	}

	const missesRemaining = uniqueHashes.length - resolvedByHash.size;

	return NextResponse.json({
		ok: true,
		translations,
		cached: cacheHitCount,
		translated: geminiHitCount,
		fallback: missesRemaining > 0,
	});
}
