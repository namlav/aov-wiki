"use client";

import { useEffect, useRef, useState } from "react";
import {
	ChevronDownIcon,
	CloseIcon,
	PlatformIcon,
	SearchIcon,
} from "@/components/Icons";
import { HERO_SHORTCUT_LINKS, NAMLAV_PROFILE } from "@/data/namlav-links";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { AovSectionNav } from "@/components/layout/AovSectionNav";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LiquidEmeraldStage } from "@/components/layout/LiquidEmeraldStage";
import {
	type AovCatalog,
	type AovCategory,
	type AovEntry,
} from "@/lib/aov-taxonomy";
import {
	formatEntrySubtitle,
	formatMessage,
	resolveLocalizedName,
} from "@/lib/i18n";

interface LiquidHeroProps {
	catalog: AovCatalog;
	logoUrl: string;
	activeNav: "home" | AovCategory;
	searchScope: "all" | AovCategory;
	query: string;
	normalizedQuery: string;
	instantSuggestions: AovEntry[];
	onResetHome: () => void;
	onSelectNavCategory: (cat: AovCategory) => void;
	onChangeScope: (scope: "all" | AovCategory) => void;
	onChangeQuery: (value: string) => void;
	onClearQuery: () => void;
	onSubmitSearch: (e: React.FormEvent) => void;
	onPickSuggestion: (entry: AovEntry) => void;
}

