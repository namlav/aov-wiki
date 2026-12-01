"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
	CheckIcon,
	CloseIcon,
	GridIcon,
	SearchIcon,
	ShareIcon,
	StarIcon,
	SwapIcon,
} from "@/components/Icons";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LiquidEmeraldStage } from "@/components/layout/LiquidEmeraldStage";
import {
	type AovLane,
	CATEGORY_META,
	type CounterHeroInfo,
	type LaneMatchup,
	LANE_LABELS,
	LANE_META,
	normalizeVietnamese,
} from "@/lib/aov-taxonomy";
import type { CounterCatalog } from "@/lib/counter-data";

export type CounterLaneFilter = "all" | AovLane;
export type CounterViewMode = "vs" | "my" | "sheet";

interface CounterExplorerProps {
	catalog: CounterCatalog;
	initialLane: CounterLaneFilter;
	initialHeroSlug?: string;
	initialMode: CounterViewMode;
}

interface TargetHeroGroup {
	target: CounterHeroInfo;
	matchups: LaneMatchup[];
}

interface ReverseCounterEntry {
	hero: CounterHeroInfo;
	beats: {
		lane: AovLane;
		target: CounterHeroInfo;
		priority: 1 | 2 | 3;
	}[];
}

const LANE_ORDER: AovLane[] = ["top", "jungle", "mid", "adc", "support"];

const LANE_SHORT_LABELS: Record<AovLane, string> = {
	top: "Tà Thần",
	jungle: "Rừng",
	mid: "Giữa",
	adc: "Xạ Thủ",
	support: "Trợ Thủ",
};

const PRIORITY_META: Record<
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

