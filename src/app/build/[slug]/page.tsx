import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuildPageView } from "@/components/build/BuildPageView";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { loadHeroBuildPageData } from "@/lib/build-data";

export async function generateMetadata({
	params,
}: {
	params: Promise<{ slug: string }>;
}): Promise<Metadata> {
	const { slug } = await params;
	const data = await loadHeroBuildPageData(slug);
	if (!data) {
		return { title: "Không tìm thấy Build tướng | AOV Wiki" };
	}
	return {
		title: `Build ${data.hero.name} (${data.hero.roleLabel}) | AOV Wiki`,
		description: `Trang bị, phù hiệu, bảng ngọc và phép phụ trợ khuyên dùng cho ${data.hero.name} Liên Quân Mobile.`,
	};
}

export default async function HeroBuildPage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const { slug } = await params;
	const data = await loadHeroBuildPageData(slug);
	if (!data) {
		notFound();
	}

	return (
		<div className="min-h-screen flex flex-col bg-[var(--surface-ground)]">
			<SiteHeader activeSection="build" />
			<BuildPageView data={data} />
			<SiteFooter />
		</div>
	);
}
