"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ExternalLinkIcon, PlatformIcon } from "@/components/Icons";
import { ContactCard } from "@/components/home/ContactCard";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { AovSectionNav } from "@/components/layout/AovSectionNav";
import { LiquidEmeraldStage } from "@/components/layout/LiquidEmeraldStage";
import { HERO_SHORTCUT_LINKS } from "@/data/namlav-links";

const CONTACT_EMAIL = "namlavofficial@gmail.com";

const OFFICIAL_CHANNELS = HERO_SHORTCUT_LINKS.filter((item) =>
	["youtube", "fanpage", "github", "tiktok"].includes(item.id)
);

const LINK_CLASS =
	"font-semibold text-[var(--brand-ink)] hover:underline underline-offset-4";

function InfoPageShell({
	title,
	subtitle,
	maxWidthClass = "max-w-[880px]",
	children,
}: {
	title: string;
	subtitle?: string;
	maxWidthClass?: string;
	children: ReactNode;
}) {
	return (
		<main className="flex-1">
			<LiquidEmeraldStage
				as="section"
				className="text-[var(--ink-on-brand)] pt-3 pb-7 md:pb-8"
			>
				<AovSectionNav />
				<div className="relative z-10 max-w-[1140px] mx-auto px-4 text-center">
					<h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(6,36,18,0.28)]">
						{title}
					</h1>
					{subtitle && (
						<p className="text-xs sm:text-sm text-[var(--ink-on-brand-muted)] mt-1">
							{subtitle}
						</p>
					)}
				</div>
			</LiquidEmeraldStage>

			<div className={`${maxWidthClass} mx-auto px-4 py-6`}>{children}</div>
		</main>
	);
}

