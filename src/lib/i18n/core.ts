export const SUPPORTED_LOCALES = ["vi", "en", "th", "zh-TW", "ja", "es"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];
export type TargetLocale = Exclude<Locale, "vi">;

export interface LocaleOption {
	code: Locale;
	shortBadge: "VI" | "EN" | "TH" | "繁" | "JP" | "ES";
	nativeLabel: string;
	htmlLang: string;
	intlLocale: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
	{
		code: "vi",
		shortBadge: "VI",
		nativeLabel: "Tiếng Việt",
		htmlLang: "vi",
		intlLocale: "vi-VN",
	},
	{
		code: "en",
		shortBadge: "EN",
		nativeLabel: "English",
		htmlLang: "en",
		intlLocale: "en-US",
	},
	{
		code: "th",
		shortBadge: "TH",
		nativeLabel: "ภาษาไทย",
		htmlLang: "th",
		intlLocale: "th-TH",
	},
	{
		code: "zh-TW",
		shortBadge: "繁",
		nativeLabel: "繁體中文",
		htmlLang: "zh-Hant-TW",
		intlLocale: "zh-TW",
	},
	{
		code: "ja",
		shortBadge: "JP",
		nativeLabel: "日本語",
		htmlLang: "ja",
		intlLocale: "ja-JP",
	},
	{
		code: "es",
		shortBadge: "ES",
		nativeLabel: "Español",
		htmlLang: "es",
		intlLocale: "es-ES",
	},
];

export interface I18nCatalogEntry {
	name?: string;
	description?: string;
	summary?: string;
}

export type I18nCatalogValue = I18nCatalogEntry | string;
export type I18nCatalogMap = Partial<Record<TargetLocale, I18nCatalogValue>>;

export function isLocale(value: unknown): value is Locale {
	return (
		typeof value === "string" &&
		(SUPPORTED_LOCALES as readonly string[]).includes(value)
	);
}

export function normalizeLocale(value: string | null | undefined): Locale {
	if (!value) return "vi";
	const raw = value.trim();
	if (!raw) return "vi";
	if (isLocale(raw)) return raw;

	const normalized = raw.toLowerCase().replace(/_/g, "-");
	if (
		normalized === "zh-tw" ||
		normalized === "zh-hant" ||
		normalized === "zh-hant-tw"
	) {
		return "zh-TW";
	}
	if (normalized === "vi" || normalized.startsWith("vi-")) return "vi";
	if (normalized === "en" || normalized.startsWith("en-")) return "en";
	if (normalized === "th" || normalized.startsWith("th-")) return "th";
	if (normalized === "ja" || normalized.startsWith("ja-")) return "ja";
	if (normalized === "es" || normalized.startsWith("es-")) return "es";

	return "vi";
}

export function getLocaleOption(locale: Locale): LocaleOption {
	return LOCALE_OPTIONS.find((opt) => opt.code === locale) ?? LOCALE_OPTIONS[0];
}

function extractEntryField(
	entry: I18nCatalogValue | undefined,
	field: "name" | "description" | "summary"
): string {
	if (!entry) return "";
	if (typeof entry === "string") {
		return field === "name" ? entry.trim() : "";
	}
	const val = entry[field];
	return typeof val === "string" ? val.trim() : "";
}

export function resolveLocalizedField(
	viFallback: string,
	i18n: I18nCatalogMap | null | undefined,
	locale: Locale,
	field: "name" | "description" | "summary" = "name"
): string {
	const fallback = (viFallback ?? "").trim();
	if (locale === "vi" || !i18n) {
		return fallback;
	}

	const direct = extractEntryField(i18n[locale], field);
	if (direct) return direct;

	if (locale !== "en") {
		const englishFallback = extractEntryField(i18n.en, field);
		if (englishFallback) return englishFallback;
	}

	return fallback;
}

export function resolveLocalizedName(
	viName: string,
	i18n: I18nCatalogMap | null | undefined,
	locale: Locale
): string {
	return resolveLocalizedField(viName, i18n, locale, "name");
}

export function resolveLocalizedProse(
	viProse: string,
	i18n: I18nCatalogMap | null | undefined,
	locale: Locale,
	field: "description" | "summary" = "description"
): string {
	return resolveLocalizedField(viProse, i18n, locale, field);
}

export function getSearchableNames(
	viName: string,
	i18n: I18nCatalogMap | null | undefined,
	slug?: string
): string {
	const seen = new Set<string>();
	const addToken = (val: string | undefined) => {
		if (!val) return;
		const trimmed = val.trim();
		if (trimmed) seen.add(trimmed);
	};

	addToken(viName);
	if (slug) {
		addToken(slug);
		addToken(slug.replace(/-/g, " "));
	}

	if (i18n) {
		for (const value of Object.values(i18n)) {
			addToken(extractEntryField(value, "name"));
		}
	}

	return Array.from(seen).join(" ");
}

