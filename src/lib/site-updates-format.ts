export type SiteUpdateCategory =
	| "build"
	| "item"
	| "counter"
	| "feature"
	| "fix"
	| "other";

export interface RawSiteUpdateRow {
	id: number;
	title: string | null;
	content: string | null;
	category: string | null;
	link_url: string | null;
	link_label: string | null;
	published_at: string | null;
	is_published?: boolean | null;
}

export interface SiteUpdateItem {
	id: number;
	title: string;
	content: string;
	category: SiteUpdateCategory;
	categoryLabel: string;
	linkUrl: string | null;
	linkLabel: string;
	publishedAt: string;
	dateLabel: string;
}

export const UPDATE_CATEGORY_LABELS: Record<SiteUpdateCategory, string> = {
	build: "Build mới",
	item: "Trang bị",
	counter: "Khắc chế",
	feature: "Tính năng mới",
	fix: "Sửa lỗi",
	other: "Cập nhật",
};

const DATE_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
	timeZone: "Asia/Ho_Chi_Minh",
	day: "2-digit",
	month: "2-digit",
	year: "numeric",
});

function normalizeCategory(raw: string | null | undefined): SiteUpdateCategory {
	const key = (raw ?? "").trim().toLowerCase();
	if (Object.hasOwn(UPDATE_CATEGORY_LABELS, key)) {
		return key as SiteUpdateCategory;
	}
	return "other";
}

function sanitizeUpdateLink(raw: string | null | undefined): string | null {
	const trimmed = (raw ?? "").trim();
	if (!trimmed) return null;
	if (
		trimmed.startsWith("/") &&
		!trimmed.startsWith("//") &&
		!trimmed.startsWith("/\\")
	) {
		return trimmed;
	}
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol === "https:" || parsed.protocol === "http:") {
			return trimmed;
		}
	} catch {
		// Invalid URL
	}
	return null;
}

function formatVietnamDate(iso: string | null | undefined): string {
	if (!iso) return "";
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return DATE_FORMATTER.format(date);
}

export function getMaxUpdateId(items: Pick<SiteUpdateItem, "id">[]): number {
	return items.reduce((max, item) => (item.id > max ? item.id : max), 0);
}

export function normalizeSiteUpdates(
	rows: RawSiteUpdateRow[] | null | undefined,
	limit = 30
): SiteUpdateItem[] {
	if (!rows || rows.length === 0 || limit <= 0) return [];

	const items: SiteUpdateItem[] = [];
	for (const row of rows) {
		if (row.is_published === false) continue;
		const title = (row.title ?? "").trim();
		const content = (row.content ?? "").trim();
		if (!title || !content || !Number.isInteger(row.id) || row.id <= 0) {
			continue;
		}

		const category = normalizeCategory(row.category);
		items.push({
			id: row.id,
			title,
			content,
			category,
			categoryLabel: UPDATE_CATEGORY_LABELS[category],
			linkUrl: sanitizeUpdateLink(row.link_url),
			linkLabel: (row.link_label ?? "").trim() || "Xem ngay",
			publishedAt: row.published_at ?? "",
			dateLabel: formatVietnamDate(row.published_at),
		});

		if (items.length >= limit) break;
	}
	return items;
}
