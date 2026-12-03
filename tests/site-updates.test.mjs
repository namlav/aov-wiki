import assert from "node:assert/strict";
import test from "node:test";
import {
	getMaxUpdateId,
	normalizeSiteUpdates,
	UPDATE_CATEGORY_LABELS,
} from "../src/lib/site-updates-format.ts";

test("returns empty array for null, undefined, or empty input", () => {
	assert.deepEqual(normalizeSiteUpdates(null), []);
	assert.deepEqual(normalizeSiteUpdates(undefined), []);
	assert.deepEqual(normalizeSiteUpdates([]), []);
});

test("filters unpublished or blank rows and caps to limit", () => {
	const rows = [
		{
			id: 1,
			title: "   ",
			content: "Nội dung",
			category: "feature",
			link_url: null,
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
		{
			id: 2,
			title: "Bản tin nháp",
			content: "Chưa đăng",
			category: "build",
			link_url: null,
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: false,
		},
		{
			id: 3,
			title: "Tin 1",
			content: "Mô tả 1",
			category: "build",
			link_url: "/build",
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
		{
			id: 4,
			title: "Tin 2",
			content: "Mô tả 2",
			category: "item",
			link_url: "/?cat=items#lookup",
			link_label: "Xem trang bị",
			published_at: "2026-12-02T10:00:00Z",
			is_published: true,
		},
		{
			id: 5,
			title: "Tin 3",
			content: "Mô tả 3",
			category: "fix",
			link_url: null,
			link_label: null,
			published_at: "2026-12-01T10:00:00Z",
			is_published: true,
		},
	];
	const result = normalizeSiteUpdates(rows, 2);
	assert.equal(result.length, 2);
	assert.deepEqual(
		result.map((r) => r.id),
		[3, 4]
	);
});

test("sanitizes link_url against unsafe protocols and defaults link_label", () => {
	const rows = [
		{
			id: 10,
			title: "Build Hayate",
			content: "Mới cập nhật",
			category: "build",
			link_url: " /build/hayate ",
			link_label: "   ",
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
		{
			id: 11,
			title: "Link ngoài hợp lệ",
			content: "Mô tả",
			category: "feature",
			link_url: "https://namlav.me/counter",
			link_label: "Mở Counter",
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
		{
			id: 12,
			title: "XSS scheme",
			content: "Mô tả",
			category: "other",
			link_url: "javascript:alert(1)",
			link_label: "Nguy hiểm",
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
		{
			id: 13,
			title: "Protocol-relative",
			content: "Mô tả",
			category: "other",
			link_url: "//evil.example/phish",
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
		{
			id: 14,
			title: "Data URI",
			content: "Mô tả",
			category: "other",
			link_url: "data:text/html,<script>",
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
		{
			id: 15,
			title: "Backslash relative bypass",
			content: "Mô tả",
			category: "other",
			link_url: "/\\evil.example/phish",
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
	];
	const result = normalizeSiteUpdates(rows);
	assert.equal(result[0].linkUrl, "/build/hayate");
	assert.equal(result[0].linkLabel, "Xem ngay");
	assert.equal(result[1].linkUrl, "https://namlav.me/counter");
	assert.equal(result[1].linkLabel, "Mở Counter");
	assert.equal(result[2].linkUrl, null);
	assert.equal(result[3].linkUrl, null);
	assert.equal(result[4].linkUrl, null);
	assert.equal(result[5].linkUrl, null);
});

test("maps categories with fallback to other and formats date in Asia/Ho_Chi_Minh", () => {
	assert.equal(UPDATE_CATEGORY_LABELS.build, "Build mới");
	assert.equal(UPDATE_CATEGORY_LABELS.other, "Cập nhật");

	const rows = [
		{
			id: 20,
			title: "Unknown category",
			content: "Nội dung",
			category: "weird_value",
			link_url: null,
			link_label: null,
			published_at: "2026-12-03T18:00:00Z",
			is_published: true,
		},
		{
			id: 21,
			title: "Bad date",
			content: "Nội dung",
			category: "counter",
			link_url: null,
			link_label: null,
			published_at: "not-a-date",
			is_published: true,
		},
		{
			id: 22,
			title: "Prototype key",
			content: "Nội dung",
			category: "constructor",
			link_url: null,
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
	];
	const result = normalizeSiteUpdates(rows);
	assert.equal(result[0].category, "other");
	assert.equal(result[0].categoryLabel, "Cập nhật");
	// 2026-12-03T18:00:00Z is 2026-12-04 01:00:00 in Asia/Ho_Chi_Minh (+07:00)
	assert.equal(result[0].dateLabel, "04/12/2026");
	assert.equal(result[1].category, "counter");
	assert.equal(result[1].categoryLabel, "Khắc chế");
	assert.equal(result[1].dateLabel, "");
	assert.equal(result[2].category, "other");
	assert.equal(result[2].categoryLabel, "Cập nhật");
});

test("skips blank content, invalid ids, honors non-positive limit, and computes max update ID", () => {
	const rows = [
		{
			id: 100,
			title: "Blank content",
			content: "   ",
			category: "other",
			link_url: null,
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
		{
			id: 0,
			title: "Zero ID",
			content: "Hợp lệ",
			category: "other",
			link_url: null,
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
		{
			id: -5,
			title: "Negative ID",
			content: "Hợp lệ",
			category: "other",
			link_url: null,
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
		{
			id: 1.5,
			title: "Float ID",
			content: "Hợp lệ",
			category: "other",
			link_url: null,
			link_label: null,
			published_at: "2026-12-03T10:00:00Z",
			is_published: true,
		},
	];
	assert.deepEqual(normalizeSiteUpdates(rows), []);
	assert.deepEqual(
		normalizeSiteUpdates(
			[
				{
					id: 30,
					title: "Valid",
					content: "Nội dung",
					category: "build",
					link_url: null,
					link_label: null,
					published_at: "2026-12-03T10:00:00Z",
					is_published: true,
				},
			],
			0
		),
		[]
	);
	assert.equal(getMaxUpdateId([]), 0);
	assert.equal(
		getMaxUpdateId([{ id: 4 }, { id: 7 }, { id: 5 }]),
		7
	);
});