export function normalizeSearchText(str: string): string {
	return str
		.replace(/đ/g, "d")
		.replace(/Đ/g, "d")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.normalize("NFC")
		.toLowerCase()
		.trim();
}

export function matchesMultilingualSearch(
	query: string,
	viName: string,
	i18n?: I18nCatalogMap | null,
	extraText?: string,
	slug?: string
): boolean {
	const normalizedQuery = normalizeSearchText(query);
	if (!normalizedQuery) return true;

	const names = getSearchableNames(viName, i18n, slug);
	const haystack = extraText ? `${names} ${extraText}` : names;
	return normalizeSearchText(haystack).includes(normalizedQuery);
}

export function formatMessage(
	template: string,
	vars?: Record<string, string | number>
): string {
	if (!vars) return template;
	return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) =>
		Object.hasOwn(vars, key) ? String(vars[key]) : match
	);
}

const DATE_FORMATTERS = new Map<Locale, Intl.DateTimeFormat>();

export function formatLocalizedDate(isoDate: string, locale: Locale): string {
	if (!isoDate) return "";
	const date = new Date(isoDate);
	if (Number.isNaN(date.getTime())) return "";

	let formatter = DATE_FORMATTERS.get(locale);
	if (!formatter) {
		const option = getLocaleOption(locale);
		formatter = new Intl.DateTimeFormat(option.intlLocale, {
			timeZone: "Asia/Ho_Chi_Minh",
			day: "2-digit",
			month: "2-digit",
			year: "numeric",
		});
		DATE_FORMATTERS.set(locale, formatter);
	}
	return formatter.format(date);
}

const SUBTITLE_TIER_ROMAN: Record<number, string> = {
	1: "I",
	2: "II",
	3: "III",
};

export interface SubtitleEntryInput {
	category: "heroes" | "items" | "arcana" | "enchantment" | "spells";
	sub?: string;
	group?: string;
	tier?: number;
	price?: number | null;
	cooldown?: number | null;
	description?: string | null;
	i18n?: I18nCatalogMap;
}

export interface FormatEntrySubtitleOptions {
	allowVietnameseProseFallback?: boolean;
}

/**
 * Computes a localized catalog subtitle dynamically from structured fields and i18n metadata.
 */
export function formatEntrySubtitle(
	entry: SubtitleEntryInput,
	locale: Locale,
	messages: Messages,
	translatedProse?: string,
	options?: FormatEntrySubtitleOptions
): string {
	const key = (entry.group ?? "").toLowerCase();
	const subtitles = messages.taxonomy.subtitles;
	const cleanTranslated = (translatedProse ?? "").trim();
	const allowViFallback =
		locale === "vi" || options?.allowVietnameseProseFallback === true;
	const resolveProse = (field: "description" | "summary"): string =>
		cleanTranslated ||
		resolveLocalizedProse(
			allowViFallback ? (entry.description ?? "") : "",
			entry.i18n,
			locale,
			field
		);

	switch (entry.category) {
		case "heroes": {
			const roles = messages.taxonomy.roles as Record<string, string>;
			return (key && roles[key]) || subtitles.heroFallback;
		}
		case "items": {
			const itemCats = messages.taxonomy.itemCategories as Record<
				string,
				string
			>;
			const category = (key && itemCats[key]) || "";
			if (typeof entry.price === "number" && entry.price > 0) {
				if (category) {
					return formatMessage(subtitles.itemPriceTemplate, {
						category,
						price: entry.price,
					});
				}
				return `${entry.price} ${messages.common.goldUnit}`;
			}
			if (entry.price === 0) {
				return category
					? formatMessage(subtitles.itemFreeTemplate, { category })
					: messages.common.free;
			}
			return category || (locale === "vi" ? entry.sub ?? "" : "");
		}
		case "arcana": {
			const prose = resolveProse("summary");
			if (prose) return prose;
			const colors = messages.taxonomy.arcanaColors as Record<string, string>;
			const color = (key && colors[key]) || "";
			const roman = entry.tier
				? SUBTITLE_TIER_ROMAN[entry.tier] ?? String(entry.tier)
				: "";
			if (color && roman) {
				return formatMessage(subtitles.arcanaTierTemplate, { color, roman });
			}
			if (color) return color;
			if (roman) return `${messages.taxonomy.arcanaTiers.tierPrefix} ${roman}`;
			return locale === "vi" ? entry.sub ?? "" : "";
		}
		case "enchantment": {
			const factions = messages.taxonomy.factions as Record<string, string>;
			const factionLabel = (key && factions[key]) || "";
			const prose = resolveProse("description");
			const combined = [factionLabel, prose].filter(Boolean).join(" · ");
			return combined || subtitles.enchantmentFallback;
		}
		case "spells": {
			const prose = resolveProse("description");
			const hasCooldown =
				typeof entry.cooldown === "number" && entry.cooldown > 0;
			if (hasCooldown && prose) {
				return `${formatMessage(subtitles.spellCooldownPrefixTemplate, {
					seconds: entry.cooldown!,
				})}${prose}`;
			}
			if (prose) return prose;
			if (hasCooldown) {
				return formatMessage(subtitles.spellCooldownTemplate, {
					seconds: entry.cooldown!,
				});
			}
			return locale === "vi" ? entry.sub ?? "" : subtitles.spellFallback;
		}
	}
}

