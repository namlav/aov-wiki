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
	getCounterHeroRoleLabel,
	getLaneShortLabel,
	getPriorityMeta,
	HeroSelectorGrid,
	PriorityStars,
	type ReverseCounterEntry,
	type TargetHeroGroup,
} from "@/components/counter/CounterShared";
import { CounterSheetView } from "@/components/counter/CounterSheetView";
import {
	useDynamicTranslations,
	useLocale,
} from "@/components/i18n/LocaleProvider";
import { AovSectionNav } from "@/components/layout/AovSectionNav";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LiquidEmeraldStage } from "@/components/layout/LiquidEmeraldStage";
import {
	type AovLane,
	LANE_IDS,
	type LaneMatchup,
} from "@/lib/aov-taxonomy";
import type { CounterCatalog } from "@/lib/counter-data";
import {
	formatMessage,
	getLocaleOption,
	matchesMultilingualSearch,
	resolveLocalizedName,
} from "@/lib/i18n";
import type { TranslateRef } from "@/lib/translate-utils";
import { useCopyFeedback } from "@/lib/use-copy-feedback";

interface CounterExplorerProps {
	catalog: CounterCatalog;
	initialLane: CounterLaneFilter;
	initialHeroSlug?: string;
	initialMode: CounterViewMode;
}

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
	return Array.from(map.values()).sort((a, b) =>
		a.target.name.localeCompare(b.target.name, "en", { sensitivity: "base" })
	);
}

