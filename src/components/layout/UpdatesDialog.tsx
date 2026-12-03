"use client";

import Link from "next/link";
import { type RefObject, useEffect } from "react";
import { CloseIcon, ExternalLinkIcon } from "@/components/Icons";
import type { SiteUpdateCategory, SiteUpdateItem } from "@/lib/site-updates-format";

interface UpdatesDialogProps {
	dialogRef: RefObject<HTMLDialogElement | null>;
	updates: SiteUpdateItem[];
	loading: boolean;
	lastSeenBeforeOpen: number;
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
	onClose,
}: UpdatesDialogProps) {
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
					Cập nhật mới nhất
				</h1>
				<button
					type="button"
					autoFocus
					onClick={onClose}
					aria-label="Đóng thông báo cập nhật"
					className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer shrink-0"
				>
					<CloseIcon className="w-4 h-4" />
				</button>
			</div>

			<div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[var(--border-default)]">
				{loading && updates.length === 0 ? (
					<p className="px-4 py-10 text-center text-sm text-[var(--ink-secondary)]">
						Đang tải thông báo...
					</p>
				) : updates.length === 0 ? (
					<p className="px-4 py-10 text-center text-sm text-[var(--ink-secondary)]">
						Chưa có thông báo cập nhật nào.
					</p>
				) : (
					updates.map((item) => {
						const isNew = item.id > lastSeenBeforeOpen;
						return (
							<article key={item.id} className="px-4 py-3.5 space-y-1.5">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<div className="flex flex-wrap items-center gap-2">
										<span
											className={`text-xs font-semibold px-2 py-0.5 rounded-full ${categoryBadgeClass(item.category)}`}
										>
											{item.categoryLabel}
										</span>
										{isNew && (
											<span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-300">
												Mới
											</span>
										)}
									</div>
									{item.dateLabel && (
										<time
											dateTime={item.publishedAt}
											className="text-xs text-[var(--ink-muted)] tabular-nums"
										>
											{item.dateLabel}
										</time>
									)}
								</div>

								<h2 className="text-sm font-bold text-[var(--ink-primary)] leading-snug">
									{item.title}
								</h2>

								<p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed whitespace-pre-line">
									{item.content}
								</p>

								{item.linkUrl && (
									<div className="pt-0.5">
										{item.linkUrl.startsWith("/") ? (
											<Link
												href={item.linkUrl}
												onClick={onClose}
												className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-ink)] hover:underline"
											>
												<span>{item.linkLabel}</span>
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
												<span>{item.linkLabel}</span>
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
