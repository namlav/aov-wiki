"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BellIcon, BrandCrestIcon, MoonIcon, SunIcon } from "@/components/Icons";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { UpdatesDialog } from "@/components/layout/UpdatesDialog";
import { getMaxUpdateId, type SiteUpdateItem } from "@/lib/site-updates-format";

interface SiteHeaderProps {
	activeSection?: "wiki" | "counter" | "build";
}

const LAST_SEEN_KEY = "namlav-last-seen-update";

function readLastSeenId(): number {
	try {
		const raw = window.localStorage.getItem(LAST_SEEN_KEY);
		const parsed = raw ? Number.parseInt(raw, 10) : 0;
		return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
	} catch {
		return 0;
	}
}

async function loadUpdatesFromApi(
	signal?: AbortSignal
): Promise<SiteUpdateItem[] | null> {
	try {
		const res = await fetch("/api/updates", { signal });
		if (!res.ok) return null;
		const data = (await res.json()) as { updates?: SiteUpdateItem[] };
		if (signal?.aborted || !Array.isArray(data.updates)) return null;
		return data.updates;
	} catch {
		return null;
	}
}

export function SiteHeader({ activeSection = "wiki" }: SiteHeaderProps) {
	const { messages } = useLocale();
	const [theme, setTheme] = useState<"light" | "dark">("light");
	const [updates, setUpdates] = useState<SiteUpdateItem[]>([]);
	const [loadingUpdates, setLoadingUpdates] = useState(true);
	const [lastSeenId, setLastSeenId] = useState(0);
	const [lastSeenBeforeOpen, setLastSeenBeforeOpen] = useState(0);
	const [hasOpenedUpdates, setHasOpenedUpdates] = useState(false);
	const dialogRef = useRef<HTMLDialogElement>(null);
	const inFlightRef = useRef(false);
	const activeControllerRef = useRef<AbortController | null>(null);

	const persistLastSeen = useCallback((candidateId: number) => {
		const nextId = Math.max(readLastSeenId(), candidateId);
		if (nextId <= 0) return;
		setLastSeenId((prev) => Math.max(prev, nextId));
		try {
			window.localStorage.setItem(LAST_SEEN_KEY, String(nextId));
		} catch {
			// Ignore storage failures
		}
	}, []);

	const applyUpdatesResult = useCallback(
		(items: SiteUpdateItem[] | null) => {
			setLoadingUpdates(false);
			if (!items) return;
			setUpdates(items);
			const maxId = getMaxUpdateId(items);
			if (dialogRef.current?.open && maxId > 0) {
				persistLastSeen(maxId);
			} else {
				const stored = readLastSeenId();
				if (stored > 0) {
					setLastSeenId((prev) => Math.max(prev, stored));
				}
			}
		},
		[persistLastSeen]
	);

	const triggerUpdatesFetch = useCallback(() => {
		if (inFlightRef.current) return;
		inFlightRef.current = true;
		const controller = new AbortController();
		activeControllerRef.current = controller;
		void loadUpdatesFromApi(controller.signal).then((items) => {
			if (activeControllerRef.current === controller) {
				inFlightRef.current = false;
				activeControllerRef.current = null;
			}
			if (!controller.signal.aborted) {
				applyUpdatesResult(items);
			}
		});
	}, [applyUpdatesResult]);

	useEffect(() => {
		const rafId = window.requestAnimationFrame(() => {
			const current = document.documentElement.dataset.theme;
			if (current === "dark" || current === "light") {
				setTheme(current);
			}
			const stored = readLastSeenId();
			if (stored > 0) {
				setLastSeenId((prev) => Math.max(prev, stored));
			}
		});
		triggerUpdatesFetch();
		return () => {
			window.cancelAnimationFrame(rafId);
			activeControllerRef.current?.abort();
			activeControllerRef.current = null;
			inFlightRef.current = false;
		};
	}, [triggerUpdatesFetch]);

	function handleOpenUpdates() {
		setHasOpenedUpdates(true);
		const currentSeen = Math.max(lastSeenId, readLastSeenId());
		setLastSeenBeforeOpen(currentSeen);
		const dialog = dialogRef.current;
		if (dialog && !dialog.open) {
			dialog.showModal();
		}
		const maxId = getMaxUpdateId(updates);
		if (maxId > 0) {
			persistLastSeen(Math.max(currentSeen, maxId));
		} else if (!inFlightRef.current) {
			setLoadingUpdates(true);
			triggerUpdatesFetch();
		}
	}

	function handleCloseUpdates() {
		dialogRef.current?.close();
	}

	const hasUnread = getMaxUpdateId(updates) > lastSeenId;

	function toggleTheme() {
		const next = theme === "light" ? "dark" : "light";
		setTheme(next);
		document.documentElement.dataset.theme = next;
		try {
			localStorage.setItem("namlav-theme", next);
		} catch {
			// Ignore storage failures
		}
	}

	return (
		<header>
			<div className="bg-[var(--brand-950)] text-white">
				<div className="max-w-[1140px] mx-auto px-4 h-10 flex items-center justify-between gap-2 sm:gap-4">
					<div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
						<Link
							href={activeSection !== "wiki" ? "/" : "#top"}
							className="inline-flex items-center gap-1.5 sm:gap-2 pr-2 sm:pr-3 font-extrabold tracking-tight text-sm text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
						>
							<BrandCrestIcon className="w-5 h-5 text-[#4ade80] shrink-0" />
							<span>NAMLAV</span>
						</Link>

						<nav
							aria-label={messages.header.primaryNavAria}
							className="flex items-center h-10 text-xs font-medium overflow-x-auto no-scrollbar"
						>
							<Link
								href={activeSection !== "wiki" ? "/" : "#lookup"}
								className={`h-10 px-1.5 sm:px-3 inline-flex items-center whitespace-nowrap shrink-0 transition-colors ${
									activeSection === "wiki" || activeSection === "build"
										? "bg-[var(--brand-600)] text-white font-semibold"
										: "text-[#d2ebd9] hover:text-white hover:bg-[var(--brand-900)]"
								}`}
							>
								{messages.header.navWiki}
							</Link>
							<Link
								href="/counter"
								className={`h-10 px-1.5 sm:px-3 inline-flex items-center whitespace-nowrap shrink-0 transition-colors ${
									activeSection === "counter"
										? "bg-[var(--brand-600)] text-white font-semibold"
										: "text-[#d2ebd9] hover:text-white hover:bg-[var(--brand-900)]"
								}`}
							>
								{messages.header.navCounter}
							</Link>
							<Link
								href={activeSection !== "wiki" ? "/#nhac" : "#nhac"}
								className="h-10 px-1.5 sm:px-3 inline-flex items-center text-[#d2ebd9] hover:text-white hover:bg-[var(--brand-900)] transition-colors whitespace-nowrap shrink-0"
							>
								{messages.header.navMusic}
							</Link>
						</nav>
					</div>

					<div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
						<button
							type="button"
							onClick={handleOpenUpdates}
							aria-label={
								hasUnread
									? messages.header.updatesUnreadAria
									: messages.header.updatesAria
							}
							title={messages.header.updatesButton}
							className="relative h-7 w-7 rounded-full bg-white/10 hover:bg-white/20 text-[#d5f3e0] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
						>
							<BellIcon className="w-3.5 h-3.5" />
							{hasUnread && (
								<span
									aria-hidden="true"
									className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[var(--brand-950)]"
								/>
							)}
						</button>

						<button
							type="button"
							onClick={toggleTheme}
							aria-label={
								theme === "light"
									? messages.header.themeToDarkAria
									: messages.header.themeToLightAria
							}
							className="h-7 w-7 sm:w-auto sm:px-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[#d5f3e0] hover:text-white inline-flex items-center justify-center sm:gap-1.5 text-xs font-medium transition-colors cursor-pointer"
						>
							{theme === "light" ? (
								<>
									<MoonIcon className="w-3.5 h-3.5" />
									<span className="hidden sm:inline">
										{messages.header.themeDark}
									</span>
								</>
							) : (
								<>
									<SunIcon className="w-3.5 h-3.5" />
									<span className="hidden sm:inline">
										{messages.header.themeLight}
									</span>
								</>
							)}
						</button>

						<LanguageSwitcher />
					</div>
				</div>
			</div>

			<UpdatesDialog
				dialogRef={dialogRef}
				updates={updates}
				loading={loadingUpdates}
				lastSeenBeforeOpen={lastSeenBeforeOpen}
				hasOpenedUpdates={hasOpenedUpdates}
				onClose={handleCloseUpdates}
			/>
		</header>
	);
}