export function CounterExplorer({
	catalog,
	initialLane,
	initialHeroSlug,
	initialMode,
}: CounterExplorerProps) {
	const { locale, messages } = useLocale();
	const [activeLane, setActiveLane] = useState<CounterLaneFilter>(initialLane);
	const [mode, setMode] = useState<CounterViewMode>(initialMode);
	const [search, setSearch] = useState("");
	const [searchActive, setSearchActive] = useState(false);
	const { copied, copy } = useCopyFeedback();

	const intlLocale = getLocaleOption(locale).intlLocale;
	const rolesMap = messages.taxonomy.roles as Record<string, string>;

	const allMatchups = useMemo<LaneMatchup[]>(
		() => LANE_IDS.flatMap((lane) => catalog.lanes[lane] ?? []),
		[catalog]
	);

	const allUniqueTargetCount = new Set(allMatchups.map((m) => m.target.slug))
		.size;

	const laneMatchups = useMemo(
		() =>
			activeLane === "all" ? allMatchups : (catalog.lanes[activeLane] ?? []),
		[activeLane, allMatchups, catalog.lanes]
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
						resolveLocalizedName(a.target.name, a.target.i18n, locale).localeCompare(
							resolveLocalizedName(b.target.name, b.target.i18n, locale),
							intlLocale
						)
				),
			}))
			.sort(
				(a, b) =>
					b.beats.length - a.beats.length ||
					resolveLocalizedName(a.hero.name, a.hero.i18n, locale).localeCompare(
						resolveLocalizedName(b.hero.name, b.hero.i18n, locale),
						intlLocale
					)
			);
	}, [laneMatchups, locale, intlLocale]);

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
	const searchInputRef = useRef<HTMLInputElement>(null);

	const scrollToDetailOnMobile = () => {
		if (typeof window === "undefined" || window.innerWidth >= 1024) return;
		window.requestAnimationFrame(() => {
			detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
		});
	};

	const handleSelectHero = (slug: string) => {
		searchInputRef.current?.blur();
		setSelectedSlug(slug);
		setSearchActive(false);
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
		searchInputRef.current?.blur();
		if (targetLane && activeLane !== "all") {
			setActiveLane(targetLane);
		}
		setMode("vs");
		setSelectedSlug(targetSlug);
		setSearchActive(false);
		scrollToDetailOnMobile();
	};

	const jumpToMyHero = (heroSlug: string) => {
		searchInputRef.current?.blur();
		if (reverseEntries.some((e) => e.hero.slug === heroSlug)) {
			setMode("my");
			setSelectedSlug(heroSlug);
			setSearchActive(false);
			scrollToDetailOnMobile();
			return;
		}
		if (laneMatchups.some((m) => m.target.slug === heroSlug)) {
			setMode("vs");
			setSelectedSlug(heroSlug);
			setSearchActive(false);
			scrollToDetailOnMobile();
		}
	};

	const trimmedSearch = search.trim();

	const filteredTargetHeroes = useMemo(() => {
		if (!trimmedSearch) return targetGroups.map((g) => g.target);
		return targetGroups
			.filter((g) =>
				matchesMultilingualSearch(
					trimmedSearch,
					g.target.name,
					g.target.i18n,
					rolesMap[g.target.role] ?? g.target.roleLabel,
					g.target.slug
				)
			)
			.map((g) => g.target);
	}, [targetGroups, trimmedSearch, rolesMap]);

	const filteredSheetMatchups = useMemo<LaneMatchup[]>(() => {
		if (!trimmedSearch) return laneMatchups;
		return laneMatchups.filter(
			(m) =>
				matchesMultilingualSearch(
					trimmedSearch,
					m.target.name,
					m.target.i18n,
					rolesMap[m.target.role] ?? m.target.roleLabel,
					m.target.slug
				) ||
				m.counters.some((c) =>
					matchesMultilingualSearch(
						trimmedSearch,
						c.hero.name,
						c.hero.i18n,
						rolesMap[c.hero.role] ?? c.hero.roleLabel,
						c.hero.slug
					)
				)
		);
	}, [laneMatchups, trimmedSearch, rolesMap]);

	const filteredReverse = useMemo<ReverseCounterEntry[]>(() => {
		if (!trimmedSearch) return reverseEntries;
		return reverseEntries.filter((entry) =>
			matchesMultilingualSearch(
				trimmedSearch,
				entry.hero.name,
				entry.hero.i18n,
				rolesMap[entry.hero.role] ?? entry.hero.roleLabel,
				entry.hero.slug
			)
		);
	}, [reverseEntries, trimmedSearch, rolesMap]);

	const prioritizeSelectorOnMobile = searchActive && trimmedSearch.length > 0;

	const submitSearch = () => {
		searchInputRef.current?.blur();
		if (mode === "vs" && filteredTargetHeroes.length > 0) {
			handleSelectHero(filteredTargetHeroes[0].slug);
		} else if (mode === "my" && filteredReverse.length > 0) {
			handleSelectHero(filteredReverse[0].hero.slug);
		}
	};

	const handleSearchSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		submitSearch();
	};

	const activeTargetGroup: TargetHeroGroup | null =
		targetGroups.find((g) => g.target.slug === selectedSlug) ??
		targetGroups[0] ??
		null;

	const visibleCounterRefs = useMemo<TranslateRef[]>(() => {
		if (locale === "vi" || mode !== "vs" || !activeTargetGroup) return [];
		const refs: TranslateRef[] = [];
		for (const matchup of activeTargetGroup.matchups) {
			for (const pick of matchup.counters) {
				if (pick.id && pick.note?.trim()) {
					refs.push({ table: "hero_counters", id: pick.id });
				}
			}
		}
		return refs;
	}, [locale, mode, activeTargetGroup]);

	const { getField, isTranslating } =
		useDynamicTranslations(visibleCounterRefs);

	const activeReverse: ReverseCounterEntry | null =
		reverseEntries.find((e) => e.hero.slug === selectedSlug) ??
		reverseEntries[0] ??
		null;

	const myHeroWeaknessesList: LaneMatchup[] = activeReverse
		? laneMatchups.filter((m) => m.target.slug === activeReverse.hero.slug)
		: [];

	const laneTabs: { id: CounterLaneFilter; label: string; count: number }[] = [
		{
			id: "all",
			label: messages.counter.laneAll,
			count: allUniqueTargetCount,
		},
		...LANE_IDS.map((laneId) => ({
			id: laneId,
			label: messages.taxonomy.lanes[laneId].label,
			count: catalog.lanes[laneId]?.length ?? 0,
		})),
	];

	const activeLaneMeta =
		activeLane === "all"
			? {
					id: "all" as const,
					label: messages.counter.laneAll,
					shortLabel: messages.counter.laneAll,
					subtitle: messages.counter.allLanesSubtitle,
				}
			: {
					id: activeLane,
					...messages.taxonomy.lanes[activeLane],
				};

	const totalLaneSuggestions = laneMatchups.reduce(
		(sum, m) => sum + m.counters.length,
		0
	);

	const activeTargetName = activeTargetGroup
		? resolveLocalizedName(
				activeTargetGroup.target.name,
				activeTargetGroup.target.i18n,
				locale
			)
		: "";
	const activeTargetRole = activeTargetGroup
		? getCounterHeroRoleLabel(activeTargetGroup.target, locale, messages)
		: "";
	const activeTargetPickCount = activeTargetGroup
		? activeTargetGroup.matchups.reduce((sum, m) => sum + m.counters.length, 0)
		: 0;

	const activeReverseName = activeReverse
		? resolveLocalizedName(
				activeReverse.hero.name,
				activeReverse.hero.i18n,
				locale
			)
		: "";
	const activeReverseRole = activeReverse
		? getCounterHeroRoleLabel(activeReverse.hero, locale, messages)
		: "";

	return (
		<>
			{/* Emerald Liquid Glass Hero + Lane Switcher */}
			<LiquidEmeraldStage
				as="section"
				className="text-[var(--ink-on-brand)] pt-3 pb-7 md:pb-8"
			>
				<AovSectionNav activeItem="counter" />

				{/* Unified Logo + Title + Lane Switcher */}
				<div className="relative z-10 max-w-[1140px] mx-auto px-4 flex flex-col items-center text-center">
					<div className="flex items-center justify-center gap-3.5 sm:gap-4 mb-3">
						<BrandLogo
							src={catalog.siteLogoUrl}
							alt={messages.common.logoAlt}
						/>
						<h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(6,36,18,0.28)] text-left">
							{messages.counter.heroTitle}
						</h1>
					</div>

					<p className="text-sm text-[var(--ink-on-brand-muted)] max-w-[600px] mb-5">
						{messages.counter.heroSubtitle}
					</p>

					<div
						role="tablist"
						aria-label={messages.counter.laneTabsAria}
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
						aria-label={messages.counter.modeTabsAria}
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
							<span>{messages.counter.modeVs}</span>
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
							<span>{messages.counter.modeMy}</span>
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
							<span>{messages.counter.modeSheet}</span>
						</button>
					</div>

					<div className="flex items-center gap-2 flex-1 lg:max-w-[440px]">
						<form
							onSubmit={handleSearchSubmit}
							className="relative flex-1 min-w-0"
						>
							<SearchIcon className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
							<input
								ref={searchInputRef}
								type="text"
								enterKeyHint="search"
								value={search}
								onFocus={() => {
									if (search.trim().length > 0) setSearchActive(true);
								}}
								onKeyDown={(e) => {
									if (e.key === "Enter" && !e.nativeEvent.isComposing) {
										e.preventDefault();
										submitSearch();
									}
								}}
								onChange={(e) => {
									const next = e.target.value;
									setSearch(next);
									setSearchActive(next.trim().length > 0);
								}}
								placeholder={
									mode === "my"
										? messages.counter.heroSearchMyPlaceholder
										: mode === "sheet"
											? messages.counter.sheetSearchPlaceholder
											: messages.counter.heroSearchPlaceholder
								}
								aria-label={messages.counter.heroSearchAria}
								className="w-full h-9 pl-9 pr-8 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--brand-600)]"
							/>
							{search && (
								<button
									type="button"
									onClick={() => {
										setSearch("");
										setSearchActive(false);
									}}
									aria-label={messages.common.clearSearchAria}
									className="w-6 h-6 rounded-md inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
								>
									<CloseIcon className="w-3.5 h-3.5" />
								</button>
							)}
						</form>

						<button
							type="button"
							onClick={() => copy(window.location.href)}
							className="h-9 px-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-default)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
						>
							{copied ? (
								<>
									<CheckIcon className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
									<span className="text-[var(--brand-ink)]">
										{messages.counter.copiedShareLink}
									</span>
								</>
							) : (
								<>
									<ShareIcon className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
									<span className="hidden sm:inline">
										{messages.counter.copyShareLink}
									</span>
								</>
							)}
						</button>
					</div>
				</div>

				{allMatchups.length === 0 ? (
					<div className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-8 text-center">
						<p className="text-sm font-semibold text-[var(--ink-primary)] mb-1">
							{messages.counter.emptyDataTitle}
						</p>
						<p className="text-xs text-[var(--ink-secondary)]">
							{messages.counter.emptyDataDesc}
						</p>
					</div>
				) : (
					<>
						{/* Mode 1: vs Enemy */}
						{mode === "vs" && (
							<div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
								<HeroSelectorGrid
									title={formatMessage(
										messages.counter.selectEnemyTitleTemplate,
										{ lane: activeLaneMeta.label }
									)}
									subtitle={activeLaneMeta.subtitle}
									heroes={filteredTargetHeroes}
									selectedSlug={activeTargetGroup?.target.slug}
									emptyMessage={formatMessage(
										messages.counter.emptySearchTemplate,
										{ query: search, lane: activeLaneMeta.label }
									)}
									prioritizeOnMobile={prioritizeSelectorOnMobile}
									onSelect={handleSelectHero}
									onResetSearch={() => {
										setSearch("");
										setSearchActive(false);
									}}
								/>

								<section
									ref={detailRef}
									className={`${
										prioritizeSelectorOnMobile ? "order-2" : "order-1"
									} lg:order-2 lg:sticky lg:top-4 scroll-mt-4 lg:col-span-7 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4 sm:p-5`}
								>
									{activeTargetGroup ? (
										<>
											<div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--border-default)]">
												<div className="flex items-center gap-3.5 min-w-0">
													<img
														src={activeTargetGroup.target.iconUrl}
														alt={activeTargetName}
														width={64}
														height={64}
														className="w-16 h-16 rounded-xl object-cover bg-[var(--surface-subtle)] shrink-0"
													/>
													<div className="min-w-0">
														<div className="flex flex-wrap items-center gap-2">
															<h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--ink-primary)]">
																{formatMessage(
																	messages.counter.counterHeadingTemplate,
																	{ name: activeTargetName }
																)}
															</h2>
															{activeTargetGroup.matchups.map((m) => (
																<span
																	key={m.lane}
																	className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-ink)]"
																>
																	{messages.taxonomy.lanes[m.lane].label}
																</span>
															))}
														</div>
														<p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-0.5">
															{formatMessage(
																messages.counter.roleAndPicksTemplate,
																{
																	role: activeTargetRole,
																	count: activeTargetPickCount,
																}
															)}
														</p>
													</div>
												</div>
												<Link
													href={`/build/${activeTargetGroup.target.slug}`}
													className="h-8 px-3 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white text-xs font-semibold inline-flex items-center shrink-0 transition-colors"
												>
													{messages.counter.viewBuildLink}
												</Link>
											</div>

											<div className="space-y-5">
												{activeTargetGroup.matchups.map((matchup) => (
													<div key={matchup.lane} className="space-y-2.5">
														{activeTargetGroup.matchups.length > 1 && (
															<div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-secondary)]">
																<span>
																	{formatMessage(
																		messages.counter.lanePrefixLabel,
																		{
																			lane: messages.taxonomy.lanes[
																				matchup.lane
																			].label,
																		}
																	)}
																</span>
																<span className="tabular-nums text-[var(--ink-muted)]">
																	{formatMessage(
																		messages.counter.picksCountTemplate,
																		{ count: matchup.counters.length }
																	)}
																</span>
															</div>
														)}
														{matchup.counters.map((pick, index) => {
															const meta = getPriorityMeta(
																pick.priority,
																messages
															);
															const pickName = resolveLocalizedName(
																pick.hero.name,
																pick.hero.i18n,
																locale
															);
															const rawNote = pick.note?.trim() ?? "";
															const translatedNote =
																rawNote && pick.id
																	? getField(
																			"hero_counters",
																			pick.id,
																			"note",
																			rawNote
																		)
																	: rawNote;
															const hasTranslatedNote = Boolean(
																locale !== "vi" &&
																	rawNote &&
																	translatedNote &&
																	translatedNote !== rawNote
															);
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
																			alt={pickName}
																			width={52}
																			height={52}
																			className="w-12 h-12 sm:w-[52px] sm:h-[52px] rounded-lg object-cover bg-[var(--surface-card)] shrink-0"
																		/>
																		<div className="min-w-0">
																			<div className="flex flex-wrap items-center gap-2">
																				<span className="text-sm sm:text-base font-bold text-[var(--ink-primary)] truncate">
																					{pickName}
																				</span>
																				<span
																					className={`text-xs font-semibold px-2 py-0.5 rounded-full ${meta.badgeClass}`}
																				>
																					{meta.label}
																				</span>
																				{locale !== "vi" &&
																					rawNote &&
																					(isTranslating ? (
																						<span className="px-1.5 py-0.5 rounded text-xs font-medium bg-[var(--surface-card)] text-[var(--ink-muted)]">
																							{messages.common.autoTranslating}
																						</span>
																					) : (
																						hasTranslatedNote && (
																							<span className="px-1.5 py-0.5 rounded text-xs font-medium bg-[var(--surface-card)] text-[var(--ink-muted)]">
																								{
																									messages.common
																										.autoTranslatedBadge
																								}
																							</span>
																						)
																					))}
																			</div>
																			<p className="text-xs text-[var(--ink-secondary)] mt-0.5 line-clamp-1">
																				{translatedNote || meta.desc}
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
																				{messages.counter.viewBuildLink}
																			</Link>
																			<button
																				type="button"
																				onClick={() =>
																					jumpToMyHero(pick.hero.slug)
																				}
																				className="text-xs font-semibold text-[var(--brand-ink)] hover:underline cursor-pointer"
																			>
																				{formatMessage(
																					messages.counter
																						.viewHeroMatchupTemplate,
																					{ name: pickName }
																				)}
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

						{/* Mode 2: Your Hero (Reverse Lookup) */}
						{mode === "my" && (
							<div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
								<HeroSelectorGrid
									title={formatMessage(
										messages.counter.selectMyTitleTemplate,
										{ lane: activeLaneMeta.label }
									)}
									subtitle={messages.counter.selectMySubtitle}
									heroes={filteredReverse.map((entry) => entry.hero)}
									selectedSlug={activeReverse?.hero.slug}
									emptyMessage={formatMessage(
										messages.counter.emptySearchTemplate,
										{ query: search, lane: activeLaneMeta.label }
									)}
									prioritizeOnMobile={prioritizeSelectorOnMobile}
									onSelect={handleSelectHero}
									onResetSearch={() => {
										setSearch("");
										setSearchActive(false);
									}}
								/>

								<section
									ref={detailRef}
									className={`${
										prioritizeSelectorOnMobile ? "order-2" : "order-1"
									} lg:order-2 lg:sticky lg:top-4 scroll-mt-4 lg:col-span-7 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4 sm:p-5 space-y-5`}
								>
									{activeReverse ? (
										<>
											<div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-default)]">
												<div className="flex items-center gap-3.5 min-w-0">
													<img
														src={activeReverse.hero.iconUrl}
														alt={activeReverseName}
														width={64}
														height={64}
														className="w-16 h-16 rounded-xl object-cover bg-[var(--surface-subtle)] shrink-0"
													/>
													<div className="min-w-0">
														<div className="flex flex-wrap items-center gap-2">
															<h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--ink-primary)]">
																{formatMessage(
																	messages.counter.myHeroBeatsTitleTemplate,
																	{ name: activeReverseName }
																)}
															</h2>
															<span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-ink)] tabular-nums">
																{formatMessage(
																	messages.counter.beatsCountTemplate,
																	{
																		count: activeReverse.beats.length,
																		lane:
																			activeLane === "all"
																				? messages.counter.allLanesLabel
																				: messages.taxonomy.lanes[activeLane]
																						.label,
																	}
																)}
															</span>
														</div>
														<p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-0.5">
															{formatMessage(
																messages.counter.myHeroRoleHintTemplate,
																{ role: activeReverseRole }
															)}
														</p>
													</div>
												</div>
												<Link
													href={`/build/${activeReverse.hero.slug}`}
													className="h-8 px-3 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white text-xs font-semibold inline-flex items-center shrink-0 transition-colors"
												>
													{messages.counter.viewBuildLink}
												</Link>
											</div>

											<div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
												{activeReverse.beats.map((item) => {
													const meta = getPriorityMeta(item.priority, messages);
													const beatTargetName = resolveLocalizedName(
														item.target.name,
														item.target.i18n,
														locale
													);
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
																	alt={beatTargetName}
																	width={44}
																	height={44}
																	className="w-11 h-11 rounded-lg object-cover bg-[var(--surface-card)] shrink-0"
																/>
																<div className="min-w-0">
																	<div className="text-sm font-bold text-[var(--ink-primary)] truncate">
																		{beatTargetName}
																	</div>
																	<div className="text-xs text-[var(--ink-secondary)] truncate">
																		{activeLane === "all"
																			? `${getLaneShortLabel(
																					item.lane,
																					messages
																				)} · ${meta.label}`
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
															{formatMessage(
																messages.counter.weaknessHeadingTemplate,
																{ name: activeReverseName }
															)}
														</h3>
														<button
															type="button"
															onClick={() =>
																jumpToEnemy(activeReverse.hero.slug)
															}
															className="text-xs font-semibold text-[var(--brand-ink)] hover:underline cursor-pointer shrink-0"
														>
															{messages.counter.openMatchupDetail}
														</button>
													</div>
													{myHeroWeaknessesList.map((weakness) => (
														<div key={weakness.lane} className="space-y-1.5">
															{myHeroWeaknessesList.length > 1 && (
																<div className="text-xs font-medium text-[var(--ink-muted)]">
																	{messages.taxonomy.lanes[weakness.lane].label}
																</div>
															)}
															<div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
																{weakness.counters.map((pick) => {
																	const pickName = resolveLocalizedName(
																		pick.hero.name,
																		pick.hero.i18n,
																		locale
																	);
																	return (
																		<div
																			key={`${weakness.lane}:${pick.hero.slug}`}
																			className="p-2.5 rounded-lg bg-[var(--surface-subtle)] flex items-center gap-2.5"
																		>
																			<img
																				src={pick.hero.iconUrl}
																				alt={pickName}
																				width={36}
																				height={36}
																				className="w-9 h-9 rounded-md object-cover shrink-0"
																			/>
																			<div className="min-w-0">
																				<div className="text-xs font-bold text-[var(--ink-primary)] truncate">
																					{pickName}
																				</div>
																				<PriorityStars priority={pick.priority} />
																			</div>
																		</div>
																	);
																})}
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

						{/* Mode 3: Overview Sheet */}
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
							{messages.counter.priorityLegendTitle}
						</span>
						<span className="inline-flex items-center gap-1.5">
							<PriorityStars priority={3} />
							<span>{messages.counter.priorityLabels["3"]}</span>
						</span>
						<span className="inline-flex items-center gap-1.5">
							<PriorityStars priority={2} />
							<span>{messages.counter.priorityLabels["2"]}</span>
						</span>
						<span className="inline-flex items-center gap-1.5">
							<PriorityStars priority={1} />
							<span>{messages.counter.priorityLegend1}</span>
						</span>
					</div>
					<span className="text-[var(--ink-muted)] tabular-nums">
						{formatMessage(messages.counter.footerStatsTemplate, {
							lane: activeLaneMeta.label,
							heroes:
								activeLane === "all"
									? allUniqueTargetCount
									: laneMatchups.length,
							suggestions: totalLaneSuggestions,
						})}
					</span>
				</div>
			</main>
		</>
	);
}
