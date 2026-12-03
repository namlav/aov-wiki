import { NextResponse } from "next/server";
import { loadSiteUpdates } from "@/lib/site-updates";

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
