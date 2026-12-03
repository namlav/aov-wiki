"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
	CheckIcon,
	CloseIcon,
	ExternalLinkIcon,
	ShareIcon,
} from "@/components/Icons";
import {
	useDynamicTranslations,
	useLocale,
} from "@/components/i18n/LocaleProvider";
import {
	type BuildArcanaSlot,
	type HeroBuild,
} from "@/lib/aov-taxonomy";
import {
	formatMessage,
	resolveLocalizedName,
	type I18nCatalogMap,
	type Messages,
} from "@/lib/i18n";
import type { TranslateRef } from "@/lib/translate-utils";
import { useCopyFeedback } from "@/lib/use-copy-feedback";

interface HeroBuildCardProps {
	hero: {
		slug: string;
		name: string;
		role?: string;
		roleLabel: string;
		iconUrl: string;
		i18n?: I18nCatalogMap;
	};
	builds: HeroBuild[];
	variant: "inline" | "page";
	onClose?: () => void;
	fallbackCounterHref?: string;
}

const ARCANA_BRANCH_DOT: Record<
	"red" | "purple" | "green" | "extra",
	string
> = {
	red: "bg-rose-500",
	purple: "bg-purple-500",
	green: "bg-emerald-500",
	extra: "bg-amber-500",
};

const ARCANA_BRANCH_ORDER: ("red" | "purple" | "green" | "extra")[] = [
	"red",
	"purple",
	"green",
	"extra",
];

function getArcanaBranchLabel(
	color: "red" | "purple" | "green" | "extra",
	messages: Messages
): string {
	switch (color) {
		case "red":
			return messages.builds.arcanaRed;
		case "purple":
			return messages.builds.arcanaPurple;
		case "green":
			return messages.builds.arcanaGreen;
		case "extra":
			return messages.builds.arcanaExtra;
	}
}

function groupArcanaBranches(slots: BuildArcanaSlot[], messages: Messages) {
	return ARCANA_BRANCH_ORDER.map((color) => {
		const branchSlots = slots.filter((slot) => slot.color === color);
		if (branchSlots.length === 0) return null;
		const totalCount = branchSlots.reduce((sum, s) => sum + s.count, 0);
		return {
			color,
			meta: {
				label: getArcanaBranchLabel(color, messages),
				dotClass: ARCANA_BRANCH_DOT[color],
			},
			slots: branchSlots,
			totalCount,
		};
	}).filter((branch): branch is NonNullable<typeof branch> => branch !== null);
}

const GENERIC_BUILD_TITLE_RE = /^build\s*#?\s*\d+$/i;

function isRecommendedStockTitle(title: string): boolean {
	return title.trim().toLowerCase() === "khuyên dùng";
}

