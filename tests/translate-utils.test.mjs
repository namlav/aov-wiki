import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
	buildGeminiTranslationBatchPrompt,
	extractTranslatableFields,
	parseGeminiTranslationResult,
	sha256Hex,
	validateTranslateRequest,
} from "../src/lib/translate-utils.ts";

describe("sha256Hex", () => {
	it("produces deterministic lowercase 64-char SHA-256 hex digest", async () => {
		const a = await sha256Hex("Xin chào Liên Quân");
		const b = await sha256Hex("Xin chào Liên Quân");
		const c = await sha256Hex("Xin chào Liên Quân!");

		assert.equal(a, b);
		assert.notEqual(a, c);
		assert.match(a, /^[0-9a-f]{64}$/);

		// Known SHA-256 of "abc"
		const abc = await sha256Hex("abc");
		assert.equal(
			abc,
			"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
		);
	});
});

describe("validateTranslateRequest", () => {
	it("accepts valid targetLang and refs, coerces positive integer IDs, and deduplicates", () => {
		const uuid = "550e8400-e29b-41d4-a716-446655440000";
		const res = validateTranslateRequest({
			targetLang: "zh-TW",
			refs: [
				{ table: "hero_builds", id: `  ${uuid}  ` },
				{ table: "hero_builds", id: uuid },
				{ table: "site_updates", id: 42 },
				{ table: "site_updates", id: "42" },
				{ table: "spells", id: "toc-bien_1" },
			],
		});

		assert.equal(res.ok, true);
		if (res.ok) {
			assert.equal(res.data.targetLang, "zh-TW");
			assert.deepEqual(res.data.refs, [
				{ table: "hero_builds", id: uuid },
				{ table: "site_updates", id: "42" },
				{ table: "spells", id: "toc-bien_1" },
			]);
		}
	});

	it("accepts all 5 target languages and rejects vi or unsupported languages", () => {
		for (const lang of ["en", "th", "zh-TW", "ja", "es"]) {
			const res = validateTranslateRequest({
				targetLang: lang,
				refs: [{ table: "spells", id: "1" }],
			});
			assert.equal(res.ok, true);
		}

		for (const badLang of ["vi", "fr", "zh-tw", "", null, 123]) {
			const res = validateTranslateRequest({
				targetLang: badLang,
				refs: [{ table: "spells", id: "1" }],
			});
			assert.equal(res.ok, false);
		}
	});

	it("enforces refs bounds (1..25)", () => {
		assert.equal(
			validateTranslateRequest({ targetLang: "en", refs: [] }).ok,
			false
		);
		assert.equal(
			validateTranslateRequest({ targetLang: "en", refs: null }).ok,
			false
		);

		const maxRefs = Array.from({ length: 25 }, (_, i) => ({
			table: "spells",
			id: String(i + 1),
		}));
		assert.equal(
			validateTranslateRequest({ targetLang: "en", refs: maxRefs }).ok,
			true
		);

		const tooManyRefs = Array.from({ length: 26 }, (_, i) => ({
			table: "spells",
			id: String(i + 1),
		}));
		assert.equal(
			validateTranslateRequest({ targetLang: "en", refs: tooManyRefs }).ok,
			false
		);
	});

	it("rejects invalid table names and invalid ID characters", () => {
		assert.equal(
			validateTranslateRequest({
				targetLang: "en",
				refs: [{ table: "heroes", id: "1" }],
			}).ok,
			false
		);
		assert.equal(
			validateTranslateRequest({
				targetLang: "en",
				refs: [{ table: "contacts", id: "1" }],
			}).ok,
			false
		);
		for (const badId of ["", "   ", "1; DROP TABLE", "a/b", "a".repeat(65), 0, -5, 1.5, NaN]) {
			assert.equal(
				validateTranslateRequest({
					targetLang: "en",
					refs: [{ table: "hero_builds", id: badId }],
				}).ok,
				false
			);
		}
	});
});

