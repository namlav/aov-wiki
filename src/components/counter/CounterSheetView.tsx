"use client";

import {
	type CounterLaneFilter,
	EmptyFilterState,
	getLaneShortLabel,
	PriorityStars,
} from "@/components/counter/CounterShared";
import { useLocale } from "@/components/i18n/LocaleProvider";
import type { AovLane, LaneMatchup } from "@/lib/aov-taxonomy";
import { formatMessage, resolveLocalizedName } from "@/lib/i18n";

interface CounterSheetViewProps {
	matchups: LaneMatchup[];
	activeLane: CounterLaneFilter;
	laneLabel: string;
	search: string;
	onResetSearch: () => void;
	onSelectMatchup: (targetSlug: string, targetLane: AovLane) => void;
}

export function CounterSheetView({
	matchups,
	activeLane,
	laneLabel,
	search,
	onResetSearch,
	onSelectMatchup,
}: CounterSheetViewProps) {
	const { locale, messages } = useLocale();

	return (
		<section
			aria-label={formatMessage(messages.counter.sheetAriaTemplate, {
				lane: laneLabel,
			})}
		>
			{matchups.length === 0 ? (
				<div className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px]">
					<EmptyFilterState
						message={formatMessage(messages.counter.sheetEmptyTemplate, {
							query: search,
							lane: laneLabel,
						})}
						onReset={onResetSearch}
					/>
				</div>
			) : (
				<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
					{matchups.map((m) => {
						const targetName = resolveLocalizedName(
							m.target.name,
							m.target.i18n,
							locale
						);
						return (
							<button
								key={`${m.lane}:${m.target.slug}`}
								type="button"
								onClick={() => onSelectMatchup(m.target.slug, m.lane)}
								className="bg-[var(--surface-card)] border border-[var(--border-default)] hover:border-[var(--brand-600)] rounded-[10px] p-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
							>
								<div className="flex items-center gap-2.5 min-w-0 w-[132px] sm:w-[152px] shrink-0">
									<img
										src={m.target.iconUrl}
										alt={targetName}
										width={48}
										height={48}
										loading="lazy"
										className="w-12 h-12 rounded-lg object-cover bg-[var(--surface-subtle)] shrink-0"
									/>
									<div className="min-w-0">
										<div className="text-sm font-bold text-[var(--ink-primary)] truncate">
											{targetName}
										</div>
										<div className="text-xs text-[var(--ink-muted)] truncate">
											{activeLane === "all"
												? getLaneShortLabel(m.lane, messages)
												: messages.counter.sheetEnemyFallback}
										</div>
									</div>
								</div>

								<div className="grid grid-cols-3 gap-2 flex-1 min-w-0">
									{m.counters.map((pick) => {
										const pickName = resolveLocalizedName(
											pick.hero.name,
											pick.hero.i18n,
											locale
										);
										return (
											<div
												key={`${m.lane}:${m.target.slug}:${pick.hero.slug}`}
												className="flex flex-col items-center text-center gap-1 min-w-0"
											>
												<img
													src={pick.hero.iconUrl}
													alt={pickName}
													width={40}
													height={40}
													loading="lazy"
													className="w-10 h-10 rounded-lg object-cover bg-[var(--surface-subtle)] shrink-0"
												/>
												<span className="text-xs font-medium text-[var(--ink-primary)] truncate max-w-full">
													{pickName}
												</span>
												<PriorityStars priority={pick.priority} />
											</div>
										);
									})}
								</div>
							</button>
						);
					})}
				</div>
			)}
		</section>
	);
}
