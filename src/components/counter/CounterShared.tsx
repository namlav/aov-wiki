"use client";

import { StarIcon } from "@/components/Icons";
import { useLocale } from "@/components/i18n/LocaleProvider";
import type { AovLane, HeroSummary, LaneMatchup } from "@/lib/aov-taxonomy";
import {
	formatMessage,
	type Locale,
	type Messages,
	resolveLocalizedName,
} from "@/lib/i18n";

export type CounterLaneFilter = "all" | AovLane;
export type CounterViewMode = "vs" | "my" | "sheet";

export interface TargetHeroGroup {
	target: HeroSummary;
	matchups: LaneMatchup[];
}

export interface ReverseCounterEntry {
	hero: HeroSummary;
	beats: {
		lane: AovLane;
		target: HeroSummary;
		priority: 1 | 2 | 3;
	}[];
}

const PRIORITY_BADGE_CLASS: Record<1 | 2 | 3, string> = {
	3: "bg-emerald-600/12 text-[var(--brand-ink)] border border-emerald-600/25",
	2: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25",
	1: "bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border border-[var(--border-default)]",
};

export function getPriorityMeta(
	priority: 1 | 2 | 3,
	messages: Messages
): { label: string; badgeClass: string; desc: string } {
	const key = String(priority) as "1" | "2" | "3";
	return {
		label: messages.counter.priorityLabels[key],
		badgeClass: PRIORITY_BADGE_CLASS[priority],
		desc: messages.counter.priorityDescriptions[key],
	};
}

export function getLaneShortLabel(lane: AovLane, messages: Messages): string {
	return messages.taxonomy.lanes[lane]?.shortLabel ?? lane;
}

export function getCounterHeroRoleLabel(
	hero: HeroSummary,
	locale: Locale,
	messages: Messages
): string {
	const rolesMap = messages.taxonomy.roles as Record<string, string>;
	const roleKey = (hero.role ?? "").toLowerCase();
	return (
		(roleKey && rolesMap[roleKey]) ||
		(locale === "vi" ? hero.roleLabel : "") ||
		messages.taxonomy.subtitles.heroFallback
	);
}

export function PriorityStars({ priority }: { priority: 1 | 2 | 3 }) {
	const { messages } = useLocale();
	return (
		<div
			className="inline-flex items-center gap-0.5 shrink-0"
			aria-label={formatMessage(messages.counter.priorityStarsAriaTemplate, {
				priority,
			})}
		>
			{[1, 2, 3].map((step) => {
				const filled = step <= priority;
				return (
					<StarIcon
						key={step}
						filled={filled}
						className={`w-3.5 h-3.5 ${
							filled
								? "text-amber-500 dark:text-amber-400"
								: "text-[var(--border-strong)] opacity-60"
						}`}
					/>
				);
			})}
		</div>
	);
}

export function EmptyFilterState({
	message,
	onReset,
}: {
	message: string;
	onReset: () => void;
}) {
	const { messages } = useLocale();
	return (
		<div className="py-10 text-center">
			<p className="text-sm font-medium text-[var(--ink-secondary)] mb-2">
				{message}
			</p>
			<button
				type="button"
				onClick={onReset}
				className="text-xs font-semibold text-[var(--brand-ink)] hover:underline cursor-pointer"
			>
				{messages.counter.resetSearchLabel}
			</button>
		</div>
	);
}

export function HeroSelectorGrid({
	title,
	subtitle,
	heroes,
	selectedSlug,
	emptyMessage,
	prioritizeOnMobile = false,
	onSelect,
	onResetSearch,
}: {
	title: string;
	subtitle: string;
	heroes: HeroSummary[];
	selectedSlug?: string;
	emptyMessage: string;
	prioritizeOnMobile?: boolean;
	onSelect: (slug: string) => void;
	onResetSearch: () => void;
}) {
	const { locale, messages } = useLocale();

	return (
		<section
			className={`${
				prioritizeOnMobile ? "order-1" : "order-2"
			} lg:order-1 lg:col-span-5 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4`}
		>
			<div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border-default)]">
				<div>
					<h2 className="text-sm font-bold text-[var(--ink-primary)]">{title}</h2>
					<p className="text-xs text-[var(--ink-muted)] mt-0.5">{subtitle}</p>
				</div>
				<span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] tabular-nums shrink-0">
					{formatMessage(messages.counter.heroCountBadgeTemplate, {
						count: heroes.length,
					})}
				</span>
			</div>

			{heroes.length === 0 ? (
				<EmptyFilterState message={emptyMessage} onReset={onResetSearch} />
			) : (
				<div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-4 gap-2">
					{heroes.map((hero) => {
						const isSelected = selectedSlug === hero.slug;
						const heroName = resolveLocalizedName(hero.name, hero.i18n, locale);
						return (
							<button
								key={hero.slug}
								type="button"
								onClick={() => onSelect(hero.slug)}
								aria-pressed={isSelected}
								className={`group p-2 rounded-lg flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer ${
									isSelected
										? "bg-[var(--brand-soft)] ring-2 ring-[var(--brand-600)]"
										: "bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)]"
								}`}
							>
								<img
									src={hero.iconUrl}
									alt={heroName}
									width={48}
									height={48}
									loading="lazy"
									className="w-12 h-12 rounded-lg object-cover bg-[var(--surface-card)] shrink-0"
								/>
								<span
									className={`text-xs leading-tight line-clamp-2 ${
										isSelected
											? "font-bold text-[var(--brand-ink)]"
											: "font-medium text-[var(--ink-primary)]"
									}`}
								>
									{heroName}
								</span>
							</button>
						);
					})}
				</div>
			)}
		</section>
	);
}