export function PrivacyPolicyView() {
	const { locale } = useLocale();
	const isVi = locale === "vi";

	return (
		<InfoPageShell
			title={
				isVi
					? "Chính sách bảo mật — AOV Wiki (namlav.me)"
					: "Privacy Policy — AOV Wiki (namlav.me)"
			}
			subtitle={
				isVi
					? "Cập nhật lần cuối: 05/12/2026"
					: "Last updated: December 5, 2026"
			}
		>
			<article className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] p-5 sm:p-8 space-y-6 text-sm leading-relaxed text-[var(--ink-secondary)]">
				{isVi ? (
					<>
						<p className="text-[var(--ink-primary)]">
							Tại <strong>AOV Wiki (https://namlav.me)</strong>, quyền riêng tư
							của người dùng là ưu tiên hàng đầu. Tài liệu này giải thích các
							loại thông tin được thu thập và cách chúng tôi sử dụng khi bạn
							truy cập trang web.
						</p>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								1. Thông tin chúng tôi thu thập
							</h2>
							<ul className="list-disc pl-5 space-y-2">
								<li>
									<strong>Tùy chọn hiển thị cục bộ (Local Storage):</strong>{" "}
									Trang web lưu giao diện Sáng/Tối (<code>namlav-theme</code>)
									và ngôn ngữ hiển thị (<code>namlav-locale</code>) ngay trên
									trình duyệt của bạn để mang lại trải nghiệm tốt hơn. Dữ liệu
									này không định danh cá nhân bạn.
								</li>
								<li>
									<strong>Biểu mẫu liên hệ:</strong> Khi bạn chủ động gửi góp ý
									hoặc liên hệ qua biểu mẫu trên web, chúng tôi chỉ lưu các
									thông tin bạn tự nguyện cung cấp (tên, email, nội dung tin
									nhắn) để phản hồi yêu cầu của bạn.
								</li>
								<li>
									<strong>Nhật ký hệ thống (Log Files):</strong> Giống như hầu
									hết các trang web khác, hệ thống máy chủ (Cloudflare) có thể
									tự động ghi nhận thông tin kỹ thuật ẩn danh như địa chỉ IP,
									loại trình duyệt, thời gian truy cập nhằm mục đích bảo mật,
									chống spam và phân tích lưu lượng.
								</li>
							</ul>
						</section>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								2. Quảng cáo và Cookie của bên thứ ba (Google AdSense)
							</h2>
							<ul className="list-disc pl-5 space-y-2">
								<li>
									Chúng tôi sử dụng <strong>Google AdSense</strong> để hiển thị
									quảng cáo nhằm duy trì chi phí máy chủ và phát triển nội dung
									miễn phí.
								</li>
								<li>
									Google, với tư cách là nhà cung cấp bên thứ ba, sử dụng cookie
									để phân phát quảng cáo dựa trên các lượt truy cập trước đó
									của bạn vào <code>namlav.me</code> và các trang web khác trên
									Internet.
								</li>
								<li>
									Bạn có thể tắt quảng cáo được cá nhân hóa bất kỳ lúc nào tại{" "}
									<a
										href="https://adssettings.google.com/"
										target="_blank"
										rel="noopener noreferrer"
										className={LINK_CLASS}
									>
										Cài đặt quảng cáo của Google
									</a>{" "}
									hoặc tìm hiểu thêm tại{" "}
									<a
										href="https://www.aboutads.info/choices/"
										target="_blank"
										rel="noopener noreferrer"
										className={LINK_CLASS}
									>
										aboutads.info
									</a>
									.
								</li>
							</ul>
						</section>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								3. Liên kết ngoài
							</h2>
							<p>
								Trang web có chứa các liên kết dẫn đến nền tảng bên thứ ba (như
								YouTube, Spotify, GitHub, Facebook, TikTok...). Chúng tôi không
								kiểm soát và không chịu trách nhiệm về nội dung hoặc chính sách
								bảo mật của các trang web bên ngoài này.
							</p>
						</section>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								4. Quyền riêng tư của trẻ em
							</h2>
							<p>
								Chúng tôi không cố ý thu thập bất kỳ thông tin nhận dạng cá nhân
								nào từ trẻ em dưới 13 tuổi. Nếu bạn cho rằng con em mình đã cung
								cấp thông tin trên trang web, vui lòng liên hệ ngay để chúng tôi
								xóa bỏ kịp thời.
							</p>
						</section>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								5. Liên hệ
							</h2>
							<p>
								Nếu bạn có bất kỳ câu hỏi nào về Chính sách bảo mật này, vui
								lòng liên hệ qua trang{" "}
								<Link href="/contact" className={LINK_CLASS}>
									Liên hệ
								</Link>{" "}
								hoặc email:{" "}
								<a href={`mailto:${CONTACT_EMAIL}`} className={LINK_CLASS}>
									{CONTACT_EMAIL}
								</a>
								.
							</p>
						</section>
					</>
				) : (
					<>
						<p className="text-[var(--ink-primary)]">
							At <strong>AOV Wiki (https://namlav.me)</strong>, the privacy of
							our visitors is of extreme importance to us. This Privacy Policy
							document outlines the types of information collected and how we use
							it.
						</p>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								1. Information We Collect
							</h2>
							<ul className="list-disc pl-5 space-y-2">
								<li>
									<strong>Local Preferences (Local Storage):</strong> We store
									your theme preference (Light/Dark mode,{" "}
									<code>namlav-theme</code>) and selected language (
									<code>namlav-locale</code>) locally in your browser to improve
									your browsing experience. This data does not personally
									identify you.
								</li>
								<li>
									<strong>Contact Form:</strong> If you contact us directly via
									our contact form, we only store the information you voluntarily
									provide (such as your name, email address, and message) solely
									to respond to your inquiry.
								</li>
								<li>
									<strong>Log Files:</strong> Like most websites, our hosting
									provider (Cloudflare) may automatically collect standard
									non-personally identifiable log data such as IP addresses,
									browser type, and timestamps for security, spam prevention,
									and traffic analytics.
								</li>
							</ul>
						</section>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								2. Third-Party Advertising &amp; Cookies (Google AdSense)
							</h2>
							<ul className="list-disc pl-5 space-y-2">
								<li>
									We use <strong>Google AdSense</strong> to display
									advertisements that help cover hosting costs and keep AOV Wiki
									free for the community.
								</li>
								<li>
									Google, as a third-party vendor, uses cookies to serve ads
									based on your prior visits to <code>namlav.me</code> or other
									websites.
								</li>
								<li>
									Users may opt out of personalized advertising at any time by
									visiting{" "}
									<a
										href="https://adssettings.google.com/"
										target="_blank"
										rel="noopener noreferrer"
										className={LINK_CLASS}
									>
										Google Ads Settings
									</a>{" "}
									or{" "}
									<a
										href="https://www.aboutads.info/choices/"
										target="_blank"
										rel="noopener noreferrer"
										className={LINK_CLASS}
									>
										aboutads.info
									</a>
									.
								</li>
							</ul>
						</section>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								3. External Links
							</h2>
							<p>
								Our website contains links to external platforms (such as
								YouTube, Spotify, GitHub, Facebook, TikTok). We have no control
								over and assume no responsibility for the content or privacy
								practices of any third-party sites.
							</p>
						</section>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								4. Children&apos;s Information
							</h2>
							<p>
								We do not knowingly collect any Personal Identifiable
								Information from children under the age of 13. If you believe
								your child has provided such information on our website, please
								contact us immediately and we will promptly remove it.
							</p>
						</section>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								5. Contact Us
							</h2>
							<p>
								If you have any questions about this Privacy Policy, please
								reach out via our{" "}
								<Link href="/contact" className={LINK_CLASS}>
									Contact page
								</Link>{" "}
								or email us at{" "}
								<a href={`mailto:${CONTACT_EMAIL}`} className={LINK_CLASS}>
									{CONTACT_EMAIL}
								</a>
								.
							</p>
						</section>
					</>
				)}
			</article>
		</InfoPageShell>
	);
}

export function AboutView() {
	const { locale } = useLocale();
	const isVi = locale === "vi";

	return (
		<InfoPageShell
			title={
				isVi ? "Về AOV Wiki (namlav.me)" : "About AOV Wiki (namlav.me)"
			}
			subtitle={
				isVi
					? "Bách khoa toàn thư cộng đồng Liên Quân Mobile"
					: "Community Encyclopedia for Arena of Valor"
			}
		>
			<article className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] p-5 sm:p-8 space-y-6 text-sm leading-relaxed text-[var(--ink-secondary)]">
				{isVi ? (
					<>
						<p className="text-[var(--ink-primary)]">
							<strong>AOV Wiki</strong> là dự án bách khoa toàn thư cộng đồng
							dành cho người chơi{" "}
							<strong>Liên Quân Mobile (Arena of Valor)</strong>, được xây dựng
							và phát triển bởi <strong>Nam Lav</strong>.
						</p>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								Mục tiêu của chúng tôi
							</h2>
							<p>
								Cung cấp một công cụ tra cứu nhanh, gọn, dễ dùng trên cả điện
								thoại lẫn máy tính, giúp game thủ nắm bắt thông tin trận đấu chỉ
								trong vài giây:
							</p>
							<ul className="list-disc pl-5 space-y-2">
								<li>
									Tra cứu đầy đủ danh sách tướng, trang bị, bảng ngọc, phù hiệu
									và phép bổ trợ.
								</li>
								<li>
									Tham khảo lối lên đồ khuyên dùng (Build) và hướng dẫn khắc chế
									tướng (Counter) theo từng chất tướng.
								</li>
								<li>
									Hỗ trợ đa ngôn ngữ nhằm kết nối cộng đồng người chơi Liên Quân
									Mobile / RoV / 傳說對決 quốc tế.
								</li>
							</ul>
						</section>

						<section className="space-y-2 pt-2 border-t border-[var(--border-default)]">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								Tuyên bố miễn trừ trách nhiệm (Disclaimer)
							</h2>
							<p>
								AOV Wiki (<code>namlav.me</code>) là một trang web cộng đồng{" "}
								<strong>phi chính thức</strong>, không liên kết, không được tài
								trợ hay xác nhận bởi <strong>Garena</strong>,{" "}
								<strong>Level Infinite</strong>,{" "}
								<strong>TiMi Studio Group</strong> hay{" "}
								<strong>Tencent Games</strong>. Mọi hình ảnh, biểu tượng, tên
								tướng, trang bị và tài sản liên quan đến trò chơi đều thuộc bản
								quyền của chủ sở hữu tương ứng. Toàn bộ dữ liệu trên trang chỉ
								mang tính chất tham khảo và phục vụ cộng đồng game thủ.
							</p>
						</section>
					</>
				) : (
					<>
						<p className="text-[var(--ink-primary)]">
							<strong>AOV Wiki</strong> is a community-driven encyclopedia for{" "}
							<strong>Arena of Valor (Liên Quân Mobile)</strong> players,
							created and maintained by <strong>Nam Lav</strong>.
						</p>

						<section className="space-y-2">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								Our Mission
							</h2>
							<p>
								To provide a fast, clean, and mobile-friendly lookup tool that
								helps players access in-game knowledge in seconds:
							</p>
							<ul className="list-disc pl-5 space-y-2">
								<li>
									Comprehensive database of heroes, items, arcana, enchantments,
									and talents.
								</li>
								<li>Curated hero builds and matchup/counter guides.</li>
								<li>
									Multi-language support for the global Arena of Valor / RoV /
									傳說對決 community.
								</li>
							</ul>
						</section>

						<section className="space-y-2 pt-2 border-t border-[var(--border-default)]">
							<h2 className="text-base font-bold text-[var(--ink-primary)]">
								Disclaimer
							</h2>
							<p>
								AOV Wiki (<code>namlav.me</code>) is an{" "}
								<strong>unofficial</strong> fan-made community project and is
								not affiliated with, endorsed, or sponsored by{" "}
								<strong>Garena</strong>, <strong>Level Infinite</strong>,{" "}
								<strong>TiMi Studio Group</strong>, or{" "}
								<strong>Tencent Games</strong>. All game images, icons, hero
								names, items, and related assets are the property of their
								respective copyright owners. All information on this site is
								provided for informational and community reference purposes
								only.
							</p>
						</section>
					</>
				)}
			</article>
		</InfoPageShell>
	);
}

