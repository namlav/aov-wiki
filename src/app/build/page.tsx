import type { Metadata } from "next";
import { BuildDirectoryView } from "@/components/build/BuildDirectoryView";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { loadBuildDirectory } from "@/lib/build-data";

export const metadata: Metadata = {
	title: "Build tướng Liên Quân | NAMLAV — AoV Wiki",
	description:
		"Tra cứu nhanh trang bị, phù hiệu, bảng ngọc và phụ trợ khuyên dùng cho từng tướng Liên Quân Mobile.",
};

export default async function BuildDirectoryPage() {
	const directory = await loadBuildDirectory();
	const heroSlugsWithBuilds = Object.entries(directory.buildsByHero)
		.filter(([, list]) => list.length > 0)
		.map(([slug]) => slug);

	return (
		<div className="min-h-screen flex flex-col bg-[var(--surface-ground)]">
			<SiteHeader activeSection="build" />
			<BuildDirectoryView
				allHeroes={directory.allHeroes}
				heroSlugsWithBuilds={heroSlugsWithBuilds}
				siteLogoUrl={directory.siteLogoUrl}
			/>
			<SiteFooter />
		</div>
	);
}
