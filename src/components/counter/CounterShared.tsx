import { StarIcon } from "@/components/Icons";
import {
	type AovLane,
	type HeroSummary,
	type LaneMatchup,
	LANE_META,
} from "@/lib/aov-taxonomy";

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

export const PRIORITY_META: Record<
	1 | 2 | 3,
	{ label: string; badgeClass: string; desc: string }
> = {
	3: {
		label: "Khắc chế cứng",
		badgeClass:
			"bg-emerald-600/12 text-[var(--brand-ink)] border border-emerald-600/25",
		desc: "Ưu tiên chọn cao nhất, áp đảo trực diện bộ kỹ năng.",
	},
	2: {
		label: "Khắc chế tốt",
		badgeClass:
			"bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25",
		desc: "Lợi thế rõ rệt khi đi đường và trao đổi chiêu thức.",
	},
	1: {
		label: "Tình huống",
		badgeClass:
			"bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border border-[var(--border-default)]",
		desc: "Hiệu quả theo kèo kỹ năng hoặc đội hình giao tranh.",
	},
};

export function getLaneShortLabel(lane: AovLane): string {
	return LANE_META.find((l) => l.id === lane)?.shortLabel ?? lane;
}

export function PriorityStars({ priority }: { priority: 1 | 2 | 3 }) {
	return (
		<div
			className="inline-flex items-center gap-0.5 shrink-0"
			aria-label={`${priority} trên 3 sao`}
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
				Xóa bộ lọc tìm kiếm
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
					{heroes.length} tướng
				</span>
			</div>

			{heroes.length === 0 ? (
				<EmptyFilterState message={emptyMessage} onReset={onResetSearch} />
			) : (
				<div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-4 gap-2">
					{heroes.map((hero) => {
						const isSelected = selectedSlug === hero.slug;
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
									alt={hero.name}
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
									{hero.name}
								</span>
							</button>
						);
					})}
				</div>
			)}
		</section>
	);
}
