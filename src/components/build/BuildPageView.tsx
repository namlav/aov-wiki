"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { HeroBuildCard } from "@/components/build/HeroBuildCard";
import { CloseIcon, ExternalLinkIcon, SearchIcon } from "@/components/Icons";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { AovSectionNav } from "@/components/layout/AovSectionNav";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LiquidEmeraldStage } from "@/components/layout/LiquidEmeraldStage";
import type { HeroBuildPageData } from "@/lib/build-data";
import {
	formatMessage,
	matchesMultilingualSearch,
	resolveLocalizedName,
} from "@/lib/i18n";

export function BuildPageView({ data }: { data: HeroBuildPageData }) {
	const { locale, messages } = useLocale();
	const [heroSearch, setHeroSearch] = useState("");
	const [focused, setFocused] = useState(false);
	const boxRef = useRef<HTMLDivElement>(null);

	const rolesMap = messages.taxonomy.roles as Record<string, string>;
	const resolveRoleLabel = (role: string, fallbackVi: string) =>
		(role && rolesMap[role.toLowerCase()]) ||
		(locale === "vi" ? fallbackVi : "") ||
		messages.taxonomy.subtitles.heroFallback;

	const heroName = resolveLocalizedName(data.hero.name, data.hero.i18n, locale);
	const heroRoleLabel = resolveRoleLabel(data.hero.role, data.hero.roleLabel);

	const trimmedSearch = heroSearch.trim();

	const matchingHeroes = useMemo(() => {
		if (!trimmedSearch) return [];
		return data.allHeroes
			.filter((h) =>
				matchesMultilingualSearch(
					trimmedSearch,
					h.name,
					h.i18n,
					rolesMap[h.role.toLowerCase()] ?? h.roleLabel,
					h.slug
				)
			)
			.slice(0, 8);
	}, [data.allHeroes, trimmedSearch, rolesMap]);

	const primaryCounterHref = data.countersByLane[0]
		? `/counter?lane=${data.countersByLane[0].lane}&enemy=${data.hero.slug}`
		: `/counter`;

	return (
		<>
			{/* Emerald Liquid Glass Banner + Quick Hero Switcher */}
			<LiquidEmeraldStage
				as="section"
				className="text-[var(--ink-on-brand)] pt-3 pb-7 md:pb-8"
			>
				<AovSectionNav activeItem="builds" />

				<div className="relative z-10 max-w-[1140px] mx-auto px-4 flex flex-col items-center text-center">
					<div className="flex items-center justify-center gap-3.5 sm:gap-4 mb-3">
						<BrandLogo src={data.siteLogoUrl} alt={messages.common.logoAlt} />
						<div className="text-left">
							<h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(6,36,18,0.28)]">
								{formatMessage(messages.builds.heroPageTitleTemplate, {
									name: heroName,
								})}
							</h1>
							<p className="text-xs sm:text-sm text-[var(--ink-on-brand-muted)] mt-0.5">
								{formatMessage(messages.builds.heroPageSubtitleTemplate, {
									role: heroRoleLabel,
								})}
							</p>
						</div>
					</div>

					{/* Quick Hero Switch Search */}
					<div ref={boxRef} className="relative w-full max-w-[540px] mt-2">
						<div className="liquid-glass-search flex items-center text-[#13241a] rounded-full h-11 pl-3.5 pr-2">
							<SearchIcon className="w-4 h-4 text-[#2c4a38] shrink-0 mr-2" />
							<input
								type="text"
								value={heroSearch}
								onFocus={() => setFocused(true)}
								onBlur={() => window.setTimeout(() => setFocused(false), 150)}
								onChange={(e) => {
									setHeroSearch(e.target.value);
									setFocused(true);
								}}
								placeholder={messages.builds.quickSwitchPlaceholder}
								aria-label={messages.builds.quickSwitchAria}
								className="w-full bg-transparent text-sm text-[#13241a] placeholder:text-[#4d6056] focus:outline-none"
							/>
							{heroSearch && (
								<button
									type="button"
									onClick={() => setHeroSearch("")}
									aria-label={messages.common.clearSearchAria}
									className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[#2c4a38] hover:bg-black/8 cursor-pointer shrink-0"
								>
									<CloseIcon className="w-3.5 h-3.5" />
								</button>
							)}
						</div>

						{focused && trimmedSearch.length > 0 && (
							<div className="absolute left-0 right-0 mt-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-default)] shadow-lg overflow-hidden z-30 text-left">
								{matchingHeroes.length === 0 ? (
									<div className="px-4 py-3 text-xs text-[var(--ink-secondary)]">
										{formatMessage(messages.builds.quickSwitchEmptyTemplate, {
											query: heroSearch,
										})}
									</div>
								) : (
									<div className="divide-y divide-[var(--border-default)] max-h-72 overflow-y-auto">
										{matchingHeroes.map((h) => {
											const hName = resolveLocalizedName(
												h.name,
												h.i18n,
												locale
											);
											const hRole = resolveRoleLabel(h.role, h.roleLabel);
											return (
												<Link
													key={h.slug}
													href={`/build/${h.slug}`}
													onClick={() => {
														setHeroSearch("");
														setFocused(false);
													}}
													className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-hover)] transition-colors"
												>
													<div className="flex items-center gap-3 min-w-0">
														<img
															src={h.iconUrl}
															alt={hName}
															width={36}
															height={36}
															className="w-9 h-9 rounded-lg object-cover bg-[var(--surface-subtle)] shrink-0"
														/>
														<div className="min-w-0">
															<div className="text-sm font-bold text-[var(--ink-primary)] truncate">
																{hName}
															</div>
															<div className="text-xs text-[var(--ink-secondary)]">
																{hRole}
															</div>
														</div>
													</div>
													<span className="text-xs font-semibold text-[var(--brand-ink)] shrink-0">
														{messages.builds.viewBuildLabel}
													</span>
												</Link>
											);
										})}
									</div>
								)}
							</div>
						)}
					</div>
				</div>
			</LiquidEmeraldStage>

			{/* Main Focused Build Container */}
			<main className="max-w-[1140px] mx-auto px-4 py-5 sm:py-6 flex-1 w-full">
				<nav
					aria-label={messages.builds.breadcrumbAria}
					className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-secondary)] mb-4"
				>
					<Link href="/" className="hover:text-[var(--brand-ink)] font-medium">
						{messages.builds.breadcrumbHome}
					</Link>
					<span aria-hidden="true">/</span>
					<Link
						href="/build"
						className="hover:text-[var(--brand-ink)] font-medium"
					>
						{messages.builds.breadcrumbBuilds}
					</Link>
					<span aria-hidden="true">/</span>
					<span className="font-semibold text-[var(--ink-primary)]">
						{formatMessage(messages.builds.heroPageTitleTemplate, {
							name: heroName,
						})}
					</span>
				</nav>

				<HeroBuildCard
					hero={data.hero}
					builds={data.builds}
					variant="page"
					fallbackCounterHref={primaryCounterHref}
				/>

				{data.countersByLane.length > 0 && (
					<section className="mt-4 bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-3">
						<div>
							<h2 className="text-sm font-bold text-[var(--ink-primary)]">
								{formatMessage(messages.builds.counterSectionTitleTemplate, {
									name: heroName,
								})}
							</h2>
							<p className="text-xs text-[var(--ink-secondary)] mt-0.5">
								{formatMessage(messages.builds.counterSectionSubtitleTemplate, {
									name: heroName,
								})}
							</p>
						</div>
						<div className="flex flex-wrap items-center gap-2">
							{data.countersByLane.map((item) => (
								<Link
									key={item.lane}
									href={`/counter?lane=${item.lane}&enemy=${data.hero.slug}`}
									className="h-8 px-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-default)] hover:border-[var(--brand-600)] hover:bg-[var(--brand-100)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 transition-colors"
								>
									<span>{messages.taxonomy.lanes[item.lane].label}</span>
									<ExternalLinkIcon className="w-3 h-3 text-[var(--brand-ink)]" />
								</Link>
							))}
						</div>
					</section>
				)}
			</main>
		</>
	);
}