describe("extractTranslatableFields", () => {
	it("extracts title and note for hero_builds", () => {
		const fields = extractTranslatableFields("hero_builds", {
			id: "uuid-1",
			title: "  Tốc đánh chí mạng  ",
			note: "Lên đồ nửa công nửa thủ.",
			hero_slug: "hayate",
		});
		assert.deepEqual(fields, {
			title: "Tốc đánh chí mạng",
			note: "Lên đồ nửa công nửa thủ.",
		});
	});

	it("extracts note for hero_counters and skips blank values", () => {
		assert.deepEqual(
			extractTranslatableFields("hero_counters", {
				id: "uuid-2",
				note: "  Giữ khoảng cách và né chiêu 2. ",
			}),
			{ note: "Giữ khoảng cách và né chiêu 2." }
		);
		assert.deepEqual(
			extractTranslatableFields("hero_counters", { id: "uuid-3", note: "   " }),
			{}
		);
	});

	it("extracts site_updates only when is_published is true", () => {
		assert.deepEqual(
			extractTranslatableFields("site_updates", {
				id: 1,
				is_published: true,
				title: "Ra mắt tính năng mới",
				content: "Chi tiết cập nhật.",
				link_label: "  Xem ngay ",
			}),
			{
				title: "Ra mắt tính năng mới",
				content: "Chi tiết cập nhật.",
				link_label: "Xem ngay",
			}
		);

		assert.deepEqual(
			extractTranslatableFields("site_updates", {
				id: 2,
				is_published: false,
				title: "Bản nháp ẩn",
				content: "Không được dịch.",
				link_label: "Ẩn",
			}),
			{}
		);
	});

	it("extracts description for spells and enchantments, and stats.summary for arcana", () => {
		assert.deepEqual(
			extractTranslatableFields("spells", {
				id: 1,
				name: "Tốc biến",
				description: " Dịch chuyển tức thời. ",
			}),
			{ description: "Dịch chuyển tức thời." }
		);

		assert.deepEqual(
			extractTranslatableFields("enchantments", {
				id: 2,
				description: "Gây thêm sát thương phép.",
			}),
			{ description: "Gây thêm sát thương phép." }
		);

		assert.deepEqual(
			extractTranslatableFields("arcana", {
				id: 3,
				stats: { summary: " +1.6% Tỉ lệ chí mạng " },
			}),
			{ summary: "+1.6% Tỉ lệ chí mạng" }
		);

		assert.deepEqual(
			extractTranslatableFields("arcana", {
				id: 4,
				stats: null,
			}),
			{}
		);
	});

	it("skips strings exceeding 2000 chars", () => {
		assert.deepEqual(
			extractTranslatableFields("hero_counters", {
				id: "uuid-long",
				note: "a".repeat(2001),
			}),
			{}
		);
	});
});

describe("Gemini prompt & parseGeminiTranslationResult", () => {
	it("builds prompt containing target language and input entries", () => {
		const prompt = buildGeminiTranslationBatchPrompt("en", [
			{ hash: "h1", text: "Lên đồ chí mạng" },
		]);
		assert.match(prompt, /English|en/);
		assert.match(prompt, /h1/);
		assert.match(prompt, /Lên đồ chí mạng/);
	});

	it("parses JSON array response and filters unknown/blank entries", () => {
		const raw = JSON.stringify([
			{ hash: "h1", translated: "  Crit build  " },
			{ hash: "h2", translated: "   " },
			{ hash: "unknown", translated: "Should ignore" },
		]);
		const map = parseGeminiTranslationResult(raw, ["h1", "h2"]);
		assert.deepEqual(Object.fromEntries(map), { h1: "Crit build" });
	});

	it("parses markdown-fenced JSON object map response", () => {
		const raw = "```json\n{\"h1\": \"Crit build\", \"h2\": \"Keep distance\", \"extra\": \"Ignore\"}\n```";
		const map = parseGeminiTranslationResult(raw, ["h1", "h2"]);
		assert.deepEqual(Object.fromEntries(map), {
			h1: "Crit build",
			h2: "Keep distance",
		});
	});

	it("returns empty map on malformed JSON", () => {
		const map = parseGeminiTranslationResult("not valid json {{{", ["h1"]);
		assert.equal(map.size, 0);
	});
});
