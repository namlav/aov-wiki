"use client";

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import {
	getLocaleOption,
	getMessages,
	isLocale,
	type Locale,
	type LocaleOption,
	type Messages,
	normalizeLocale,
	type TargetLocale,
} from "@/lib/i18n";
import {
	MAX_TRANSLATE_REFS,
	type TranslatableTable,
	type TranslateRef,
} from "@/lib/translate-utils";

const LOCALE_STORAGE_KEY = "namlav-locale";

interface TranslationSessionStore {
	cache: Map<string, Record<string, string>>;
	attempted: Set<string>;
	inFlight: Set<string>;
}

function createTranslationSessionStore(): TranslationSessionStore {
	return {
		cache: new Map(),
		attempted: new Set(),
		inFlight: new Set(),
	};
}

function makeCacheKey(
	locale: TargetLocale,
	table: TranslatableTable,
	id: string
): string {
	return `${locale}:${table}:${id}`;
}

function chunkRefs(refs: TranslateRef[], size: number): TranslateRef[][] {
	const chunks: TranslateRef[][] = [];
	for (let i = 0; i < refs.length; i += size) {
		chunks.push(refs.slice(i, i + size));
	}
	return chunks;
}

interface TranslateApiResponse {
	ok?: boolean;
	translations?: Record<string, Record<string, string>>;
	fallback?: boolean;
}

async function fetchTranslationChunk(
	store: TranslationSessionStore,
	targetLang: TargetLocale,
	chunk: TranslateRef[]
): Promise<void> {
	const clearAttempted = () => {
		for (const ref of chunk) {
			store.attempted.delete(makeCacheKey(targetLang, ref.table, ref.id));
		}
	};

	let res: Response;
	try {
		res = await fetch("/api/translate", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ targetLang, refs: chunk }),
		});
	} catch {
		// Allow retry on transient network failure while keeping non-5xx responses marked attempted
		clearAttempted();
		return;
	}

	if (res.status >= 500) {
		clearAttempted();
		return;
	}
	if (!res.ok) return;

	try {
		const data = (await res.json()) as TranslateApiResponse;
		if (!data?.ok || !data.translations) return;

		for (const [refKey, fields] of Object.entries(data.translations)) {
			if (!fields || typeof fields !== "object") continue;
			const cleanFields: Record<string, string> = {};
			for (const [fieldName, value] of Object.entries(fields)) {
				if (typeof value === "string" && value.trim()) {
					cleanFields[fieldName] = value.trim();
				}
			}
			if (Object.keys(cleanFields).length > 0) {
				store.cache.set(`${targetLang}:${refKey}`, cleanFields);
			}
		}
	} catch {
		// Gracefully fall back to Vietnamese text on malformed JSON response
	}
}

export interface LocaleContextValue {
	locale: Locale;
	setLocale: (next: Locale) => void;
	messages: Messages;
	option: LocaleOption;
}

interface InternalLocaleContextValue extends LocaleContextValue {
	store: TranslationSessionStore;
	translationVersion: number;
	bumpTranslationVersion: () => void;
}

const DEFAULT_STORE = createTranslationSessionStore();

const LocaleContext = createContext<InternalLocaleContextValue>({
	locale: "vi",
	setLocale: () => {},
	messages: getMessages("vi"),
	option: getLocaleOption("vi"),
	store: DEFAULT_STORE,
	translationVersion: 0,
	bumpTranslationVersion: () => {},
});

export function LocaleProvider({ children }: { children: React.ReactNode }) {
	const [locale, setLocaleState] = useState<Locale>("vi");
	const [store] = useState<TranslationSessionStore>(createTranslationSessionStore);
	const [translationVersion, setTranslationVersion] = useState(0);

	const bumpTranslationVersion = useCallback(() => {
		setTranslationVersion((v) => v + 1);
	}, []);

	useEffect(() => {
		const rafId = window.requestAnimationFrame(() => {
			let next: Locale = "vi";
			try {
				next = normalizeLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
			} catch {
				next = "vi";
			}

			document.documentElement.lang = getLocaleOption(next).htmlLang;
			if (next !== "vi") {
				setLocaleState(next);
			}
		});

		return () => {
			window.cancelAnimationFrame(rafId);
		};
	}, []);

	const setLocale = useCallback((next: Locale) => {
		const resolved = isLocale(next) ? next : normalizeLocale(next);
		setLocaleState(resolved);
		if (typeof document !== "undefined") {
			document.documentElement.lang = getLocaleOption(resolved).htmlLang;
		}
		try {
			window.localStorage.setItem(LOCALE_STORAGE_KEY, resolved);
		} catch {
			// Ignore storage failures in restricted browsing modes
		}
	}, []);

	const value = useMemo<InternalLocaleContextValue>(
		() => ({
			locale,
			setLocale,
			messages: getMessages(locale),
			option: getLocaleOption(locale),
			store,
			translationVersion,
			bumpTranslationVersion,
		}),
		[locale, setLocale, store, translationVersion, bumpTranslationVersion]
	);

	return (
		<LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
	);
}

