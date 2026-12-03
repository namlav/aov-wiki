"use client";

import Link from "next/link";
import { type RefObject, useEffect, useMemo } from "react";
import { CloseIcon, ExternalLinkIcon } from "@/components/Icons";
import {
	useDynamicTranslations,
	useLocale,
} from "@/components/i18n/LocaleProvider";
import { formatLocalizedDate } from "@/lib/i18n";
import type { SiteUpdateCategory, SiteUpdateItem } from "@/lib/site-updates-format";
import type { TranslateRef } from "@/lib/translate-utils";

interface UpdatesDialogProps {
	dialogRef: RefObject<HTMLDialogElement | null>;
	updates: SiteUpdateItem[];
	loading: boolean;
	lastSeenBeforeOpen: number;
	hasOpenedUpdates: boolean;
	onClose: () => void;
}

function categoryBadgeClass(category: SiteUpdateCategory): string {
	if (category === "build" || category === "feature" || category === "counter") {
		return "bg-[var(--brand-100)] text-[var(--brand-ink)]";
	}
	return "bg-[var(--surface-subtle)] text-[var(--ink-secondary)]";
}

export function UpdatesDialog({
	dialogRef,
	updates,
	loading,
	lastSeenBeforeOpen,
	hasOpenedUpdates,
	onClose,
}: UpdatesDialogProps) {
	const { locale, messages } = useLocale();
	const translateRefs = useMemo<TranslateRef[]>(
		() =>
			hasOpenedUpdates && locale !== "vi" && updates.length > 0
				? updates.map((item) => ({
						table: "site_updates",
						id: String(item.id),
					}))
				: [],
		[hasOpenedUpdates, locale, updates]
	);
	const { getField } = useDynamicTranslations(translateRefs);

	// Progressive enhancement fallback for browsers without <dialog closedby="any"> (e.g., Safari)
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog || typeof HTMLDialogElement === "undefined") return;
		if ("closedBy" in HTMLDialogElement.prototype) return;

		let pressedOutside = false;
		const isOutside = (e: PointerEvent) => {
			const r = dialog.getBoundingClientRect();
			return (
				e.clientX < r.left ||
				e.clientX > r.right ||
				e.clientY < r.top ||
				e.clientY > r.bottom
			);
		};
		const onPointerDown = (e: PointerEvent) => {
			pressedOutside = isOutside(e);
		};
		const onPointerUp = (e: PointerEvent) => {
			if (pressedOutside && isOutside(e)) dialog.close();
			pressedOutside = false;
		};
		dialog.addEventListener("pointerdown", onPointerDown);
		dialog.addEventListener("pointerup", onPointerUp);
		return () => {
			dialog.removeEventListener("pointerdown", onPointerDown);
			dialog.removeEventListener("pointerup", onPointerUp);
		};
	}, [dialogRef]);

	return (
		<dialog
			ref={dialogRef}
			aria-labelledby="updates-dialog-title"
			{...({ closedby: "any" } as Record<string, string>)}
			className="m-auto w-[calc(100%-24px)] max-w-[540px] max-h-[82vh] p-0 rounded-[10px] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[var(--shadow-popover)] open:flex open:flex-col"
		>
			<div className="px-4 py-3.5 border-b border-[var(--border-default)] flex items-center justify-between gap-3 shrink-0">
				<h1
					id="updates-dialog-title"
					className="text-base font-extrabold tracking-tight text-[var(--ink-primary)]"
				>
					{messages.updates.title}
				</h1>
				<button
					type="button"
					autoFocus
					onClick={onClose}
					aria-label={messages.updates.closeAria}
					className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer shrink-0"
				>
					<CloseIcon className="w-4 h-4" />
				</button>
			</div>

			<div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[var(--border-default)]">
				{loading && updates.length === 0 ? (
					<p className="px-4 py-10 text-center text-sm text-[var(--ink-secondary)]">
						{messages.updates.loading}
					</p>
				) : updates.length === 0 ? (
					<p className="px-4 py-10 text-center text-sm text-[var(--ink-secondary)]">
						{messages.updates.empty}
					</p>
				) : (
					updates.map((item) => {
						const isNew = item.id > lastSeenBeforeOpen;
						const itemId = String(item.id);
						const title = getField("site_updates", itemId, "title", item.title);
						const content = getField(
							"site_updates",
							itemId,
							"content",
							item.content
						);
						const translatedLinkLabel = getField(
							"site_updates",
							itemId,
							"link_label",
							""
						);
						const linkLabel =
							translatedLinkLabel ||
							(item.linkLabel && item.linkLabel !== "Xem ngay"
								? item.linkLabel
								: messages.updates.defaultLinkLabel);
						const dateLabel = item.publishedAt
							? formatLocalizedDate(item.publishedAt, locale) || item.dateLabel
							: item.dateLabel;

						return (
							<article key={item.id} className="px-4 py-3.5 space-y-1.5">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<div className="flex flex-wrap items-center gap-2">
										<span
											className={`text-xs font-semibold px-2 py-0.5 rounded-full ${categoryBadgeClass(item.category)}`}
										>
											{messages.updates.categories[item.category]}
										</span>
										{isNew && (
											<span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-500/12 text-[var(--error-ink)]">
												{messages.updates.newBadge}
											</span>
										)}
									</div>
									{dateLabel && (
										<time
											dateTime={item.publishedAt}
											className="text-xs text-[var(--ink-muted)] tabular-nums"
										>
											{dateLabel}
										</time>
									)}
								</div>

								<h2 className="text-sm font-bold text-[var(--ink-primary)] leading-snug">
									{title}
								</h2>

								<p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed whitespace-pre-line">
									{content}
								</p>

								{item.linkUrl && (
									<div className="pt-0.5">
										{item.linkUrl.startsWith("/") ? (
											<Link
												href={item.linkUrl}
												onClick={onClose}
												className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-ink)] hover:underline"
											>
												<span>{linkLabel}</span>
												<ExternalLinkIcon className="w-3 h-3" />
											</Link>
										) : (
											<a
												href={item.linkUrl}
												target="_blank"
												rel="noopener noreferrer"
												onClick={onClose}
												className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-ink)] hover:underline"
											>
												<span>{linkLabel}</span>
												<ExternalLinkIcon className="w-3 h-3" />
											</a>
										)}
									</div>
								)}
							</article>
						);
					})
				)}
			</div>
		</dialog>
	);
}
