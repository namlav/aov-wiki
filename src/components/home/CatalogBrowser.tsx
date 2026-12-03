"use client";

import { useMemo, type RefObject } from "react";
import { HeroBuildCard } from "@/components/build/HeroBuildCard";
import { CloseIcon } from "@/components/Icons";
import {
	useDynamicTranslations,
	useLocale,
} from "@/components/i18n/LocaleProvider";
import {
	CATEGORY_META,
	type AovCatalog,
	type AovCategory,
	type AovEntry,
	type HeroBuild,
} from "@/lib/aov-taxonomy";
import {
	formatEntrySubtitle,
	formatMessage,
	resolveLocalizedName,
	resolveLocalizedProse,
	type Messages,
} from "@/lib/i18n";
import type { TranslateRef } from "@/lib/translate-utils";

interface FilterOption {
	value: string;
	label: string;
}

function getSubFilterOptions(
	tab: AovCategory,
	messages: Messages
): FilterOption[] | null {
	const allOption: FilterOption = { value: "all", label: messages.common.all };
	switch (tab) {
		case "heroes":
			return [
				allOption,
				...Object.entries(messages.taxonomy.roles).map(([value, label]) => ({
					value,
					label,
				})),
			];
		case "items":
			return [
				allOption,
				...Object.entries(messages.taxonomy.itemCategories).map(
					([value, label]) => ({ value, label })
				),
			];
		case "arcana":
			return [
				allOption,
				...(["red", "purple", "green"] as const).map((value) => ({
					value,
					label: messages.taxonomy.arcanaColors[value],
				})),
			];
		case "enchantment":
			return [
				allOption,
				...Object.entries(messages.taxonomy.factions).map(([value, label]) => ({
					value,
					label,
				})),
			];
		case "spells":
			return null;
	}
}

interface CatalogBrowserProps {
	lookupRef: RefObject<HTMLElement | null>;
	catalog: AovCatalog;
	buildsByHero: Record<string, HeroBuild[]>;
	activeTab: AovCategory;
	searchScope: "all" | AovCategory;
	query: string;
	normalizedQuery: string;
	subFilter: string;
	arcanaTier: number | "all";
	expanded: boolean;
	selectedEntry: AovEntry | null;
	filteredEntries: AovEntry[];
	visibleEntries: AovEntry[];
	onSelectTab: (cat: AovCategory) => void;
	onSelectSubFilter: (value: string) => void;
	onSelectArcanaTier: (value: number | "all") => void;
	onSelectEntry: (entry: AovEntry | null) => void;
	onToggleExpand: () => void;
	onResetFilters: () => void;
}

