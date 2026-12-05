import type { Metadata } from "next";
import { PrivacyPolicyView } from "@/components/info/StaticInfoPages";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
	title: "Chính sách bảo mật | AOV WIKI — NAMLAV",
	description:
		"Chính sách bảo mật, thông tin cookie quảng cáo Google AdSense và quyền riêng tư người dùng tại AOV Wiki (namlav.me).",
};

export default function PrivacyPolicyPage() {
	return (
		<div className="min-h-screen flex flex-col bg-[var(--surface-ground)]">
			<SiteHeader />
			<PrivacyPolicyView />
			<SiteFooter />
		</div>
	);
}