export function HeroBuildCard({
	hero,
	builds,
	variant,
	onClose,
	fallbackCounterHref,
}: HeroBuildCardProps) {
	const { locale, messages } = useLocale();
	const [selection, setSelection] = useState<{ slug: string; index: number }>({
		slug: hero.slug,
		index: 0,
	});
	const { copied, copy } = useCopyFeedback();

	const activeIndex = selection.slug === hero.slug ? selection.index : 0;

	const translateRefs = useMemo<TranslateRef[]>(() => {
		if (locale === "vi" || builds.length === 0) return [];
		return builds
			.filter((b) => {
				if (!b.id) return false;
				const trimmedTitle = b.title?.trim() ?? "";
				const hasCustomTitle =
					trimmedTitle.length > 0 &&
					!GENERIC_BUILD_TITLE_RE.test(trimmedTitle) &&
					!isRecommendedStockTitle(trimmedTitle);
				const hasNote = Boolean(b.note?.trim());
				return hasCustomTitle || hasNote;
			})
			.map((b) => ({ table: "hero_builds" as const, id: b.id }));
	}, [locale, builds]);

	const { getField, isTranslating } = useDynamicTranslations(translateRefs);

	const currentBuild = builds[activeIndex] ?? builds[0] ?? null;
	const isInline = variant === "inline";

	const heroName = resolveLocalizedName(hero.name, hero.i18n, locale);
	const roleKey = (hero.role ?? "").toLowerCase();
	const rolesMap = messages.taxonomy.roles as Record<string, string>;
	const heroRoleLabel =
		(roleKey && rolesMap[roleKey]) ||
		(locale === "vi" ? hero.roleLabel : "") ||
		messages.taxonomy.subtitles.heroFallback;

	const getBuildTitle = (build: HeroBuild, idx: number) => {
		const fallback =
			build.title?.trim() ||
			formatMessage(messages.builds.defaultBuildTitleTemplate, {
				index: idx + 1,
			});
		if (locale === "vi") return fallback;
		if (GENERIC_BUILD_TITLE_RE.test(fallback)) {
			return formatMessage(messages.builds.defaultBuildTitleTemplate, {
				index: idx + 1,
			});
		}
		if (isRecommendedStockTitle(fallback)) {
			return messages.builds.recommendedTitle;
		}
		return getField("hero_builds", build.id, "title", fallback);
	};

	const currentBuildTitle = currentBuild
		? getBuildTitle(
				currentBuild,
				builds.findIndex((b) => b.id === currentBuild.id)
			)
		: "";
	const rawBuildNote = currentBuild?.note?.trim() ?? "";
	const currentBuildNote =
		currentBuild && rawBuildNote
			? getField("hero_builds", currentBuild.id, "note", rawBuildNote)
			: null;
	const hasTranslatedNote = Boolean(
		locale !== "vi" &&
			rawBuildNote &&
			currentBuildNote &&
			currentBuildNote.trim() !== rawBuildNote
	);

	const factionKey = (
		currentBuild?.mainEnchantments[0]?.faction ?? ""
	).toLowerCase();
	const factionsMap = messages.taxonomy.factions as Record<string, string>;
	const currentFactionLabel =
		(factionKey && factionsMap[factionKey]) ||
		(locale === "vi"
			? currentBuild?.mainEnchantments[0]?.factionLabel ?? ""
			: "");

	const containerClass = isInline
		? "px-4 sm:px-5 py-4 border-b border-[var(--border-default)] bg-[var(--brand-100)]/55 animate-panel-reveal"
		: "bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4 sm:p-6";

	const blockClass = isInline
		? "rounded-lg bg-[var(--surface-card)] p-3 sm:p-3.5"
		: "rounded-lg bg-[var(--surface-subtle)] p-3.5 sm:p-4";

	return (
		<div className={containerClass}>
			{/* Card Header */}
			<div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 mb-3.5 border-b border-[var(--border-default)]">
				<div className="flex items-center gap-3.5 min-w-0">
					<img
						src={hero.iconUrl}
						alt={heroName}
						width={64}
						height={64}
						className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover bg-[var(--surface-card)] shrink-0"
					/>
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2">
							<h3 className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--ink-primary)]">
								{isInline
									? formatMessage(messages.builds.cardInlineTitleTemplate, {
											name: heroName,
										})
									: formatMessage(messages.builds.cardPageTitleTemplate, {
											name: heroName,
										})}
							</h3>
							<span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--brand-600)] text-white">
								{heroRoleLabel}
							</span>
							{currentBuild?.lane && (
								<span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--brand-100)] text-[var(--brand-ink)]">
									{messages.taxonomy.lanes[currentBuild.lane].label}
								</span>
							)}
						</div>
						<p className="text-xs text-[var(--ink-secondary)] mt-1">
							{currentBuild
								? formatMessage(messages.builds.optionPrefix, {
										title: currentBuildTitle,
									})
								: formatMessage(messages.builds.noHeroBuilds, {
										name: heroName,
									})}
						</p>
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-2 max-w-full min-w-0">
					{builds.length > 1 && (
						<div
							role="tablist"
							aria-label={messages.builds.tabsAria}
							className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--surface-subtle)] max-w-full overflow-x-auto no-scrollbar"
						>
							{builds.map((b, idx) => {
								const selected = idx === activeIndex;
								return (
									<button
										key={b.id}
										type="button"
										role="tab"
										aria-selected={selected}
										onClick={() =>
											setSelection({ slug: hero.slug, index: idx })
										}
										className={`h-7 px-2.5 rounded-md text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
											selected
												? "bg-[var(--brand-600)] text-white"
												: "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
										}`}
									>
										{idx + 1}. {getBuildTitle(b, idx)}
									</button>
								);
							})}
						</div>
					)}

					{isInline ? (
						<>
							<Link
								href={`/build/${hero.slug}`}
								className="h-8 px-3 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
							>
								<span>{messages.builds.openBuildPage}</span>
								<ExternalLinkIcon className="w-3.5 h-3.5" />
							</Link>
							{fallbackCounterHref && (
								<Link
									href={fallbackCounterHref}
									className="h-8 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 transition-colors"
								>
									<span>{messages.builds.viewCounterLink}</span>
								</Link>
							)}
							{onClose && (
								<button
									type="button"
									onClick={onClose}
									aria-label={messages.builds.closeBuildAria}
									className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-card)] transition-colors cursor-pointer"
								>
									<CloseIcon className="w-4 h-4" />
								</button>
							)}
						</>
					) : (
						<button
							type="button"
							onClick={() => copy(window.location.href)}
							className="h-9 px-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-default)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
						>
							{copied ? (
								<>
									<CheckIcon className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
									<span className="text-[var(--brand-ink)]">
										{messages.builds.copiedBuildLink}
									</span>
								</>
							) : (
								<>
									<ShareIcon className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
									<span>{messages.builds.shareBuild}</span>
								</>
							)}
						</button>
					)}
				</div>
			</div>

			{/* Build Content or Empty Updating State */}
			{!currentBuild ? (
				<div
					className={`${blockClass} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
				>
					<div>
						<p className="text-sm font-semibold text-[var(--ink-primary)]">
							{formatMessage(messages.builds.noHeroBuildsTitleTemplate, {
								name: heroName,
							})}
						</p>
						<p className="text-xs text-[var(--ink-secondary)] mt-0.5">
							{messages.builds.noHeroBuildsDesc}
						</p>
					</div>
					{fallbackCounterHref && !isInline && (
						<Link
							href={fallbackCounterHref}
							className="h-8 px-3 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white text-xs font-semibold inline-flex items-center shrink-0 self-start sm:self-center transition-colors"
						>
							{messages.builds.viewCounterLink}
						</Link>
					)}
				</div>
			) : (
				<div className="space-y-3">
					{/* 1. Items (6 slots in order) */}
					<div className={blockClass}>
						<div className="flex items-center justify-between gap-2 mb-2.5">
							<span className="text-xs font-bold text-[var(--ink-primary)]">
								{messages.builds.itemsTitle}
							</span>
							<span className="text-xs text-[var(--ink-muted)] tabular-nums">
								{formatMessage(messages.builds.itemsOrderTemplate, {
									count: currentBuild.items.length,
								})}
							</span>
						</div>
						<div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
							{currentBuild.items.map(({ slot, item }) => {
								const itemName = resolveLocalizedName(
									item.name,
									item.i18n,
									locale
								);
								const itemTooltip =
									typeof item.price === "number" && item.price > 0
										? `${itemName} · ${item.price} ${messages.common.goldUnit}`
										: itemName;
								return (
									<div
										key={`${slot}:${item.slug}`}
										title={itemTooltip}
										className="flex flex-col items-center text-center gap-1.5"
									>
										<div className="relative">
											<img
												src={item.iconUrl}
												alt={itemName}
												width={52}
												height={52}
												loading="lazy"
												className="w-12 h-12 sm:w-[52px] sm:h-[52px] rounded-xl object-cover bg-[var(--surface-subtle)]"
											/>
											<span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--brand-950)] text-white text-xs font-bold tabular-nums inline-flex items-center justify-center">
												{slot}
											</span>
										</div>
										<span className="text-xs font-medium text-[var(--ink-primary)] leading-tight line-clamp-2">
											{itemName}
										</span>
									</div>
								);
							})}
						</div>
					</div>

					{/* 2. Enchantments & Spell */}
					<div
						className={
							isInline
								? "grid grid-cols-1 gap-3"
								: "grid grid-cols-1 lg:grid-cols-12 gap-3"
						}
					>
						<div className={`${blockClass} ${isInline ? "" : "lg:col-span-8"}`}>
							<div className="flex items-center justify-between gap-2 mb-2.5">
								<span className="text-xs font-bold text-[var(--ink-primary)]">
									{messages.builds.enchantmentsTitle}
								</span>
								{currentFactionLabel && (
									<span className="text-xs text-[var(--ink-muted)]">
										{currentFactionLabel}
									</span>
								)}
							</div>

							<div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4">
								{/* Main Path 3 tiers */}
								<div
									aria-label={messages.builds.mainPathLabel}
									className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0"
								>
									{currentBuild.mainEnchantments.map((ench, idx) => {
										const enchName = resolveLocalizedName(
											ench.name,
											ench.i18n,
											locale
										);
										return (
											<div
												key={`main-${idx}-${ench.slug}`}
												className="flex items-center gap-1.5 sm:gap-2 min-w-0"
											>
												{idx > 0 && (
													<span
														aria-hidden="true"
														className="w-3 sm:w-4 h-0.5 bg-[var(--border-strong)] shrink-0"
													/>
												)}
												<div className="flex flex-col items-center text-center gap-1 min-w-[56px]">
													<img
														src={ench.iconUrl}
														alt={enchName}
														width={44}
														height={44}
														loading="lazy"
														className={`rounded-full object-cover bg-[var(--surface-subtle)] ${
															idx === 2
																? "w-11 h-11 ring-2 ring-[var(--brand-600)]"
																: "w-10 h-10"
														}`}
													/>
													<span className="text-xs font-medium text-[var(--ink-primary)] leading-tight line-clamp-2 max-w-[74px]">
														{enchName}
													</span>
												</div>
											</div>
										);
									})}
								</div>

								{currentBuild.subEnchantments.length > 0 && (
									<>
										<span
											aria-hidden="true"
											className="hidden sm:block w-px h-12 bg-[var(--border-default)] shrink-0"
										/>
										{/* Sub Path 2 slots */}
										<div
											aria-label={messages.builds.subPathLabel}
											className="flex items-center gap-3 shrink-0"
										>
											{currentBuild.subEnchantments.map((ench, idx) => {
												const enchName = resolveLocalizedName(
													ench.name,
													ench.i18n,
													locale
												);
												return (
													<div
														key={`sub-${idx}-${ench.slug}`}
														className="flex flex-col items-center text-center gap-1 min-w-[56px]"
													>
														<img
															src={ench.iconUrl}
															alt={enchName}
															width={40}
															height={40}
															loading="lazy"
															className="w-10 h-10 rounded-full object-cover bg-[var(--surface-subtle)]"
														/>
														<span className="text-xs font-medium text-[var(--ink-secondary)] leading-tight line-clamp-2 max-w-[74px]">
															{enchName}
														</span>
													</div>
												);
											})}
										</div>
									</>
								)}
							</div>
						</div>

						{/* Spell */}
						<div
							className={`${blockClass} ${
								isInline ? "" : "lg:col-span-4"
							} flex flex-col justify-between`}
						>
							<span className="text-xs font-bold text-[var(--ink-primary)] mb-2.5">
								{messages.builds.spellTitle}
							</span>
							{currentBuild.spell ? (
								(() => {
									const spellName = resolveLocalizedName(
										currentBuild.spell.name,
										currentBuild.spell.i18n,
										locale
									);
									return (
										<div className="flex items-center gap-3">
											<img
												src={currentBuild.spell.iconUrl}
												alt={spellName}
												width={48}
												height={48}
												loading="lazy"
												className="w-12 h-12 rounded-xl object-cover bg-[var(--surface-subtle)] shrink-0"
											/>
											<div className="min-w-0">
												<div className="text-sm font-bold text-[var(--ink-primary)] truncate">
													{spellName}
												</div>
												{currentBuild.spell.cooldown &&
													currentBuild.spell.cooldown > 0 && (
														<div className="text-xs text-[var(--ink-secondary)] tabular-nums mt-0.5">
															{formatMessage(
																messages.taxonomy.subtitles
																	.spellCooldownTemplate,
																{ seconds: currentBuild.spell.cooldown }
															)}
														</div>
													)}
											</div>
										</div>
									);
								})()
							) : (
								<p className="text-xs text-[var(--ink-muted)]">
									{messages.builds.noSpell}
								</p>
							)}
						</div>
					</div>

					{/* 3. Arcana */}
					<div className={blockClass}>
						<div className="flex items-center justify-between gap-2 mb-2.5">
							<span className="text-xs font-bold text-[var(--ink-primary)]">
								{messages.builds.arcanaTitle}
							</span>
							<span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--brand-100)] text-[var(--brand-ink)] tabular-nums">
								{formatMessage(messages.builds.arcanaLevelTemplate, {
									level: currentBuild.arcanaTotalLevel,
								})}
							</span>
						</div>
						<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
							{groupArcanaBranches(currentBuild.arcana, messages).map(
								(branch) => (
									<div key={branch.color} className="min-w-0">
										<div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-default)]">
											<span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-primary)]">
												<span
													aria-hidden="true"
													className={`w-2 h-2 rounded-full shrink-0 ${branch.meta.dotClass}`}
												/>
												{branch.meta.label}
											</span>
											<span className="text-xs text-[var(--ink-muted)] tabular-nums">
												{formatMessage(messages.builds.arcanaCountTemplate, {
													count: branch.totalCount,
												})}
											</span>
										</div>
										<div className="space-y-2 mt-2">
											{branch.slots.map((slot) => {
												const slotName = resolveLocalizedName(
													slot.name,
													slot.i18n,
													locale
												);
												return (
													<div
														key={slot.slug}
														className="flex items-center gap-2 min-w-0"
													>
														<img
															src={slot.iconUrl}
															alt={slotName}
															width={36}
															height={36}
															loading="lazy"
															className="w-9 h-9 rounded-lg object-cover bg-[var(--surface-subtle)] shrink-0"
														/>
														<div className="min-w-0 flex-1 flex items-center gap-1.5">
															<span className="text-xs font-bold text-[var(--ink-primary)] tabular-nums shrink-0">
																×{slot.count}
															</span>
															<span
																title={slotName}
																className="text-xs font-medium text-[var(--ink-secondary)] truncate"
															>
																{slotName}
															</span>
														</div>
													</div>
												);
											})}
										</div>
									</div>
								)
							)}
						</div>
					</div>

					{currentBuildNote && (
						<p className="text-xs text-[var(--ink-secondary)] px-1 flex flex-wrap items-center gap-1.5">
							<span>
								<span className="font-semibold text-[var(--brand-ink)]">
									{messages.builds.noteTitle}
								</span>
								{currentBuildNote}
							</span>
							{locale !== "vi" &&
								(isTranslating ? (
									<span className="px-1.5 py-0.5 rounded text-xs font-medium bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
										{messages.common.autoTranslating}
									</span>
								) : (
									hasTranslatedNote && (
										<span className="px-1.5 py-0.5 rounded text-xs font-medium bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
											{messages.common.autoTranslatedBadge}
										</span>
									)
								))}
						</p>
					)}
				</div>
			)}
		</div>
	);
}