export interface Messages {
	common: {
		all: string;
		close: string;
		back: string;
		home: string;
		copy: string;
		copied: string;
		loading: string;
		noResults: string;
		autoTranslatedBadge: string;
		autoTranslating: string;
		viewMore: string;
		collapse: string;
		goldUnit: string;
		free: string;
		secondsShort: string;
		slotPrefix: string;
		resetFilter: string;
		clearSearchAria: string;
		logoAlt: string;
		newBadge: string;
	};
	header: {
		navWiki: string;
		navCounter: string;
		navMusic: string;
		updatesAria: string;
		updatesUnreadAria: string;
		updatesButton: string;
		themeDark: string;
		themeLight: string;
		themeToDarkAria: string;
		themeToLightAria: string;
		langButtonAria: string;
		langMenuLabel: string;
		primaryNavAria: string;
	};
	sectionNav: {
		navAria: string;
		all: string;
		counter: string;
		builds: string;
		heroes: string;
		items: string;
		arcana: string;
		enchantment: string;
		spells: string;
	};
	footer: {
		madeWith: string;
		copyright: string;
		linksAria: string;
	};
	updates: {
		title: string;
		subtitle: string;
		empty: string;
		loading: string;
		closeAria: string;
		newBadge: string;
		unreadAria: string;
		defaultLinkLabel: string;
		categories: {
			build: string;
			item: string;
			counter: string;
			feature: string;
			fix: string;
			other: string;
		};
	};
	hero: {
		gameTitle: string;
		subtitle: string;
		sectionAria: string;
		searchFormAria: string;
		searchScopeAria: string;
		searchInputAria: string;
		searchPlaceholder: string;
		searchClearAria: string;
		searchSubmit: string;
		suggestionsAria: string;
		suggestionsEmptyTemplate: string;
		shortcutsAria: string;
		quickCounter: string;
		quickBuilds: string;
		statsTemplate: string;
		pickHeroHint: string;
		openBuildLabel: string;
		openCounterLabel: string;
	};
	catalog: {
		sectionTitle: string;
		sectionSubtitle: string;
		tablistAria: string;
		searchLabel: string;
		searchPlaceholder: string;
		searchClearAria: string;
		scopeAll: string;
		showAllTemplate: string;
		collapseLabel: string;
		emptyState: string;
		emptyStateHint: string;
		countTemplate: string;
		detailCategory: string;
		detailGroup: string;
		detailTier: string;
		detailCooldown: string;
		detailDescription: string;
		detailNoDescription: string;
		detailDefaultFallback: string;
		detailCloseAria: string;
		detailBuildsTitle: string;
		detailBuildsEmpty: string;
		detailViewFullBuilds: string;
		detailViewCounter: string;
	};
	taxonomy: {
		categories: {
			heroes: string;
			items: string;
			arcana: string;
			enchantment: string;
			spells: string;
		};
		roles: {
			warrior: string;
			tanker: string;
			mage: string;
			assassin: string;
			support: string;
			adc: string;
		};
		itemCategories: {
			ad: string;
			ap: string;
			defense: string;
			speed: string;
			jungle: string;
			support: string;
		};
		arcanaColors: {
			red: string;
			purple: string;
			green: string;
			extra: string;
		};
		arcanaTiers: {
			all: string;
			"1": string;
			"2": string;
			"3": string;
			tierPrefix: string;
		};
		factions: {
			"rung-nguyen-sinh": string;
			"thanh-khoi-nguyen": string;
			"thap-quang-minh": string;
			"vuc-hon-mang": string;
		};
		lanes: {
			top: { label: string; shortLabel: string; subtitle: string };
			jungle: { label: string; shortLabel: string; subtitle: string };
			mid: { label: string; shortLabel: string; subtitle: string };
			adc: { label: string; shortLabel: string; subtitle: string };
			support: { label: string; shortLabel: string; subtitle: string };
		};
		subtitles: {
			heroFallback: string;
			spellCooldownTemplate: string;
			spellCooldownPrefixTemplate: string;
			arcanaTierTemplate: string;
			itemFreeTemplate: string;
			itemPriceTemplate: string;
			enchantmentFallback: string;
			spellFallback: string;
		};
	};
	sidebar: {
		music: {
			title: string;
			subtitle: string;
			openChannel: string;
			nowPlaying: string;
		};
		donate: {
			subtitle: string;
			qrAlt: string;
			bankLabel: string;
			accountLabel: string;
			copyAccount: string;
			copiedAccount: string;
			thankYou: string;
		};
		contact: {
			title: string;
			subtitle: string;
			nameLabel: string;
			namePlaceholder: string;
			emailLabel: string;
			emailPlaceholder: string;
			messageLabel: string;
			messagePlaceholder: string;
			submitIdle: string;
			submitSending: string;
			successFallback: string;
			errorInvalidName: string;
			errorInvalidEmail: string;
			errorTooLong: string;
			errorNetwork: string;
			errorGeneric: string;
			errorRateLimit: string;
			honeypotLabel: string;
		};
	};
	builds: {
		directoryTitle: string;
		directorySubtitle: string;
		searchPlaceholder: string;
		searchAria: string;
		allRoles: string;
		heroCountTemplate: string;
		buildCountTemplate: string;
		hasBuildBadge: string;
		noBuildsBadge: string;
		emptySearch: string;
		heroPageTitleTemplate: string;
		heroPageSubtitle: string;
		heroPageSubtitleTemplate: string;
		quickSwitchPlaceholder: string;
		quickSwitchAria: string;
		quickSwitchEmptyTemplate: string;
		viewBuildLabel: string;
		breadcrumbAria: string;
		breadcrumbHome: string;
		breadcrumbBuilds: string;
		cardInlineTitleTemplate: string;
		cardPageTitleTemplate: string;
		optionPrefix: string;
		openBuildPage: string;
		closeBuildAria: string;
		shareBuild: string;
		copiedBuildLink: string;
		noHeroBuilds: string;
		noHeroBuildsTitleTemplate: string;
		noHeroBuildsDesc: string;
		backToDirectory: string;
		viewCounterLink: string;
		counterSectionTitleTemplate: string;
		counterSectionSubtitleTemplate: string;
		defaultBuildTitleTemplate: string;
		itemsTitle: string;
		itemsOrderTemplate: string;
		enchantmentsTitle: string;
		mainPathLabel: string;
		subPathLabel: string;
		arcanaTitle: string;
		arcanaLevelTemplate: string;
		arcanaCountTemplate: string;
		arcanaRed: string;
		arcanaPurple: string;
		arcanaGreen: string;
		arcanaExtra: string;
		spellTitle: string;
		noSpell: string;
		noteTitle: string;
		allHeroesHeading: string;
		tierSummary: string;
		tabsAria: string;
	};
	counter: {
		heroTitle: string;
		heroSubtitle: string;
		laneTabsAria: string;
		allLanesSubtitle: string;
		modeTabsAria: string;
		modeVs: string;
		modeMy: string;
		modeSheet: string;
		laneAll: string;
		laneFilterLabel: string;
		heroSearchPlaceholder: string;
		heroSearchMyPlaceholder: string;
		heroSearchAria: string;
		selectEnemyPrompt: string;
		selectEnemyTitleTemplate: string;
		selectMyPrompt: string;
		selectMyTitleTemplate: string;
		selectMySubtitle: string;
		emptySearchTemplate: string;
		emptyDataTitle: string;
		emptyDataDesc: string;
		counterHeadingTemplate: string;
		roleAndPicksTemplate: string;
		lanePrefixLabel: string;
		picksCountTemplate: string;
		counterPicksTitle: string;
		enemyTargetsTitle: string;
		myHeroBeatsTitleTemplate: string;
		beatsCountTemplate: string;
		allLanesLabel: string;
		myHeroRoleHintTemplate: string;
		weaknessHeadingTemplate: string;
		openMatchupDetail: string;
		noCounters: string;
		priorityLabels: {
			"1": string;
			"2": string;
			"3": string;
		};
		priorityDescriptions: {
			"1": string;
			"2": string;
			"3": string;
		};
		priorityStarsAriaTemplate: string;
		priorityLegendTitle: string;
		priorityLegend1: string;
		noteLabel: string;
		viewBuildLink: string;
		viewHeroMatchupTemplate: string;
		sheetAriaTemplate: string;
		sheetEmptyTemplate: string;
		sheetEnemyFallback: string;
		sheetSearchPlaceholder: string;
		sheetTargetCol: string;
		sheetCountersCol: string;
		sheetLaneCol: string;
		copyShareLink: string;
		copiedShareLink: string;
		footerStatsTemplate: string;
		heroCountBadgeTemplate: string;
		resetSearchLabel: string;
	};
}
