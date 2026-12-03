"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CatalogBrowser } from "@/components/home/CatalogBrowser";
import { ContactCard } from "@/components/home/ContactCard";
import { DonateCard } from "@/components/home/DonateCard";
import { LiquidHero } from "@/components/home/LiquidHero";
import { MusicCard } from "@/components/home/MusicCard";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { NAMLAV_PROFILE } from "@/data/namlav-links";
import {
	type AovCatalog,
	type AovCategory,
	type AovEntry,
	type BrandMedia,
	type HeroBuild,
} from "@/lib/aov-taxonomy";
import {
	formatEntrySubtitle,
	matchesMultilingualSearch,
	normalizeSearchText,
	resolveLocalizedName,
} from "@/lib/i18n";

const VALID_CATEGORIES = new Set<AovCategory>([
	"heroes",
	"items",
	"arcana",
	"enchantment",
	"spells",
]);

export function NamlavPortal({
	catalog,
	brandMedia,
	buildsByHero = {},
}: {
	catalog: AovCatalog;
	brandMedia?: BrandMedia;
	buildsByHero?: Record<string, HeroBuild[]>;
}) {
	const { locale, messages } = useLocale();
	const logoUrl = brandMedia?.logoUrl || NAMLAV_PROFILE.avatar;
	const donateQrUrl = brandMedia?.donateQrUrl || NAMLAV_PROFILE.donateQr;

	const [activeNav, setActiveNav] = useState<"home" | AovCategory>("home");
	const [activeTab, setActiveTab] = useState<AovCategory>("heroes");
	const [searchScope, setSearchScope] = useState<"all" | AovCategory>("all");
	const [query, setQuery] = useState("");
	const [subFilter, setSubFilter] = useState<string>("all");
	const [arcanaTier, setArcanaTier] = useState<number | "all">("all");
	const [expanded, setExpanded] = useState(false);
	const [selectedEntry, setSelectedEntry] = useState<AovEntry | null>(null);

	const lookupRef = useRef<HTMLElement>(null);

	useEffect(() => {
		const rafId = window.requestAnimationFrame(() => {
			const params = new URLSearchParams(window.location.search);
			const heroSlug = params.get("hero")?.trim().toLowerCase();
			if (heroSlug) {
				const matched = catalog.heroes.find((h) => h.slug === heroSlug);
				if (matched) {
					setActiveNav("heroes");
					setActiveTab("heroes");
					setSelectedEntry(matched);
					return;
				}
			}
			const cat = params.get("cat");
			if (cat && VALID_CATEGORIES.has(cat as AovCategory)) {
				const category = cat as AovCategory;
				setActiveNav(category);
				setActiveTab(category);
			}
		});
		return () => {
			window.cancelAnimationFrame(rafId);
		};
	}, [catalog.heroes]);

	const allEntries = useMemo(
		() => [
			...catalog.heroes,
			...catalog.items,
			...catalog.arcana,
			...catalog.enchantment,
			...catalog.spells,
		],
		[catalog]
	);

	const normalizedQuery = useMemo(() => normalizeSearchText(query), [query]);

	const instantSuggestions = useMemo(() => {
		if (!normalizedQuery) return [];
		const pool = searchScope === "all" ? allEntries : catalog[searchScope];
		return pool
			.filter((item) => {
				const sub = formatEntrySubtitle(item, locale, messages);
				const extraText =
					locale === "vi" || !item.sub ? sub : `${sub} ${item.sub}`;
				return matchesMultilingualSearch(
					query,
					item.name,
					item.i18n,
					extraText,
					item.slug
				);
			})
			.slice(0, 6);
	}, [allEntries, catalog, locale, messages, normalizedQuery, query, searchScope]);

	const filteredEntries = useMemo(() => {
		const isSearching = normalizedQuery.length > 0;
		const pool =
			isSearching && searchScope === "all" ? allEntries : catalog[activeTab];

		return pool.filter((item) => {
			if (!isSearching) {
				if (
					subFilter !== "all" &&
					(item.group ?? "").toLowerCase() !== subFilter
				) {
					return false;
				}
				if (
					activeTab === "arcana" &&
					arcanaTier !== "all" &&
					item.tier !== arcanaTier
				) {
					return false;
				}
				return true;
			}
			const sub = formatEntrySubtitle(item, locale, messages);
			const extraText =
				locale === "vi" || !item.sub ? sub : `${sub} ${item.sub}`;
			return matchesMultilingualSearch(
				query,
				item.name,
				item.i18n,
				extraText,
				item.slug
			);
		});
	}, [
		activeTab,
		allEntries,
		arcanaTier,
		catalog,
		locale,
		messages,
		normalizedQuery,
		query,
		searchScope,
		subFilter,
	]);

	const visibleEntries = useMemo(() => {
		if (normalizedQuery || expanded) return filteredEntries;
		return filteredEntries.slice(0, 24);
	}, [expanded, filteredEntries, normalizedQuery]);

	function selectCategory(cat: AovCategory, scrollToLookup = false) {
		setActiveNav(cat);
		setActiveTab(cat);
		setSubFilter("all");
		setArcanaTier("all");
		setExpanded(false);
		setSelectedEntry(null);
		if (scrollToLookup && lookupRef.current) {
			lookupRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
		}
	}

	function handleSearchSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (searchScope !== "all") {
			setActiveTab(searchScope);
		} else if (instantSuggestions.length > 0) {
			setActiveTab(instantSuggestions[0].category);
			setSelectedEntry(instantSuggestions[0]);
		}
		if (lookupRef.current) {
			lookupRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
		}
	}

	function handlePickSuggestion(entry: AovEntry) {
		setActiveTab(entry.category);
		setQuery(resolveLocalizedName(entry.name, entry.i18n, locale));
		setSelectedEntry(entry);
		if (lookupRef.current) {
			lookupRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
		}
	}

	return (
		<div className="min-h-screen flex flex-col bg-[var(--surface-ground)] text-[var(--ink-primary)]">
			<SiteHeader />

			<main id="top" className="flex-1">
				<LiquidHero
					catalog={catalog}
					logoUrl={logoUrl}
					activeNav={activeNav}
					searchScope={searchScope}
					query={query}
					normalizedQuery={normalizedQuery}
					instantSuggestions={instantSuggestions}
					onResetHome={() => {
						setActiveNav("home");
						setQuery("");
						setSelectedEntry(null);
					}}
					onSelectNavCategory={(cat) => selectCategory(cat, true)}
					onChangeScope={(val) => {
						setSearchScope(val);
						if (val !== "all") setActiveTab(val);
					}}
					onChangeQuery={setQuery}
					onClearQuery={() => {
						setQuery("");
						setSelectedEntry(null);
					}}
					onSubmitSearch={handleSearchSubmit}
					onPickSuggestion={handlePickSuggestion}
				/>

				<div className="max-w-[1140px] mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_328px] gap-4 items-start">
					<CatalogBrowser
						lookupRef={lookupRef}
						catalog={catalog}
						buildsByHero={buildsByHero}
						activeTab={activeTab}
						searchScope={searchScope}
						query={query}
						normalizedQuery={normalizedQuery}
						subFilter={subFilter}
						arcanaTier={arcanaTier}
						expanded={expanded}
						selectedEntry={selectedEntry}
						filteredEntries={filteredEntries}
						visibleEntries={visibleEntries}
						onSelectTab={(cat) => {
							setSearchScope(cat);
							selectCategory(cat, false);
						}}
						onSelectSubFilter={(val) => {
							setSubFilter(val);
							setExpanded(false);
						}}
						onSelectArcanaTier={(val) => {
							setArcanaTier(val);
							setExpanded(false);
						}}
						onSelectEntry={setSelectedEntry}
						onToggleExpand={() => setExpanded((prev) => !prev)}
						onResetFilters={() => {
							setQuery("");
							setSearchScope("all");
							setSubFilter("all");
							setArcanaTier("all");
						}}
					/>

					<aside className="space-y-4">
						<MusicCard />
						<DonateCard donateQrUrl={donateQrUrl} />
						<ContactCard />
					</aside>
				</div>
			</main>

			<SiteFooter onSelectCategory={(cat) => selectCategory(cat, true)} />
		</div>
	);
}