export function useLocale(): LocaleContextValue {
	const { locale, setLocale, messages, option } = useContext(LocaleContext);
	return { locale, setLocale, messages, option };
}

export function useDynamicTranslations(refs: TranslateRef[]): {
	getField: (
		table: TranslatableTable,
		id: string,
		field: string,
		fallbackVi: string
	) => string;
	isTranslating: boolean;
} {
	const { locale, store, translationVersion, bumpTranslationVersion } =
		useContext(LocaleContext);

	const uniqueRefs = useMemo(() => {
		if (locale === "vi" || refs.length === 0) return [];
		const seen = new Set<string>();
		const list: TranslateRef[] = [];
		for (const ref of refs) {
			const id = ref.id?.trim();
			if (!id) continue;
			const key = `${ref.table}:${id}`;
			if (!seen.has(key)) {
				seen.add(key);
				list.push({ table: ref.table, id });
			}
		}
		return list;
	}, [locale, refs]);

	const refsSignature = useMemo(
		() =>
			uniqueRefs
				.map((r) => `${r.table}:${r.id}`)
				.sort()
				.join("|"),
		[uniqueRefs]
	);

	useEffect(() => {
		if (locale === "vi" || !refsSignature) return;

		const targetLang: TargetLocale = locale;
		const parsedRefs: TranslateRef[] = refsSignature
			.split("|")
			.map((entry) => {
				const sepIdx = entry.indexOf(":");
				return {
					table: entry.slice(0, sepIdx) as TranslatableTable,
					id: entry.slice(sepIdx + 1),
				};
			});

		const uncached = parsedRefs.filter((ref) => {
			const cacheKey = makeCacheKey(targetLang, ref.table, ref.id);
			return !store.cache.has(cacheKey) && !store.attempted.has(cacheKey);
		});

		if (uncached.length === 0) return;

		for (const ref of uncached) {
			const cacheKey = makeCacheKey(targetLang, ref.table, ref.id);
			store.attempted.add(cacheKey);
			store.inFlight.add(cacheKey);
		}

		let cancelled = false;
		const chunks = chunkRefs(uncached, MAX_TRANSLATE_REFS);

		void Promise.resolve().then(async () => {
			if (!cancelled) {
				bumpTranslationVersion();
			}
			try {
				await Promise.all(
					chunks.map((chunk) =>
						fetchTranslationChunk(store, targetLang, chunk)
					)
				);
			} finally {
				for (const ref of uncached) {
					store.inFlight.delete(
						makeCacheKey(targetLang, ref.table, ref.id)
					);
				}
				bumpTranslationVersion();
			}
		});

		return () => {
			cancelled = true;
		};
	}, [locale, refsSignature, store, bumpTranslationVersion]);

	const isTranslating = useMemo(() => {
		if (locale === "vi" || uniqueRefs.length === 0) return false;
		void translationVersion;
		return uniqueRefs.some((ref) =>
			store.inFlight.has(makeCacheKey(locale, ref.table, ref.id))
		);
	}, [locale, uniqueRefs, store, translationVersion]);

	const getField = useCallback(
		(
			table: TranslatableTable,
			id: string,
			field: string,
			fallbackVi: string
		): string => {
			if (locale === "vi" || !id) return fallbackVi;
			void translationVersion;
			const translated = store.cache.get(
				makeCacheKey(locale, table, id)
			)?.[field];
			return translated || fallbackVi;
		},
		[locale, store, translationVersion]
	);

	return { getField, isTranslating };
}
