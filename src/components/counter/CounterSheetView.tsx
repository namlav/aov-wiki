import {
	type CounterLaneFilter,
	EmptyFilterState,
	getLaneShortLabel,
	PriorityStars,
} from "@/components/counter/CounterShared";
import type { AovLane, LaneMatchup } from "@/lib/aov-taxonomy";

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
	return (
		<section aria-label={`Bảng tổng hợp ${laneLabel}`}>
			{matchups.length === 0 ? (
				<div className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px]">
					<EmptyFilterState
						message={`Không tìm thấy kèo đấu khớp "${search}" ở ${laneLabel}.`}
						onReset={onResetSearch}
					/>
				</div>
			) : (
				<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
					{matchups.map((m) => (
						<button
							key={`${m.lane}:${m.target.slug}`}
							type="button"
							onClick={() => onSelectMatchup(m.target.slug, m.lane)}
							className="bg-[var(--surface-card)] border border-[var(--border-default)] hover:border-[var(--brand-600)] rounded-[10px] p-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
						>
							<div className="flex items-center gap-2.5 min-w-0 w-[132px] sm:w-[152px] shrink-0">
								<img
									src={m.target.iconUrl}
									alt={m.target.name}
									width={48}
									height={48}
									loading="lazy"
									className="w-12 h-12 rounded-lg object-cover bg-[var(--surface-subtle)] shrink-0"
								/>
								<div className="min-w-0">
									<div className="text-sm font-bold text-[var(--ink-primary)] truncate">
										{m.target.name}
									</div>
									<div className="text-xs text-[var(--ink-muted)] truncate">
										{activeLane === "all" ? getLaneShortLabel(m.lane) : "Đối thủ"}
									</div>
								</div>
							</div>

							<div className="grid grid-cols-3 gap-2 flex-1 min-w-0">
								{m.counters.map((pick) => (
									<div
										key={`${m.lane}:${m.target.slug}:${pick.hero.slug}`}
										className="flex flex-col items-center text-center gap-1 min-w-0"
									>
										<img
											src={pick.hero.iconUrl}
											alt={pick.hero.name}
											width={40}
											height={40}
											loading="lazy"
											className="w-10 h-10 rounded-lg object-cover bg-[var(--surface-subtle)] shrink-0"
										/>
										<span className="text-xs font-medium text-[var(--ink-primary)] truncate max-w-full">
											{pick.hero.name}
										</span>
										<PriorityStars priority={pick.priority} />
									</div>
								))}
							</div>
						</button>
					))}
				</div>
			)}
		</section>
	);
}