function PriorityStars({ priority }: { priority: 1 | 2 | 3 }) {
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

function groupMatchupsByTarget(matchups: LaneMatchup[]): TargetHeroGroup[] {
	const map = new Map<string, TargetHeroGroup>();
	for (const m of matchups) {
		const existing = map.get(m.target.slug);
		if (existing) {
			existing.matchups.push(m);
		} else {
			map.set(m.target.slug, {
				target: m.target,
				matchups: [m],
			});
		}
	}
	return Array.from(map.values());
}

export function CounterExplorer({
	catalog,
	initialLane,
	initialHeroSlug,
	initialMode,
}: CounterExplorerProps) {
	const [activeLane, setActiveLane] = useState<CounterLaneFilter>(initialLane);
	const [mode, setMode] = useState<CounterViewMode>(initialMode);
	const [search, setSearch] = useState("");
	const [copied, setCopied] = useState(false);

	const allMatchups = useMemo<LaneMatchup[]>(
		() => LANE_ORDER.flatMap((lane) => catalog.lanes[lane] ?? []),
		[catalog]
	);

	const allUniqueTargetCount = useMemo(
		() => new Set(allMatchups.map((m) => m.target.slug)).size,
		[allMatchups]
	);

	const laneMatchups = useMemo<LaneMatchup[]>(
		() =>
			activeLane === "all" ? allMatchups : (catalog.lanes[activeLane] ?? []),
		[activeLane, allMatchups, catalog]
	);

	const targetGroups = useMemo<TargetHeroGroup[]>(
		() => groupMatchupsByTarget(laneMatchups),
		[laneMatchups]
	);

	// Reverse lookup map for "Tướng của bạn" mode in the active lane / all lanes
	const reverseEntries = useMemo<ReverseCounterEntry[]>(() => {
		const map = new Map<string, ReverseCounterEntry>();
		for (const m of laneMatchups) {
			for (const pick of m.counters) {
				const existing = map.get(pick.hero.slug) ?? {
					hero: pick.hero,
					beats: [],
				};
				existing.beats.push({
					lane: m.lane,
					target: m.target,
					priority: pick.priority,
				});
				map.set(pick.hero.slug, existing);
			}
		}
		return Array.from(map.values())
			.map((entry) => ({
				...entry,
				beats: entry.beats.sort(
					(a, b) =>
						b.priority - a.priority ||
						a.target.name.localeCompare(b.target.name, "vi")
				),
			}))
			.sort(
				(a, b) =>
					b.beats.length - a.beats.length ||
					a.hero.name.localeCompare(b.hero.name, "vi")
			);
	}, [laneMatchups]);

	const resolveDefaultSlug = (
		targetLane: CounterLaneFilter,
		targetMode: CounterViewMode,
		preferred?: string
	): string => {
		const matchups =
			targetLane === "all" ? allMatchups : (catalog.lanes[targetLane] ?? []);
		if (targetMode === "my") {
			const counterSlugs = new Set<string>();
			for (const m of matchups) {
				for (const c of m.counters) counterSlugs.add(c.hero.slug);
			}
			if (preferred && counterSlugs.has(preferred)) return preferred;
			return matchups[0]?.counters[0]?.hero.slug ?? "";
		}
		if (preferred && matchups.some((m) => m.target.slug === preferred)) {
			return preferred;
		}
		return matchups[0]?.target.slug ?? "";
	};

	const [selectedSlug, setSelectedSlug] = useState<string>(() =>
		resolveDefaultSlug(initialLane, initialMode, initialHeroSlug)
	);

	const hasHydrated = useRef(false);

	useEffect(() => {
		if (!hasHydrated.current) {
			hasHydrated.current = true;
			return;
		}
		const params = new URLSearchParams();
		params.set("lane", activeLane);
		if (mode !== "vs") {
			params.set("mode", mode);
		}
		if (mode === "vs" && selectedSlug) {
			params.set("enemy", selectedSlug);
		} else if (mode === "my" && selectedSlug) {
			params.set("hero", selectedSlug);
		}
		const nextUrl = `/counter?${params.toString()}`;
		window.history.replaceState(null, "", nextUrl);
	}, [activeLane, mode, selectedSlug]);

	const handleLaneChange = (lane: CounterLaneFilter) => {
		setActiveLane(lane);
		setSelectedSlug((prev) => resolveDefaultSlug(lane, mode, prev));
	};

	const handleModeChange = (nextMode: CounterViewMode) => {
		setMode(nextMode);
		if (nextMode !== "sheet") {
			setSelectedSlug((prev) => resolveDefaultSlug(activeLane, nextMode, prev));
		}
	};

	const jumpToEnemy = (targetSlug: string, targetLane?: AovLane) => {
		if (targetLane && activeLane !== "all") {
			setActiveLane(targetLane);
		}
		setMode("vs");
		setSelectedSlug(targetSlug);
	};

	const jumpToMyHero = (heroSlug: string) => {
		const isCounterInScope = reverseEntries.some(
			(e) => e.hero.slug === heroSlug
		);
		if (isCounterInScope) {
			setMode("my");
			setSelectedSlug(heroSlug);
			return;
		}
		if (laneMatchups.some((m) => m.target.slug === heroSlug)) {
			setMode("vs");
			setSelectedSlug(heroSlug);
		}
	};

	const normalizedQuery = normalizeVietnamese(search);

	const filteredTargetGroups = useMemo<TargetHeroGroup[]>(() => {
		if (!normalizedQuery) return targetGroups;
		return targetGroups.filter(
			(g) =>
				normalizeVietnamese(g.target.name).includes(normalizedQuery) ||
				g.target.slug.includes(normalizedQuery)
		);
	}, [targetGroups, normalizedQuery]);

	const filteredSheetMatchups = useMemo<LaneMatchup[]>(() => {
		if (!normalizedQuery) return laneMatchups;
		return laneMatchups.filter(
			(m) =>
				normalizeVietnamese(m.target.name).includes(normalizedQuery) ||
				m.target.slug.includes(normalizedQuery) ||
				m.counters.some((c) =>
					normalizeVietnamese(c.hero.name).includes(normalizedQuery)
				)
		);
	}, [laneMatchups, normalizedQuery]);

	const filteredReverse = useMemo<ReverseCounterEntry[]>(() => {
		if (!normalizedQuery) return reverseEntries;
		return reverseEntries.filter(
			(entry) =>
				normalizeVietnamese(entry.hero.name).includes(normalizedQuery) ||
				entry.hero.slug.includes(normalizedQuery)
		);
	}, [reverseEntries, normalizedQuery]);

	const activeTargetGroup = useMemo<TargetHeroGroup | null>(() => {
		return (
			targetGroups.find((g) => g.target.slug === selectedSlug) ??
			targetGroups[0] ??
			null
		);
	}, [targetGroups, selectedSlug]);

	const activeReverse = useMemo<ReverseCounterEntry | null>(() => {
		return (
			reverseEntries.find((e) => e.hero.slug === selectedSlug) ??
			reverseEntries[0] ??
			null
		);
	}, [reverseEntries, selectedSlug]);

	const myHeroWeaknessesList = useMemo<LaneMatchup[]>(() => {
		if (!activeReverse) return [];
		return laneMatchups.filter((m) => m.target.slug === activeReverse.hero.slug);
	}, [laneMatchups, activeReverse]);

	const handleCopyShareLink = async () => {
		try {
			await navigator.clipboard.writeText(window.location.href);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1800);
		} catch {
			// Clipboard API unavailable in restricted contexts
		}
	};

	const activeLaneMeta =
		activeLane === "all"
			? {
					id: "all" as const,
					label: "Tất cả",
					shortLabel: "Tất cả",
					subtitle: "Toàn bộ 5 vị trí đường trên bản đồ",
				}
			: (LANE_META.find((l) => l.id === activeLane) ?? LANE_META[0]);

	const totalLaneSuggestions = useMemo(
		() => laneMatchups.reduce((sum, m) => sum + m.counters.length, 0),
		[laneMatchups]
	);

	return (
		<>
			{/* Emerald Liquid Glass Hero + Lane Switcher */}
			<LiquidEmeraldStage
				as="section"
				className="text-[var(--ink-on-brand)] pt-3 pb-7 md:pb-8"
			>
				{/* Cross-section Floating Glass Pill Bar */}
				<div className="relative z-10 max-w-[1140px] mx-auto px-4 mb-5 flex justify-center">
					<nav
						aria-label="Danh mục AOV Wiki"
						className="liquid-glass-nav inline-flex max-w-full items-center gap-1 p-1 rounded-full overflow-x-auto no-scrollbar"
					>
						<Link
							href="/#lookup"
							className="h-8 px-3.5 rounded-full inline-flex items-center text-sm shrink-0 font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12 transition-all"
						>
							Tất cả
						</Link>
						{CATEGORY_META.map((cat) => (
							<Link
								key={cat.id}
								href={`/?cat=${cat.id}#lookup`}
								className="h-8 px-3.5 rounded-full inline-flex items-center text-sm shrink-0 font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12 transition-all"
							>
								{cat.label}
							</Link>
						))}
						<span className="h-8 px-3.5 rounded-full inline-flex items-center text-sm shrink-0 liquid-glass-tab-active font-semibold text-white">
							Khắc chế
						</span>
					</nav>
				</div>

				{/* Unified Logo + Title + 5-Lane Switcher with "Tất cả" */}
				<div className="relative z-10 max-w-[1140px] mx-auto px-4 flex flex-col items-center text-center">
					<div className="flex items-center justify-center gap-3.5 sm:gap-4 mb-3">
						<BrandLogo src={catalog.siteLogoUrl} alt="Logo AOV WIKI" />
						<h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(6,36,18,0.28)] text-left">
							Khắc chế tướng theo đường
						</h1>
					</div>

					<p className="text-sm text-[var(--ink-on-brand-muted)] max-w-[600px] mb-5">
						Chọn vị trí và tướng đối thủ để tìm các phương án khắc chế tối ưu nhất theo từng mức ưu tiên sao.
					</p>

					{/* Lane Switcher ("Tất cả" + 5 Lanes) */}
					<div
						role="tablist"
						aria-label="Chọn vị trí đường"
						className="liquid-glass-nav inline-flex max-w-full items-center gap-1 p-1 rounded-full overflow-x-auto no-scrollbar"
					>
						<button
							type="button"
							role="tab"
							aria-selected={activeLane === "all"}
							onClick={() => handleLaneChange("all")}
							className={`h-9 px-3.5 rounded-full inline-flex items-center gap-2 text-xs sm:text-sm shrink-0 transition-all cursor-pointer ${
								activeLane === "all"
									? "liquid-glass-tab-active font-semibold text-white"
									: "font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12"
							}`}
						>
							<span>Tất cả</span>
							<span
								className={`text-xs px-1.5 py-0.5 rounded-full tabular-nums ${
									activeLane === "all"
										? "bg-white/20 text-white"
										: "bg-black/15 text-[var(--ink-on-brand-muted)]"
								}`}
							>
								{allUniqueTargetCount}
							</span>
						</button>

						{LANE_META.map((lane) => {
							const isSelected = lane.id === activeLane;
							const count = catalog.lanes[lane.id]?.length ?? 0;
							return (
								<button
									key={lane.id}
									type="button"
									role="tab"
									aria-selected={isSelected}
									onClick={() => handleLaneChange(lane.id)}
									className={`h-9 px-3.5 rounded-full inline-flex items-center gap-2 text-xs sm:text-sm shrink-0 transition-all cursor-pointer ${
										isSelected
											? "liquid-glass-tab-active font-semibold text-white"
											: "font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12"
									}`}
								>
									<span>{lane.label}</span>
									<span
										className={`text-xs px-1.5 py-0.5 rounded-full tabular-nums ${
											isSelected
												? "bg-white/20 text-white"
												: "bg-black/15 text-[var(--ink-on-brand-muted)]"
										}`}
									>
										{count}
									</span>
								</button>
							);
						})}
					</div>
				</div>
			</LiquidEmeraldStage>

			{/* Workspace Container */}
			<main className="max-w-[1140px] mx-auto px-4 py-5 sm:py-6 flex-1 w-full">
				{/* Mode Switch + Search + Share Bar */}
				<div className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-3 mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
					<div
						role="tablist"
						aria-label="Chế độ tra cứu khắc chế"
						className="bg-[var(--surface-subtle)] p-1 rounded-lg grid grid-cols-3 sm:inline-flex items-center gap-1 w-full sm:w-auto"
					>
						<button
							type="button"
							role="tab"
							aria-selected={mode === "vs"}
							onClick={() => handleModeChange("vs")}
							className={`h-8 px-2 sm:px-3 rounded-md inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
								mode === "vs"
									? "bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs"
									: "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
							}`}
						>
							<SwapIcon className="w-3.5 h-3.5 text-[var(--brand-ink)] shrink-0" />
							<span>vs Đối thủ</span>
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={mode === "my"}
							onClick={() => handleModeChange("my")}
							className={`h-8 px-2 sm:px-3 rounded-md inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
								mode === "my"
									? "bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs"
									: "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
							}`}
						>
							<StarIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" filled />
							<span>Tướng bạn</span>
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={mode === "sheet"}
							onClick={() => handleModeChange("sheet")}
							className={`h-8 px-2 sm:px-3 rounded-md inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
								mode === "sheet"
									? "bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs"
									: "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
							}`}
						>
							<GridIcon className="w-3.5 h-3.5 text-[var(--ink-secondary)] shrink-0" />
							<span>Tổng hợp</span>
						</button>
					</div>

					<div className="flex items-center gap-2 flex-1 lg:max-w-[440px]">
						<div className="relative flex-1 min-w-0">
							<SearchIcon className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
							<input
								type="text"
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								placeholder={
									mode === "my"
										? "Tìm tướng (vd: murad, zata)..."
										: "Tìm tướng (vd: florentino, murad)..."
								}
								aria-label="Tìm kiếm tướng khắc chế"
								className="w-full h-9 pl-9 pr-8 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--brand-600)]"
							/>
							{search && (
								<button
									type="button"
									onClick={() => setSearch("")}
									aria-label="Xóa từ khóa"
									className="w-6 h-6 rounded-md inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
								>
									<CloseIcon className="w-3.5 h-3.5" />
								</button>
							)}
						</div>

						<button
							type="button"
							onClick={handleCopyShareLink}
							className="h-9 px-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-default)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
						>
							{copied ? (
								<>
									<CheckIcon className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
									<span className="text-[var(--brand-ink)]">Đã chép</span>
								</>
							) : (
								<>
									<ShareIcon className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
									<span className="hidden sm:inline">Chia sẻ kèo</span>
								</>
							)}
						</button>
					</div>
				</div>

				{/* Mode 1: vs Đối thủ */}
				{mode === "vs" && (
					<div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
						{/* Left Selector Grid (~42%) */}
						<section className="lg:col-span-5 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4">
							<div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border-default)]">
								<div>
									<h2 className="text-sm font-bold text-[var(--ink-primary)]">
										Chọn tướng đối thủ ({activeLaneMeta.label})
									</h2>
									<p className="text-xs text-[var(--ink-muted)] mt-0.5">
										{activeLaneMeta.subtitle}
									</p>
								</div>
								<span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] tabular-nums shrink-0">
									{filteredTargetGroups.length} tướng
								</span>
							</div>

							{filteredTargetGroups.length === 0 ? (
								<div className="py-10 text-center">
									<p className="text-sm font-medium text-[var(--ink-secondary)] mb-2">
										Không tìm thấy tướng khớp &ldquo;{search}&rdquo; ở {activeLaneMeta.label}.
									</p>
									<button
										type="button"
										onClick={() => setSearch("")}
										className="text-xs font-semibold text-[var(--brand-ink)] hover:underline cursor-pointer"
									>
										Xóa bộ lọc tìm kiếm
									</button>
								</div>
							) : (
								<div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-4 gap-2">
									{filteredTargetGroups.map((group) => {
										const isSelected =
											activeTargetGroup?.target.slug === group.target.slug;
										return (
											<button
												key={group.target.slug}
												type="button"
												onClick={() => setSelectedSlug(group.target.slug)}
												aria-pressed={isSelected}
												className={`group p-2 rounded-lg flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer ${
													isSelected
														? "bg-[var(--brand-soft)] ring-2 ring-[var(--brand-600)]"
														: "bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)]"
												}`}
											>
												<img
													src={group.target.iconUrl}
													alt={group.target.name}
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
													{group.target.name}
												</span>
											</button>
										);
									})}
								</div>
							)}
						</section>

						{/* Right Counter Recommendations (~58%) */}
						<section className="lg:col-span-7 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4 sm:p-5">
							{activeTargetGroup ? (
								<>
									<div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--border-default)]">
										<div className="flex items-center gap-3.5 min-w-0">
											<img
												src={activeTargetGroup.target.iconUrl}
												alt={activeTargetGroup.target.name}
												width={64}
												height={64}
												className="w-16 h-16 rounded-xl object-cover bg-[var(--surface-subtle)] shrink-0"
											/>
											<div className="min-w-0">
												<div className="flex flex-wrap items-center gap-2">
													<h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--ink-primary)]">
														Khắc chế {activeTargetGroup.target.name}
													</h2>
													{activeTargetGroup.matchups.map((m) => (
														<span
															key={m.lane}
															className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-ink)]"
														>
															{LANE_LABELS[m.lane]}
														</span>
													))}
												</div>
												<p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-0.5">
													Vai trò: {activeTargetGroup.target.roleLabel} ·{" "}
													{activeTargetGroup.matchups.reduce(
														(sum, m) => sum + m.counters.length,
														0
													)}{" "}
													phương án khắc chế ưu tiên bên dưới
												</p>
											</div>
										</div>
									</div>

									<div className="space-y-5">
										{activeTargetGroup.matchups.map((matchup) => (
											<div key={matchup.lane} className="space-y-2.5">
												{activeTargetGroup.matchups.length > 1 && (
													<div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-secondary)]">
														<span>Vị trí: {LANE_LABELS[matchup.lane]}</span>
														<span className="tabular-nums text-[var(--ink-muted)]">
															{matchup.counters.length} lựa chọn
														</span>
													</div>
												)}
												{matchup.counters.map((pick, index) => {
													const meta = PRIORITY_META[pick.priority];
													return (
														<div
															key={`${matchup.lane}:${pick.hero.slug}`}
															className="p-3 sm:p-3.5 rounded-lg bg-[var(--surface-subtle)] flex items-center justify-between gap-3"
														>
															<div className="flex items-center gap-3 min-w-0">
																<span className="w-6 text-center text-sm font-extrabold tabular-nums text-[var(--ink-muted)] shrink-0">
																	#{index + 1}
																</span>
																<img
																	src={pick.hero.iconUrl}
																	alt={pick.hero.name}
																	width={52}
																	height={52}
																	className="w-12 h-12 sm:w-[52px] sm:h-[52px] rounded-lg object-cover bg-[var(--surface-card)] shrink-0"
																/>
																<div className="min-w-0">
																	<div className="flex flex-wrap items-center gap-2">
																		<span className="text-sm sm:text-base font-bold text-[var(--ink-primary)] truncate">
																			{pick.hero.name}
																		</span>
																		<span
																			className={`text-xs font-semibold px-2 py-0.5 rounded-full ${meta.badgeClass}`}
																		>
																			{meta.label}
																		</span>
																	</div>
																	<p className="text-xs text-[var(--ink-secondary)] mt-0.5 line-clamp-1">
																		{pick.note ?? meta.desc}
																	</p>
																</div>
															</div>

															<div className="flex flex-col items-end gap-1.5 shrink-0">
																<PriorityStars priority={pick.priority} />
																<button
																	type="button"
																	onClick={() => jumpToMyHero(pick.hero.slug)}
																	className="text-xs font-semibold text-[var(--brand-ink)] hover:underline cursor-pointer"
																>
																	Xem kèo {pick.hero.name}
																</button>
															</div>
														</div>
													);
												})}
											</div>
										))}
									</div>
								</>
							) : null}
						</section>
					</div>
				)}

				{/* Mode 2: Tướng của bạn (Reverse Lookup) */}
				{mode === "my" && (
					<div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
						{/* Left Selector Grid */}
						<section className="lg:col-span-5 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4">
							<div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border-default)]">
								<div>
									<h2 className="text-sm font-bold text-[var(--ink-primary)]">
										Chọn tướng bạn cầm ({activeLaneMeta.label})
									</h2>
									<p className="text-xs text-[var(--ink-muted)] mt-0.5">
										Xem các đối thủ mà tướng này khắc chế được
									</p>
								</div>
								<span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] tabular-nums shrink-0">
									{filteredReverse.length} tướng
								</span>
							</div>

							{filteredReverse.length === 0 ? (
								<div className="py-10 text-center">
									<p className="text-sm font-medium text-[var(--ink-secondary)] mb-2">
										Không tìm thấy tướng khớp &ldquo;{search}&rdquo;.
									</p>
									<button
										type="button"
										onClick={() => setSearch("")}
										className="text-xs font-semibold text-[var(--brand-ink)] hover:underline cursor-pointer"
									>
										Xóa bộ lọc tìm kiếm
									</button>
								</div>
							) : (
								<div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-4 gap-2">
									{filteredReverse.map((entry) => {
										const isSelected =
											activeReverse?.hero.slug === entry.hero.slug;
										return (
											<button
												key={entry.hero.slug}
												type="button"
												onClick={() => setSelectedSlug(entry.hero.slug)}
												aria-pressed={isSelected}
												className={`p-2 rounded-lg flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer ${
													isSelected
														? "bg-[var(--brand-soft)] ring-2 ring-[var(--brand-600)]"
														: "bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)]"
												}`}
											>
												<img
													src={entry.hero.iconUrl}
													alt={entry.hero.name}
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
													{entry.hero.name}
												</span>
											</button>
										);
									})}
								</div>
							)}
						</section>

						{/* Right Reverse Matchup List */}
						<section className="lg:col-span-7 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4 sm:p-5 space-y-5">
							{activeReverse ? (
								<>
									<div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-default)]">
										<div className="flex items-center gap-3.5 min-w-0">
											<img
												src={activeReverse.hero.iconUrl}
												alt={activeReverse.hero.name}
												width={64}
												height={64}
												className="w-16 h-16 rounded-xl object-cover bg-[var(--surface-subtle)] shrink-0"
											/>
											<div className="min-w-0">
												<div className="flex flex-wrap items-center gap-2">
													<h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--ink-primary)]">
														{activeReverse.hero.name} khắc chế được
													</h2>
													<span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-ink)] tabular-nums">
														{activeReverse.beats.length} kèo ·{" "}
														{activeLane === "all"
															? "Tất cả đường"
															: LANE_LABELS[activeLane]}
													</span>
												</div>
												<p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-0.5">
													Vai trò: {activeReverse.hero.roleLabel} · Chọn kèo bất kỳ để xem trọn phương án khắc chế
												</p>
											</div>
										</div>
									</div>

									<div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
										{activeReverse.beats.map((item) => {
											const meta = PRIORITY_META[item.priority];
											return (
												<button
													key={`${item.lane}:${item.target.slug}`}
													type="button"
													onClick={() => jumpToEnemy(item.target.slug, item.lane)}
													className="p-3 rounded-lg bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
												>
													<div className="flex items-center gap-3 min-w-0">
														<img
															src={item.target.iconUrl}
															alt={item.target.name}
															width={44}
															height={44}
															className="w-11 h-11 rounded-lg object-cover bg-[var(--surface-card)] shrink-0"
														/>
														<div className="min-w-0">
															<div className="text-sm font-bold text-[var(--ink-primary)] truncate">
																{item.target.name}
															</div>
															<div className="text-xs text-[var(--ink-secondary)] truncate">
																{activeLane === "all"
																	? `${LANE_SHORT_LABELS[item.lane]} · ${meta.label}`
																	: meta.label}
															</div>
														</div>
													</div>
													<PriorityStars priority={item.priority} />
												</button>
											);
										})}
									</div>

									{myHeroWeaknessesList.length > 0 && (
										<div className="pt-4 border-t border-[var(--border-default)] space-y-3">
											<div className="flex items-center justify-between gap-2">
												<h3 className="text-xs font-bold text-[var(--ink-secondary)]">
													Lưu ý: Khi bị đối phương nhắm tới {activeReverse.hero.name}, hãy dè chừng
												</h3>
												<button
													type="button"
													onClick={() => jumpToEnemy(activeReverse.hero.slug)}
													className="text-xs font-semibold text-[var(--brand-ink)] hover:underline cursor-pointer shrink-0"
												>
													Mở kèo chi tiết
												</button>
											</div>
											{myHeroWeaknessesList.map((weakness) => (
												<div key={weakness.lane} className="space-y-1.5">
													{myHeroWeaknessesList.length > 1 && (
														<div className="text-xs font-medium text-[var(--ink-muted)]">
															{LANE_LABELS[weakness.lane]}
														</div>
													)}
													<div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
														{weakness.counters.map((pick) => (
															<div
																key={`${weakness.lane}:${pick.hero.slug}`}
																className="p-2.5 rounded-lg bg-[var(--surface-subtle)] flex items-center gap-2.5"
															>
																<img
																	src={pick.hero.iconUrl}
																	alt={pick.hero.name}
																	width={36}
																	height={36}
																	className="w-9 h-9 rounded-md object-cover shrink-0"
																/>
																<div className="min-w-0">
																	<div className="text-xs font-bold text-[var(--ink-primary)] truncate">
																		{pick.hero.name}
																	</div>
																	<PriorityStars priority={pick.priority} />
																</div>
															</div>
														))}
													</div>
												</div>
											))}
										</div>
									)}
								</>
							) : null}
						</section>
					</div>
				)}

				{/* Mode 3: Bảng tổng hợp (Cheat-sheet) */}
				{mode === "sheet" && (
					<section aria-label={`Bảng tổng hợp ${activeLaneMeta.label}`}>
						{filteredSheetMatchups.length === 0 ? (
							<div className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] py-12 text-center">
								<p className="text-sm font-medium text-[var(--ink-secondary)] mb-2">
									Không tìm thấy kèo đấu khớp &ldquo;{search}&rdquo; ở {activeLaneMeta.label}.
								</p>
								<button
									type="button"
									onClick={() => setSearch("")}
									className="text-xs font-semibold text-[var(--brand-ink)] hover:underline cursor-pointer"
								>
									Xóa bộ lọc tìm kiếm
								</button>
							</div>
						) : (
							<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
								{filteredSheetMatchups.map((m) => (
									<button
										key={`${m.lane}:${m.target.slug}`}
										type="button"
										onClick={() => jumpToEnemy(m.target.slug, m.lane)}
										className="bg-[var(--surface-card)] border border-[var(--border-default)] hover:border-[var(--brand-600)] rounded-[10px] p-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
									>
										{/* Enemy Target */}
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
													{activeLane === "all"
														? LANE_SHORT_LABELS[m.lane]
														: "Đối thủ"}
												</div>
											</div>
										</div>

										{/* Counter Heroes */}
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
				)}

				{/* Compact Legend */}
				<div className="mt-5 px-4 py-3 rounded-[10px] bg-[var(--surface-card)] border border-[var(--border-default)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-secondary)]">
					<div className="flex flex-wrap items-center gap-x-5 gap-y-2">
						<span className="font-semibold text-[var(--ink-primary)]">
							Mức độ ưu tiên:
						</span>
						<span className="inline-flex items-center gap-1.5">
							<PriorityStars priority={3} />
							<span>Khắc chế cứng</span>
						</span>
						<span className="inline-flex items-center gap-1.5">
							<PriorityStars priority={2} />
							<span>Khắc chế tốt</span>
						</span>
						<span className="inline-flex items-center gap-1.5">
							<PriorityStars priority={1} />
							<span>Tình huống / kỹ năng</span>
						</span>
					</div>
					<span className="text-[var(--ink-muted)] tabular-nums">
						{activeLaneMeta.label}:{" "}
						{activeLane === "all" ? allUniqueTargetCount : laneMatchups.length}{" "}
						tướng · {totalLaneSuggestions} gợi ý khắc chế
					</span>
				</div>
			</main>
		</>
	);
}
