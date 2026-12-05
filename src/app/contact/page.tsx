import type { Metadata } from "next";
import { ContactView } from "@/components/info/StaticInfoPages";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
	title: "Liên hệ | AOV WIKI — NAMLAV",
	description:
		"Gửi góp ý, báo lỗi dữ liệu tướng/trang bị hoặc liên hệ hợp tác bản quyền với AOV Wiki (namlav.me).",
};

export default function ContactPage() {
	return (
		<div className="min-h-screen flex flex-col bg-[var(--surface-ground)]">
			<SiteHeader />
			<ContactView />
			<SiteFooter />
		</div>
	);
}
