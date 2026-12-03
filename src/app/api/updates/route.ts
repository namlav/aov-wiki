import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import {
	normalizeSiteUpdates,
	type RawSiteUpdateRow,
	type SiteUpdateItem,
} from "@/lib/site-updates-format";
import { getSupabaseClient } from "@/lib/supabase";

async function fetchSiteUpdatesRaw(): Promise<SiteUpdateItem[]> {
	const supabase = getSupabaseClient();
	if (!supabase) return [];

	try {
		const { data, error } = await supabase
			.from("site_updates")
			.select(
				"id, title, content, category, link_url, link_label, published_at, is_published"
			)
			.eq("is_published", true)
			.order("published_at", { ascending: false })
			.order("id", { ascending: false })
			.limit(30);

		if (error || !Array.isArray(data)) return [];
		return normalizeSiteUpdates(data as RawSiteUpdateRow[], 30);
	} catch {
		return [];
	}
}

const loadSiteUpdates = unstable_cache(
	fetchSiteUpdatesRaw,
	["site-updates-v2"],
	{ revalidate: 60 }
);

export async function GET() {
	const updates = await loadSiteUpdates();
	return NextResponse.json(
		{ updates },
		{
			headers: {
				"Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
			},
		}
	);
}
