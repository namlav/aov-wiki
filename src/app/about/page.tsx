import type { Metadata } from "next";
import { AboutView } from "@/components/info/StaticInfoPages";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
	title: "Giới thiệu & Miễn trừ trách nhiệm | AOV WIKI — NAMLAV",
	description:
		"Thông tin về dự án cộng đồng AOV Wiki (namlav.me), mục tiêu phát triển và tuyên bố miễn trừ trách nhiệm.",
};

export default function AboutPage() {
	return (
		<div className="min-h-screen flex flex-col bg-[var(--surface-ground)]">
			<SiteHeader />
			<AboutView />
			<SiteFooter />
		</div>
	);
}
