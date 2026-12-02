import Link from "next/link";
import { BrandCrestIcon } from "@/components/Icons";
import { CATEGORY_META, type AovCategory } from "@/lib/aov-taxonomy";

interface SiteFooterProps {
	onSelectCategory?: (category: AovCategory) => void;
}

export function SiteFooter({ onSelectCategory }: SiteFooterProps) {
	return (
		<footer className="bg-[var(--surface-card)] border-t border-[var(--border-default)] mt-6">
			<div className="max-w-[1140px] mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--ink-secondary)]">
				<div className="flex items-center gap-2">
					<span>AOV WIKI is contributed by</span>
					<BrandCrestIcon className="w-4 h-4 text-[var(--brand-600)]" />
					<span className="font-extrabold text-[var(--ink-primary)] tracking-tight">
						NAMLAV
					</span>
				</div>

				<div className="flex flex-wrap items-center justify-center gap-4">
					<Link
						href="/counter"
						className="hover:text-[var(--brand-600)] font-semibold text-[var(--brand-ink)] transition-colors"
					>
						Khắc chế
					</Link>
					<Link
						href="/build"
						className="hover:text-[var(--brand-600)] font-semibold text-[var(--brand-ink)] transition-colors"
					>
						Builds
					</Link>
					{CATEGORY_META.map((cat) =>
						onSelectCategory ? (
							<button
								key={cat.id}
								type="button"
								onClick={() => onSelectCategory(cat.id)}
								className="hover:text-[var(--brand-600)] font-medium transition-colors cursor-pointer"
							>
								{cat.label}
							</button>
						) : (
							<Link
								key={cat.id}
								href={`/?cat=${cat.id}#lookup`}
								className="hover:text-[var(--brand-600)] font-medium transition-colors"
							>
								{cat.label}
							</Link>
						)
					)}
				</div>
			</div>
		</footer>
	);
}
