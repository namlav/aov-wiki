"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckIcon, GlobeIcon } from "@/components/Icons";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { LOCALE_OPTIONS, type Locale } from "@/lib/i18n";

const MENU_ID = "lang-menu";

interface MenuPosition {
	top: number;
	right: number;
}

export function LanguageSwitcher() {
	const { locale, setLocale, messages, option } = useLocale();
	const triggerRef = useRef<HTMLButtonElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);
	const [isOpen, setIsOpen] = useState(false);
	const [menuPosition, setMenuPosition] = useState<MenuPosition>({
		top: 44,
		right: 16,
	});

	const updateMenuPosition = useCallback(() => {
		const trigger = triggerRef.current;
		if (!trigger) return;
		const rect = trigger.getBoundingClientRect();
		const nextPos = {
			top: Math.round(rect.bottom + 8),
			right: Math.max(12, Math.round(window.innerWidth - rect.right)),
		};
		setMenuPosition(nextPos);
		const menu = menuRef.current;
		if (menu) {
			menu.style.top = `${nextPos.top}px`;
			menu.style.right = `${nextPos.right}px`;
		}
	}, []);

	useEffect(() => {
		const menu = menuRef.current;
		if (!menu) return;

		const handleBeforeToggle = (event: Event) => {
			const toggleEvent = event as ToggleEvent;
			if (toggleEvent.newState === "open") {
				updateMenuPosition();
			}
		};

		const handleToggle = (event: Event) => {
			const toggleEvent = event as ToggleEvent;
			const open = toggleEvent.newState === "open";
			setIsOpen(open);
			if (open) {
				window.requestAnimationFrame(() => {
					const activeItem =
						menu.querySelector<HTMLButtonElement>('[aria-checked="true"]') ??
						menu.querySelector<HTMLButtonElement>('[role="menuitemradio"]');
					activeItem?.focus();
				});
			}
		};

		menu.addEventListener("beforetoggle", handleBeforeToggle);
		menu.addEventListener("toggle", handleToggle);
		return () => {
			menu.removeEventListener("beforetoggle", handleBeforeToggle);
			menu.removeEventListener("toggle", handleToggle);
		};
	}, [updateMenuPosition]);

	useEffect(() => {
		if (!isOpen) return;
		const handleReposition = () => updateMenuPosition();
		window.addEventListener("resize", handleReposition);
		window.addEventListener("scroll", handleReposition, true);
		return () => {
			window.removeEventListener("resize", handleReposition);
			window.removeEventListener("scroll", handleReposition, true);
		};
	}, [isOpen, updateMenuPosition]);

	function closeMenu(restoreFocus = false) {
		const menu = menuRef.current;
		if (menu && typeof menu.hidePopover === "function") {
			try {
				menu.hidePopover();
			} catch {
				// Ignore if popover is already closed
			}
		}
		if (restoreFocus) {
			triggerRef.current?.focus();
		}
	}

	function handleSelectLocale(nextLocale: Locale) {
		setLocale(nextLocale);
		closeMenu(true);
	}

	function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
		const menu = menuRef.current;
		if (!menu) return;
		const items = Array.from(
			menu.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')
		);
		if (items.length === 0) return;

		const currentIndex = items.findIndex(
			(item) => item === document.activeElement
		);

		if (event.key === "ArrowDown") {
			event.preventDefault();
			const nextIndex =
				currentIndex >= 0 ? (currentIndex + 1) % items.length : 0;
			items[nextIndex]?.focus();
		} else if (event.key === "ArrowUp") {
			event.preventDefault();
			const prevIndex =
				currentIndex >= 0
					? (currentIndex - 1 + items.length) % items.length
					: items.length - 1;
			items[prevIndex]?.focus();
		} else if (event.key === "Home") {
			event.preventDefault();
			items[0]?.focus();
		} else if (event.key === "End") {
			event.preventDefault();
			items[items.length - 1]?.focus();
		} else if (event.key === "Escape") {
			event.preventDefault();
			closeMenu(true);
		}
	}

	return (
		<div className="relative shrink-0">
			<button
				ref={triggerRef}
				type="button"
				popoverTarget={MENU_ID}
				aria-haspopup="menu"
				aria-expanded={isOpen}
				aria-controls={MENU_ID}
				aria-label={messages.header.langButtonAria}
				title={messages.header.langMenuLabel}
				className="h-7 px-2 sm:px-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[#d5f3e0] hover:text-white inline-flex items-center gap-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer"
			>
				<GlobeIcon className="w-3.5 h-3.5 shrink-0" />
				<span>{option.shortBadge}</span>
			</button>

			<div
				ref={menuRef}
				id={MENU_ID}
				popover="auto"
				role="menu"
				aria-label={messages.header.langMenuLabel}
				onKeyDown={handleMenuKeyDown}
				style={{ top: menuPosition.top, right: menuPosition.right }}
				className="lang-popover fixed inset-auto m-0 w-48 p-1.5 rounded-[10px] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[var(--shadow-popover)]"
			>
				{LOCALE_OPTIONS.map((item) => {
					const isActive = item.code === locale;
					return (
						<button
							key={item.code}
							type="button"
							role="menuitemradio"
							aria-checked={isActive}
							onClick={() => handleSelectLocale(item.code)}
							className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2.5 text-left text-xs transition-colors cursor-pointer ${
								isActive
									? "bg-[var(--brand-100)] text-[var(--brand-ink)] font-semibold"
									: "text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] font-medium"
							}`}
						>
							<span className="flex items-center gap-2 min-w-0">
								<span
									className={`inline-flex items-center justify-center w-6 h-5 rounded text-xs font-bold tabular-nums shrink-0 border ${
										isActive
											? "bg-[var(--surface-card)] border-[var(--brand-200)] text-[var(--brand-ink)]"
											: "bg-[var(--surface-subtle)] border-[var(--border-default)] text-[var(--ink-secondary)]"
									}`}
								>
									{item.shortBadge}
								</span>
								<span className="truncate">{item.nativeLabel}</span>
							</span>
							{isActive && (
								<CheckIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-ink)]" />
							)}
						</button>
					);
				})}
			</div>
		</div>
	);
}
