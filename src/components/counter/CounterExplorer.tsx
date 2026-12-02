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
import {
	type CounterLaneFilter,
	type CounterViewMode,
	getLaneShortLabel,
	HeroSelectorGrid,
	PRIORITY_META,
	PriorityStars,
	type ReverseCounterEntry,
	type TargetHeroGroup,
} from "@/components/counter/CounterShared";
import { CounterSheetView } from "@/components/counter/CounterSheetView";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LiquidEmeraldStage } from "@/components/layout/LiquidEmeraldStage";
import {
	type AovLane,
	CATEGORY_META,
	type LaneMatchup,
	LANE_LABELS,
	LANE_META,
	normalizeVietnamese,
} from "@/lib/aov-taxonomy";
import type { CounterCatalog } from "@/lib/counter-data";

export type { CounterLaneFilter, CounterViewMode };

interface CounterExplorerProps {
	catalog: CounterCatalog;
	initialLane: CounterLaneFilter;
	initialHeroSlug?: string;
	initialMode: CounterViewMode;
}

const LANE_ORDER: AovLane[] = ["top", "jungle", "mid", "adc", "support"];

function groupMatchupsByTarget(matchups: LaneMatchup[]): TargetHeroGroup[] {
	const map = new Map<string, TargetHeroGroup>();
	for (const m of matchups) {
		const existing = map.get(m.target.slug);
		if (existing) {
			existing.matchups.push(m);
		} else {
			map.set(m.target.slug, { target: m.target, matchups: [m] });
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
	const detailRef = useRef<HTMLElement>(null);

	const scrollToDetailOnMobile = () => {
		if (typeof window === "undefined" || window.innerWidth >= 1024) return;
		window.requestAnimationFrame(() => {
			detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
		});
	};

	const handleSelectHero = (slug: string) => {
		setSelectedSlug(slug);
		scrollToDetailOnMobile();
	};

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
		window.history.replaceState(null, "", `/counter?${params.toString()}`);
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
		scrollToDetailOnMobile();
	};

	const jumpToMyHero = (heroSlug: string) => {
		if (reverseEntries.some((e) => e.hero.slug === heroSlug)) {
			setMode("my");
			setSelectedSlug(heroSlug);
			scrollToDetailOnMobile();
			return;
		}
		if (laneMatchups.some((m) => m.target.slug === heroSlug)) {
			setMode("vs");
			setSelectedSlug(heroSlug);
			scrollToDetailOnMobile();
		}
	};

	const normalizedQuery = normalizeVietnamese(search);

	const filteredTargetHeroes = useMemo(() => {
		if (!normalizedQuery) return targetGroups.map((g) => g.target);
		return targetGroups
			.filter(
				(g) =>
					normalizeVietnamese(g.target.name).includes(normalizedQuery) ||
					g.target.slug.includes(normalizedQuery)
			)
			.map((g) => g.target);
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

	const laneTabs: { id: CounterLaneFilter; label: string; count: number }[] = [
		{ id: "all", label: "Tất cả", count: allUniqueTargetCount },
		...LANE_META.map((lane) => ({
			id: lane.id,
			label: lane.label,
			count: catalog.lanes[lane.id]?.length ?? 0,
		})),
	];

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

				{/* Unified Logo + Title + Lane Switcher */}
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

					<div
						role="tablist"
						aria-label="Chọn vị trí đường"
						className="liquid-glass-nav inline-flex max-w-full items-center gap-1 p-1 rounded-full overflow-x-auto no-scrollbar"
					>
						{laneTabs.map((tab) => {
							const isSelected = tab.id === activeLane;
							return (
								<button
									key={tab.id}
									type="button"
									role="tab"
									aria-selected={isSelected}
									onClick={() => handleLaneChange(tab.id)}
									className={`h-9 px-3.5 rounded-full inline-flex items-center gap-2 text-xs sm:text-sm shrink-0 transition-all cursor-pointer ${
										isSelected
											? "liquid-glass-tab-active font-semibold text-white"
											: "font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12"
									}`}
								>
									<span>{tab.label}</span>
									<span
										className={`text-xs px-1.5 py-0.5 rounded-full tabular-nums ${
											isSelected
												? "bg-white/20 text-white"
												: "bg-black/15 text-[var(--ink-on-brand-muted)]"
										}`}
									>
										{tab.count}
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

				{allMatchups.length === 0 ? (
					<div className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-8 text-center">
						<p className="text-sm font-semibold text-[var(--ink-primary)] mb-1">
							Chưa thể tải dữ liệu khắc chế từ hệ thống
						</p>
						<p className="text-xs text-[var(--ink-secondary)]">
							Vui lòng tải lại trang sau giây lát để đồng bộ dữ liệu mới nhất.
						</p>
					</div>
				) : (
					<>
						{/* Mode 1: vs Đối thủ */}
						{mode === "vs" && (
							<div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
								<HeroSelectorGrid
									title={`Chọn tướng đối thủ (${activeLaneMeta.label})`}
									subtitle={activeLaneMeta.subtitle}
									heroes={filteredTargetHeroes}
									selectedSlug={activeTargetGroup?.target.slug}
									emptyMessage={`Không tìm thấy tướng khớp "${search}" ở ${activeLaneMeta.label}.`}
									onSelect={handleSelectHero}
									onResetSearch={() => setSearch("")}
								/>

								<section
									ref={detailRef}
									className="order-1 lg:order-2 lg:sticky lg:top-4 scroll-mt-4 lg:col-span-7 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4 sm:p-5"
								>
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
												<Link
													href={`/build/${activeTargetGroup.target.slug}`}
													className="h-8 px-3 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white text-xs font-semibold inline-flex items-center shrink-0 transition-colors"
												>
													Xem Build
												</Link>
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
																	className="p-3 sm:p-3.5 rounded-lg bg-[var(--surface-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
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

																	<div className="pl-9 sm:pl-0 flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 sm:gap-1.5 shrink-0">
																		<PriorityStars priority={pick.priority} />
																		<div className="flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1">
																			<Link
																				href={`/build/${pick.hero.slug}`}
																				className="text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--brand-ink)] hover:underline"
																			>
																				Xem Build
																			</Link>
																			<button
																				type="button"
																				onClick={() => jumpToMyHero(pick.hero.slug)}
																				className="text-xs font-semibold text-[var(--brand-ink)] hover:underline cursor-pointer"
																			>
																				Xem kèo {pick.hero.name}
																			</button>
																		</div>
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
								<HeroSelectorGrid
									title={`Chọn tướng bạn cầm (${activeLaneMeta.label})`}
									subtitle="Xem các đối thủ mà tướng này khắc chế được"
									heroes={filteredReverse.map((entry) => entry.hero)}
									selectedSlug={activeReverse?.hero.slug}
									emptyMessage={`Không tìm thấy tướng khớp "${search}".`}
									onSelect={handleSelectHero}
									onResetSearch={() => setSearch("")}
								/>

								<section
									ref={detailRef}
									className="order-1 lg:order-2 lg:sticky lg:top-4 scroll-mt-4 lg:col-span-7 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4 sm:p-5 space-y-5"
								>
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
												<Link
													href={`/build/${activeReverse.hero.slug}`}
													className="h-8 px-3 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white text-xs font-semibold inline-flex items-center shrink-0 transition-colors"
												>
													Xem Build
												</Link>
											</div>

											<div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
												{activeReverse.beats.map((item) => {
													const meta = PRIORITY_META[item.priority];
													return (
														<button
															key={`${item.lane}:${item.target.slug}`}
															type="button"
															onClick={() =>
																jumpToEnemy(item.target.slug, item.lane)
															}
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
																			? `${getLaneShortLabel(item.lane)} · ${meta.label}`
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
															Lưu ý: Khi bị đối phương nhắm tới{" "}
															{activeReverse.hero.name}, hãy dè chừng
														</h3>
														<button
															type="button"
															onClick={() =>
																jumpToEnemy(activeReverse.hero.slug)
															}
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

						{/* Mode 3: Bảng tổng hợp */}
						{mode === "sheet" && (
							<CounterSheetView
								matchups={filteredSheetMatchups}
								activeLane={activeLane}
								laneLabel={activeLaneMeta.label}
								search={search}
								onResetSearch={() => setSearch("")}
								onSelectMatchup={(targetSlug, targetLane) =>
									jumpToEnemy(targetSlug, targetLane)
								}
							/>
						)}
					</>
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