export function LiquidHero({
	catalog,
	logoUrl,
	activeNav,
	searchScope,
	query,
	normalizedQuery,
	instantSuggestions,
	onResetHome,
	onSelectNavCategory,
	onChangeScope,
	onChangeQuery,
	onClearQuery,
	onSubmitSearch,
	onPickSuggestion,
}: LiquidHeroProps) {
	const { locale, messages } = useLocale();
	const [searchOpen, setSearchOpen] = useState(false);
	const searchBoxRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		function handleClickOutside(e: MouseEvent) {
			if (
				searchBoxRef.current &&
				!searchBoxRef.current.contains(e.target as Node)
			) {
				setSearchOpen(false);
			}
		}
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, []);

	return (
		<LiquidEmeraldStage className="text-white pt-3 pb-7 md:pb-8 border-b border-white/25">
			<AovSectionNav
				activeItem={activeNav === "home" ? "all" : activeNav}
				onSelectAll={onResetHome}
				onSelectCategory={onSelectNavCategory}
			/>

			{/* Centered Emerald Liquid Glass Hero */}
			<section
				aria-label={messages.hero.sectionAria}
				className="relative z-10"
			>
				<div className="max-w-[1140px] mx-auto px-4 flex flex-col items-center text-center">
					<div className="flex items-center justify-center gap-3.5 sm:gap-4 mb-5">
						<BrandLogo src={logoUrl} alt={messages.common.logoAlt} />
						<h1 className="text-4xl sm:text-[46px] font-extrabold tracking-[-0.02em] leading-none text-white drop-shadow-[0_2px_14px_rgba(6,36,18,0.28)]">
							{NAMLAV_PROFILE.name}
						</h1>
					</div>

					{/* Sculpted Crystal Liquid-Glass Pill Search Bar */}
					<div ref={searchBoxRef} className="relative w-full max-w-[740px] mb-4">
						<form
							onSubmit={(e) => {
								setSearchOpen(false);
								onSubmitSearch(e);
							}}
							role="search"
							aria-label={messages.hero.searchFormAria}
							className="liquid-glass-search flex items-center text-[#13241a] rounded-full h-[56px] pl-2 pr-2"
						>
							<div className="relative shrink-0 flex items-center">
								<label htmlFor="search-scope" className="sr-only">
									{messages.hero.searchScopeAria}
								</label>
								<select
									id="search-scope"
									value={searchScope}
									onChange={(e) =>
										onChangeScope(e.target.value as "all" | AovCategory)
									}
									className="appearance-none bg-transparent text-[#13241a] font-semibold text-xs sm:text-sm pl-3 sm:pl-4 pr-7 sm:pr-8 h-10 rounded-l-full focus:outline-none cursor-pointer max-w-[96px] sm:max-w-none"
								>
									<option value="all">{messages.common.all}</option>
									<option value="heroes">
										{messages.taxonomy.categories.heroes} (
										{catalog.heroes.length})
									</option>
									<option value="items">
										{messages.taxonomy.categories.items} ({catalog.items.length}
										)
									</option>
									<option value="arcana">
										{messages.taxonomy.categories.arcana} (
										{catalog.arcana.length})
									</option>
									<option value="enchantment">
										{messages.taxonomy.categories.enchantment} (
										{catalog.enchantment.length})
									</option>
									<option value="spells">
										{messages.taxonomy.categories.spells} (
										{catalog.spells.length})
									</option>
								</select>
								<ChevronDownIcon className="w-4 h-4 text-[#2c4a38] pointer-events-none absolute right-1.5 sm:right-2" />
							</div>

							<span
								aria-hidden="true"
								className="w-px h-6 bg-[#148040]/20 mx-1 shrink-0"
							/>

							<div className="flex-1 flex items-center min-w-0 px-1.5 sm:px-2">
								<label htmlFor="aov-search-input" className="sr-only">
									{messages.hero.searchInputAria}
								</label>
								<input
									id="aov-search-input"
									type="text"
									value={query}
									onFocus={() => setSearchOpen(true)}
									onChange={(e) => {
										onChangeQuery(e.target.value);
										setSearchOpen(true);
									}}
									placeholder={messages.hero.searchPlaceholder}
									className="w-full min-w-0 bg-transparent text-[13px] sm:text-[15px] text-[#13241a] placeholder:text-[#3b5746] focus:outline-none focus-visible:outline-none"
								/>
								{query && (
									<button
										type="button"
										onClick={onClearQuery}
										aria-label={messages.hero.searchClearAria}
										className="p-1.5 text-[#3b5746] hover:text-[#13241a] cursor-pointer shrink-0"
									>
										<CloseIcon className="w-4 h-4" />
									</button>
								)}
							</div>

							<span
								aria-hidden="true"
								className="hidden sm:inline-block font-extrabold text-lg tracking-tight text-[#0f6b35] mr-2.5 select-none"
							>
								GGWP
							</span>
							<button
								type="submit"
								className="liquid-glass-cta h-10 px-3.5 sm:px-5 rounded-full text-white font-bold text-xs sm:text-sm tracking-wide inline-flex items-center gap-1.5 cursor-pointer shrink-0"
							>
								<SearchIcon className="w-4 h-4 sm:hidden" />
								<span className="hidden sm:inline">
									{messages.hero.searchSubmit}
								</span>
							</button>
						</form>

						{searchOpen && normalizedQuery.length > 0 && (
							<div
								role="listbox"
								aria-label={messages.hero.suggestionsAria}
								className="absolute left-0 right-0 top-[64px] z-30 bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)] rounded-2xl shadow-[var(--shadow-popover)] overflow-hidden text-left animate-panel-reveal"
							>
								{instantSuggestions.length > 0 ? (
									<ul className="divide-y divide-[var(--border-default)]">
										{instantSuggestions.map((item) => {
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
												<li key={`${item.category}-${item.id}`}>
													<button
														type="button"
														onClick={() => {
															setSearchOpen(false);
															onPickSuggestion(item);
														}}
														className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[var(--surface-hover)] transition-colors text-left cursor-pointer"
													>
														<img
															src={item.image}
															alt=""
															width={36}
															height={36}
															className="w-9 h-9 rounded-lg object-cover border border-[var(--border-default)] bg-[var(--surface-subtle)] shrink-0"
														/>
														<div className="min-w-0 flex-1">
															<div className="text-sm font-semibold text-[var(--ink-primary)] truncate">
																{displayName}
															</div>
															{displaySub && (
																<div className="text-xs text-[var(--ink-secondary)] truncate">
																	{displaySub}
																</div>
															)}
														</div>
														<span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-[var(--brand-100)] text-[var(--brand-ink)] shrink-0">
															{messages.taxonomy.categories[item.category]}
														</span>
													</button>
												</li>
											);
										})}
									</ul>
								) : (
									<div className="px-4 py-5 text-sm text-[var(--ink-secondary)] text-center">
										{formatMessage(messages.hero.suggestionsEmptyTemplate, {
											query,
										})}
									</div>
								)}
							</div>
						)}
					</div>

					{/* 9 Liquid-Glass Creator Shortcut Pills */}
					<div
						id="linkbio"
						aria-label={messages.hero.shortcutsAria}
						className="flex flex-wrap items-center justify-center gap-2 max-w-[940px]"
					>
						{HERO_SHORTCUT_LINKS.map((link) => (
							<a
								key={link.id}
								href={link.href}
								target="_blank"
								rel="noopener noreferrer"
								className="liquid-glass-pill inline-flex items-center gap-2 h-8 pl-1.5 pr-3.5 rounded-full text-xs sm:text-[13px] font-semibold"
							>
								<span className="w-5 h-5 rounded-full bg-white/95 text-[#182620] inline-flex items-center justify-center shadow-[0_1px_2px_rgba(6,38,19,0.18)] shrink-0">
									<PlatformIcon platform={link.platform} className="w-3 h-3 shrink-0" />
								</span>
								<span className="drop-shadow-[0_1px_2px_rgba(6,38,19,0.28)]">
									{link.label}
								</span>
							</a>
						))}
					</div>
				</div>
			</section>
		</LiquidEmeraldStage>
	);
}
