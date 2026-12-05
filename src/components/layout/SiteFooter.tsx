"use client";

import Link from "next/link";
import { BrandCrestIcon } from "@/components/Icons";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { CATEGORY_META, type AovCategory } from "@/lib/aov-taxonomy";

interface SiteFooterProps {
	onSelectCategory?: (category: AovCategory) => void;
}

export function SiteFooter({ onSelectCategory }: SiteFooterProps) {
	const { messages } = useLocale();

	return (
		<footer className="bg-[var(--surface-card)] border-t border-[var(--border-default)] mt-6">
			<div className="max-w-[1140px] mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--ink-secondary)]">
				<div className="flex items-center gap-2">
					<span>{messages.footer.madeWith}</span>
					<BrandCrestIcon className="w-4 h-4 text-[var(--brand-600)]" />
					<span className="font-extrabold text-[var(--ink-primary)] tracking-tight">
						NAMLAV
					</span>
				</div>

				<nav
					aria-label={messages.footer.linksAria}
					className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
				>
					<Link
						href="/counter"
						className="hover:text-[var(--brand-600)] font-semibold text-[var(--brand-ink)] transition-colors"
					>
						{messages.sectionNav.counter}
					</Link>
					<Link
						href="/build"
						className="hover:text-[var(--brand-600)] font-semibold text-[var(--brand-ink)] transition-colors"
					>
						{messages.sectionNav.builds}
					</Link>
					{CATEGORY_META.map((cat) => {
						const label = messages.sectionNav[cat.id];
						return onSelectCategory ? (
							<button
								key={cat.id}
								type="button"
								onClick={() => onSelectCategory(cat.id)}
								className="hover:text-[var(--brand-600)] font-medium transition-colors cursor-pointer"
							>
								{label}
							</button>
						) : (
							<Link
								key={cat.id}
								href={`/?cat=${cat.id}#lookup`}
								className="hover:text-[var(--brand-600)] font-medium transition-colors"
							>
								{label}
							</Link>
						);
					})}
					<span
						aria-hidden="true"
						className="hidden sm:inline text-[var(--border-strong)]"
					>
						|
					</span>
					<Link
						href="/about"
						className="hover:text-[var(--brand-600)] font-medium transition-colors"
					>
						{messages.footer.about}
					</Link>
					<Link
						href="/contact"
						className="hover:text-[var(--brand-600)] font-medium transition-colors"
					>
						{messages.footer.contact}
					</Link>
					<Link
						href="/privacy-policy"
						className="hover:text-[var(--brand-600)] font-medium transition-colors"
					>
						{messages.footer.privacy}
					</Link>
				</nav>
			</div>
		</footer>
	);
}