export function ContactView() {
	const { locale } = useLocale();
	const isVi = locale === "vi";

	return (
		<InfoPageShell
			title={isVi ? "Liên hệ với AOV Wiki" : "Contact AOV Wiki"}
			subtitle={
				isVi
					? "Góp ý, báo lỗi dữ liệu hoặc trao đổi bản quyền"
					: "Suggestions, data corrections, bug reports, or inquiries"
			}
			maxWidthClass="max-w-[960px]"
		>
			<div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
				<section className="lg:col-span-7 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
					<p className="text-[var(--ink-primary)]">
						{isVi
							? "Bạn phát hiện sai sót về chỉ số tướng/trang bị, muốn đóng góp cách lên đồ mới, báo lỗi kỹ thuật, hoặc cần trao đổi về bản quyền và hợp tác? Hãy gửi tin nhắn trực tiếp qua biểu mẫu bên cạnh hoặc liên hệ qua các kênh chính thức của Nam Lav:"
							: "Found outdated hero/item stats, want to suggest a new build, report a bug, or have a copyright/partnership inquiry? Send us a message using the form or reach out through Nam Lav's official channels:"}
					</p>

					<ul className="space-y-2">
						<li>
							<strong>Email:</strong>{" "}
							<a href={`mailto:${CONTACT_EMAIL}`} className={LINK_CLASS}>
								{CONTACT_EMAIL}
							</a>
						</li>
						<li>
							<strong>
								{isVi ? "Thời gian phản hồi:" : "Response Time:"}
							</strong>{" "}
							{isVi
								? "Thường trong vòng 24 – 48 giờ làm việc."
								: "Typically within 24 – 48 business hours."}
						</li>
					</ul>

					<div className="pt-2 border-t border-[var(--border-default)]">
						<h2 className="text-sm font-bold text-[var(--ink-primary)] mb-3">
							{isVi ? "Các kênh chính thức" : "Official Channels"}
						</h2>
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
							{OFFICIAL_CHANNELS.map((item) => (
								<a
									key={item.id}
									href={item.href}
									target="_blank"
									rel="noopener noreferrer"
									className="h-10 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] flex items-center justify-between gap-2 transition-colors"
								>
									<span className="inline-flex items-center gap-2 min-w-0">
										<PlatformIcon
											platform={item.platform}
											className="w-4 h-4 shrink-0"
										/>
										<span className="text-xs font-semibold text-[var(--ink-primary)] truncate">
											{item.label}
										</span>
									</span>
									<ExternalLinkIcon className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
								</a>
							))}
						</div>
					</div>
				</section>

				<div className="lg:col-span-5">
					<ContactCard />
				</div>
			</div>
		</InfoPageShell>
	);
}