export function CatalogBrowser({
	lookupRef,
	catalog,
	buildsByHero,
	activeTab,
	searchScope,
	query,
	normalizedQuery,
	subFilter,
	arcanaTier,
	expanded,
	selectedEntry,
	filteredEntries,
	visibleEntries,
	onSelectTab,
	onSelectSubFilter,
	onSelectArcanaTier,
	onSelectEntry,
	onToggleExpand,
	onResetFilters,
}: CatalogBrowserProps) {
	const { locale, messages } = useLocale();

	const subFilterOptions = useMemo(
		() => getSubFilterOptions(activeTab, messages),
		[activeTab, messages]
	);

	const arcanaTierOptions = useMemo<{ value: number | "all"; label: string }[]>(
		() => [
			{ value: "all", label: messages.taxonomy.arcanaTiers.all },
			{ value: 1, label: messages.taxonomy.arcanaTiers["1"] },
			{ value: 2, label: messages.taxonomy.arcanaTiers["2"] },
			{ value: 3, label: messages.taxonomy.arcanaTiers["3"] },
		],
		[messages]
	);

	const detailTranslateRefs = useMemo<TranslateRef[]>(() => {
		if (locale === "vi" || !selectedEntry || !selectedEntry.dbId) return [];
		if (
			selectedEntry.category !== "spells" &&
			selectedEntry.category !== "enchantment" &&
			selectedEntry.category !== "arcana"
		) {
			return [];
		}
		if (!selectedEntry.description?.trim()) return [];
		const field =
			selectedEntry.category === "arcana" ? "summary" : "description";
		if (resolveLocalizedProse("", selectedEntry.i18n, locale, field)) {
			return [];
		}
		const table =
			selectedEntry.category === "enchantment"
				? "enchantments"
				: selectedEntry.category;
		return [{ table, id: selectedEntry.dbId }];
	}, [locale, selectedEntry]);

	const { getField, isTranslating } =
		useDynamicTranslations(detailTranslateRefs);

	let selectedTranslatedProse: string | undefined;
	if (
		locale !== "vi" &&
		selectedEntry?.dbId &&
		(selectedEntry.category === "spells" ||
			selectedEntry.category === "enchantment" ||
			selectedEntry.category === "arcana")
	) {
		const table =
			selectedEntry.category === "enchantment"
				? "enchantments"
				: selectedEntry.category;
		const field =
			selectedEntry.category === "arcana" ? "summary" : "description";
		const candidate = getField(table, selectedEntry.dbId, field, "");
		if (candidate && candidate !== (selectedEntry.description ?? "").trim()) {
			selectedTranslatedProse = candidate;
		}
	}

	const selectedName = selectedEntry
		? resolveLocalizedName(selectedEntry.name, selectedEntry.i18n, locale)
		: "";
	const selectedDescription = selectedEntry
		? formatEntrySubtitle(
				selectedEntry,
				locale,
				messages,
				selectedTranslatedProse,
				{ allowVietnameseProseFallback: true }
			) || messages.catalog.detailDefaultFallback
		: "";

	return (
		<section
			id="lookup"
			ref={lookupRef}
			aria-labelledby="lookup-heading"
			className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] overflow-hidden"
		>
			<div className="px-5 pt-4 pb-3 border-b border-[var(--border-default)] flex flex-wrap items-center justify-between gap-2">
				<h2
					id="lookup-heading"
					className="text-base sm:text-[17px] font-bold text-[var(--ink-primary)] tracking-[-0.01em]"
				>
					{messages.catalog.sectionTitle}
				</h2>
			</div>

			{/* Category Tab Bar */}
			<div
				role="tablist"
				aria-label={messages.catalog.tablistAria}
				className="px-4 border-b border-[var(--border-default)] flex items-center gap-1 overflow-x-auto bg-[var(--surface-subtle)]"
			>
				{CATEGORY_META.map((cat) => {
					const isActive =
						activeTab === cat.id && !(normalizedQuery && searchScope === "all");
					const count = catalog[cat.id].length;
					return (
						<button
							key={cat.id}
							type="button"
							role="tab"
							aria-selected={isActive}
							onClick={() => onSelectTab(cat.id)}
							className={`px-3 py-3 text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1.5 border-b-2 transition-colors shrink-0 cursor-pointer focus-visible:outline-offset-[-2px] ${
								isActive
									? "border-[var(--brand-500)] text-[var(--brand-ink)] bg-[var(--surface-card)]"
									: "border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
							}`}
						>
							<span>{messages.taxonomy.categories[cat.id]}</span>
							<span
								className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums ${
									isActive
										? "bg-[var(--brand-100)] text-[var(--brand-ink)]"
										: "bg-[var(--surface-ground)] text-[var(--ink-secondary)]"
								}`}
							>
								{count}
							</span>
						</button>
					);
				})}
			</div>

			{/* Dynamic Sub-Category Filter Strip */}
			{!normalizedQuery && subFilterOptions && (
				<div className="px-5 py-2.5 border-b border-[var(--border-default)] flex flex-wrap items-center gap-1.5">
					{subFilterOptions.map((opt) => {
						const selected = subFilter === opt.value;
						return (
							<button
								key={opt.value}
								type="button"
								onClick={() => onSelectSubFilter(opt.value)}
								className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
									selected
										? "bg-[var(--brand-600)] text-white"
										: "bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
								}`}
							>
								{opt.label}
							</button>
						);
					})}

					{activeTab === "arcana" && (
						<>
							<span
								aria-hidden="true"
								className="w-px h-4 bg-[var(--border-strong)] mx-1"
							/>
							{arcanaTierOptions.map((tierOpt) => {
								const selected = arcanaTier === tierOpt.value;
								return (
									<button
										key={String(tierOpt.value)}
										type="button"
										onClick={() => onSelectArcanaTier(tierOpt.value)}
										className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
											selected
												? "bg-[var(--brand-600)] text-white"
												: "bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
										}`}
									>
										{tierOpt.label}
									</button>
								);
							})}
						</>
					)}
				</div>
			)}

			{/* Inline Selected Asset Inspector */}
			{selectedEntry && selectedEntry.category === "heroes" ? (
				<HeroBuildCard
					hero={{
						slug: selectedEntry.slug,
						name: selectedEntry.name,
						role: selectedEntry.group,
						roleLabel: formatEntrySubtitle(selectedEntry, locale, messages),
						iconUrl: selectedEntry.image,
						i18n: selectedEntry.i18n,
					}}
					builds={buildsByHero[selectedEntry.slug] ?? []}
					variant="inline"
					onClose={() => onSelectEntry(null)}
					fallbackCounterHref={`/counter?enemy=${selectedEntry.slug}`}
				/>
			) : (
				selectedEntry && (
					<div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--brand-100)]/55 flex items-start gap-4 animate-panel-reveal">
						<img
							src={selectedEntry.image}
							alt={selectedName}
							width={64}
							height={64}
							className="w-16 h-16 rounded-xl object-cover border border-[var(--brand-200)] bg-[var(--surface-card)] shrink-0"
						/>
						<div className="min-w-0 flex-1">
							<div className="flex flex-wrap items-center gap-2">
								<h3 className="text-base font-bold text-[var(--ink-primary)]">
									{selectedName}
								</h3>
								<span className="px-2 py-0.5 rounded text-xs font-semibold bg-[var(--brand-600)] text-white">
									{messages.taxonomy.categories[selectedEntry.category]}
								</span>
								{isTranslating ? (
									<span className="px-2 py-0.5 rounded text-xs font-medium bg-[var(--surface-card)] text-[var(--ink-secondary)]">
										{messages.common.autoTranslating}
									</span>
								) : (
									selectedTranslatedProse && (
										<span className="px-2 py-0.5 rounded text-xs font-medium bg-[var(--surface-card)] text-[var(--ink-secondary)]">
											{messages.common.autoTranslatedBadge}
										</span>
									)
								)}
							</div>
							<p className="mt-1 text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed max-w-[65ch]">
								{selectedDescription}
							</p>
						</div>
						<button
							type="button"
							onClick={() => onSelectEntry(null)}
							aria-label={messages.catalog.detailCloseAria}
							className="p-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-card)] transition-colors cursor-pointer"
						>
							<CloseIcon className="w-4 h-4" />
						</button>
					</div>
				)
			)}

			{/* Asset Matrix Grid */}
			<div className="p-5">
				{visibleEntries.length > 0 ? (
					<>
						<div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-x-3 gap-y-4">
							{visibleEntries.map((item) => {
								const isSelected =
									selectedEntry?.id === item.id &&
									selectedEntry?.category === item.category;
								const displayName = resolveLocalizedName(
									item.name,
									item.i18n,
									locale
								);
								const displaySub = formatEntrySubtitle(
									item,
									locale,
									messages,
									undefined,
									{ allowVietnameseProseFallback: false }
								);
								return (
									<button
										key={`${item.category}-${item.id}`}
										type="button"
										onClick={() => onSelectEntry(item)}
										className={`group flex flex-col items-center text-center rounded-xl p-1.5 transition-colors cursor-pointer ${
											isSelected
												? "bg-[var(--brand-100)] ring-1 ring-[var(--brand-600)]"
												: "hover:bg-[var(--surface-hover)]"
										}`}
									>
										<div className="w-full aspect-square rounded-xl overflow-hidden border border-[var(--border-default)] group-hover:border-[var(--brand-500)] bg-[var(--surface-subtle)] transition-colors">
											<img
												src={item.image}
												alt={displayName}
												width={120}
												height={120}
												loading="lazy"
												className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-200"
											/>
										</div>
										<span className="mt-1.5 text-xs font-semibold text-[var(--ink-primary)] leading-snug line-clamp-1 w-full">
											{displayName}
										</span>
										{displaySub && item.category !== "spells" && (
											<span className="text-[11px] text-[var(--ink-muted)] line-clamp-1 w-full tabular-nums">
												{displaySub}
											</span>
										)}
									</button>
								);
							})}
						</div>

						{!normalizedQuery && filteredEntries.length > 24 && (
							<div className="mt-5 pt-4 border-t border-[var(--border-default)] flex justify-center">
								<button
									type="button"
									onClick={onToggleExpand}
									className="h-9 px-5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:bg-[var(--brand-100)] hover:border-[var(--brand-500)] text-xs sm:text-sm font-semibold text-[var(--ink-primary)] transition-colors cursor-pointer tabular-nums"
								>
									{expanded
										? messages.catalog.collapseLabel
										: formatMessage(messages.catalog.showAllTemplate, {
												count: filteredEntries.length,
												category:
													messages.taxonomy.categories[
														activeTab
													].toLowerCase(),
											})}
								</button>
							</div>
						)}
					</>
				) : (
					<div className="py-12 text-center">
						<p className="text-sm font-semibold text-[var(--ink-primary)]">
							{formatMessage(messages.catalog.emptyState, { query })}
						</p>
						<p className="mt-1 text-xs text-[var(--ink-secondary)]">
							{messages.catalog.emptyStateHint}
						</p>
						<button
							type="button"
							onClick={onResetFilters}
							className="mt-4 h-9 px-4 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white text-xs font-semibold transition-colors cursor-pointer"
						>
							{messages.common.resetFilter}
						</button>
					</div>
				)}
			</div>
		</section>
	);
}
