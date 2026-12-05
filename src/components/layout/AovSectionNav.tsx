"use client";

import Link from "next/link";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { CATEGORY_META, type AovCategory } from "@/lib/aov-taxonomy";

type AovSectionNavItem = "all" | "counter" | "builds" | AovCategory;

interface AovSectionNavProps {
	activeItem?: AovSectionNavItem;
	onSelectAll?: () => void;
	onSelectCategory?: (category: AovCategory) => void;
	className?: string;
}

function itemClass(isActive: boolean): string {
	return `h-8 px-3.5 rounded-full inline-flex items-center text-sm shrink-0 whitespace-nowrap transition-all ${
		isActive
			? "liquid-glass-tab-active font-semibold text-white"
			: "font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12"
	}`;
}

export function AovSectionNav({
	activeItem,
	onSelectAll,
	onSelectCategory,
	className = "",
}: AovSectionNavProps) {
	const { messages } = useLocale();

	return (
		<div
			className={`relative z-10 max-w-[1140px] mx-auto px-4 mb-5 flex justify-center ${className}`.trim()}
		>
			<nav
				aria-label={messages.sectionNav.navAria}
				className="liquid-glass-nav inline-flex max-w-full items-center gap-1 p-1 rounded-full overflow-x-auto no-scrollbar"
			>
				{onSelectAll ? (
					<button
						type="button"
						onClick={onSelectAll}
						aria-current={activeItem === "all" ? "page" : undefined}
						className={`${itemClass(activeItem === "all")} cursor-pointer`}
					>
						{messages.sectionNav.all}
					</button>
				) : (
					<Link
						href="/#lookup"
						aria-current={activeItem === "all" ? "page" : undefined}
						className={itemClass(activeItem === "all")}
					>
						{messages.sectionNav.all}
					</Link>
				)}

				<Link
					href="/counter"
					aria-current={activeItem === "counter" ? "page" : undefined}
					className={itemClass(activeItem === "counter")}
				>
					{messages.sectionNav.counter}
				</Link>

				<Link
					href="/build"
					aria-current={activeItem === "builds" ? "page" : undefined}
					className={itemClass(activeItem === "builds")}
				>
					{messages.sectionNav.builds}
				</Link>

				{CATEGORY_META.map((cat) => {
					const isActive = activeItem === cat.id;
					const label = messages.sectionNav[cat.id];
					if (onSelectCategory) {
						return (
							<button
								key={cat.id}
								type="button"
								onClick={() => onSelectCategory(cat.id)}
								aria-current={isActive ? "page" : undefined}
								className={`${itemClass(isActive)} cursor-pointer`}
							>
								{label}
							</button>
						);
					}
					return (
						<Link
							key={cat.id}
							href={`/?cat=${cat.id}#lookup`}
							aria-current={isActive ? "page" : undefined}
							className={itemClass(isActive)}
						>
							{label}
						</Link>
					);
				})}
			</nav>
		</div>
	);
}
