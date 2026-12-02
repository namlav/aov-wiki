"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
	CheckIcon,
	CloseIcon,
	ExternalLinkIcon,
	ShareIcon,
} from "@/components/Icons";
import {
	type BuildArcanaSlot,
	type HeroBuild,
	LANE_LABELS,
} from "@/lib/aov-taxonomy";

interface HeroBuildCardProps {
	hero: {
		slug: string;
		name: string;
		roleLabel: string;
		iconUrl: string;
	};
	builds: HeroBuild[];
	variant: "inline" | "page";
	onClose?: () => void;
	fallbackCounterHref?: string;
}

const ARCANA_COLOR_META: Record<
	"red" | "purple" | "green" | "extra",
	{ label: string; dotClass: string }
> = {
	red: { label: "Ngọc Đỏ", dotClass: "bg-rose-500" },
	purple: { label: "Ngọc Tím", dotClass: "bg-purple-500" },
	green: { label: "Ngọc Xanh", dotClass: "bg-emerald-500" },
	extra: { label: "Bổ sung", dotClass: "bg-amber-500" },
};

const ARCANA_BRANCH_ORDER: ("red" | "purple" | "green" | "extra")[] = [
	"red",
	"purple",
	"green",
	"extra",
];

function groupArcanaBranches(slots: BuildArcanaSlot[]) {
	return ARCANA_BRANCH_ORDER.map((color) => {
		const branchSlots = slots.filter((slot) => slot.color === color);
		if (branchSlots.length === 0) return null;
		const totalCount = branchSlots.reduce((sum, s) => sum + s.count, 0);
		return {
			color,
			meta: ARCANA_COLOR_META[color],
			slots: branchSlots,
			totalCount,
		};
	}).filter((branch): branch is NonNullable<typeof branch> => branch !== null);
}

export function HeroBuildCard({
	hero,
	builds,
	variant,
	onClose,
	fallbackCounterHref,
}: HeroBuildCardProps) {
	const [activeIndex, setActiveIndex] = useState(0);
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		setActiveIndex(0);
	}, [hero.slug]);

	const currentBuild = builds[activeIndex] ?? builds[0] ?? null;
	const isInline = variant === "inline";

	async function handleCopyLink() {
		try {
			await navigator.clipboard.writeText(window.location.href);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1800);
		} catch {
			// Clipboard API unavailable
		}
	}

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
						alt={hero.name}
						width={64}
						height={64}
						className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover bg-[var(--surface-card)] shrink-0"
					/>
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2">
							<h3 className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--ink-primary)]">
								{isInline ? `Build ${hero.name}` : `Trang bị & Bảng ngọc ${hero.name}`}
							</h3>
							<span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--brand-600)] text-white">
								{hero.roleLabel || "Tướng"}
							</span>
							{currentBuild?.lane && (
								<span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--brand-100)] text-[var(--brand-ink)]">
									{LANE_LABELS[currentBuild.lane]}
								</span>
							)}
						</div>
						<p className="text-xs text-[var(--ink-secondary)] mt-1">
							{currentBuild
								? `Phương án: ${currentBuild.title}`
								: `Chưa có dữ liệu Build khuyên dùng cho ${hero.name}.`}
						</p>
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-2 max-w-full min-w-0">
					{builds.length > 1 && (
						<div
							role="tablist"
							aria-label="Chọn phương án Build"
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
										onClick={() => setActiveIndex(idx)}
										className={`h-7 px-2.5 rounded-md text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
											selected
												? "bg-[var(--brand-600)] text-white"
												: "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
										}`}
									>
										{idx + 1}. {b.title}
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
								<span>Mở trang Build</span>
								<ExternalLinkIcon className="w-3.5 h-3.5" />
							</Link>
							{onClose && (
								<button
									type="button"
									onClick={onClose}
									aria-label="Đóng bảng Build"
									className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-card)] transition-colors cursor-pointer"
								>
									<CloseIcon className="w-4 h-4" />
								</button>
							)}
						</>
					) : (
						<button
							type="button"
							onClick={handleCopyLink}
							className="h-9 px-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-default)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
						>
							{copied ? (
								<>
									<CheckIcon className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
									<span className="text-[var(--brand-ink)]">Đã chép link</span>
								</>
							) : (
								<>
									<ShareIcon className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
									<span>Chia sẻ Build</span>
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
							Build cho {hero.name} đang được cập nhật
						</p>
						<p className="text-xs text-[var(--ink-secondary)] mt-0.5">
							Dữ liệu trang bị, phù hiệu và bảng ngọc chuẩn meta sẽ sớm hiển thị ngay khi được thêm vào Supabase.
						</p>
					</div>
					{fallbackCounterHref && (
						<Link
							href={fallbackCounterHref}
							className="h-8 px-3 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white text-xs font-semibold inline-flex items-center shrink-0 self-start sm:self-center transition-colors"
						>
							Xem kèo khắc chế
						</Link>
					)}
				</div>
			) : (
				<div className="space-y-3">
					{/* 1. Trang bị (6 slots theo thứ tự) */}
					<div className={blockClass}>
						<div className="flex items-center justify-between gap-2 mb-2.5">
							<span className="text-xs font-bold text-[var(--ink-primary)]">
								Trang bị khuyên dùng
							</span>
							<span className="text-xs text-[var(--ink-muted)] tabular-nums">
								Thứ tự 1 → {currentBuild.items.length}
							</span>
						</div>
						<div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
							{currentBuild.items.map(({ slot, item }) => (
								<div
									key={`${slot}:${item.slug}`}
									className="flex flex-col items-center text-center gap-1.5"
								>
									<div className="relative">
										<img
											src={item.iconUrl}
											alt={item.name}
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
										{item.name}
									</span>
								</div>
							))}
						</div>
					</div>

					{/* 2. Phù hiệu (3 chính + 2 phụ) & Phụ trợ */}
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
									Phù hiệu
								</span>
								{currentBuild.mainEnchantments[0]?.factionLabel && (
									<span className="text-xs text-[var(--ink-muted)]">
										{currentBuild.mainEnchantments[0].factionLabel}
									</span>
								)}
							</div>

							<div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4">
								{/* Nhánh chính 3 bậc */}
								<div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
									{currentBuild.mainEnchantments.map((ench, idx) => (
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
													alt={ench.name}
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
													{ench.name}
												</span>
											</div>
										</div>
									))}
								</div>

								{currentBuild.subEnchantments.length > 0 && (
									<>
										<span
											aria-hidden="true"
											className="hidden sm:block w-px h-12 bg-[var(--border-default)] shrink-0"
										/>
										{/* Nhánh phụ 2 ô */}
										<div className="flex items-center gap-3 shrink-0">
											{currentBuild.subEnchantments.map((ench, idx) => (
												<div
													key={`sub-${idx}-${ench.slug}`}
													className="flex flex-col items-center text-center gap-1 min-w-[56px]"
												>
													<img
														src={ench.iconUrl}
														alt={ench.name}
														width={40}
														height={40}
														loading="lazy"
														className="w-10 h-10 rounded-full object-cover bg-[var(--surface-subtle)]"
													/>
													<span className="text-xs font-medium text-[var(--ink-secondary)] leading-tight line-clamp-2 max-w-[74px]">
														{ench.name}
													</span>
												</div>
											))}
										</div>
									</>
								)}
							</div>
						</div>

						{/* Phụ trợ */}
						<div className={`${blockClass} ${isInline ? "" : "lg:col-span-4"} flex flex-col justify-between`}>
							<span className="text-xs font-bold text-[var(--ink-primary)] mb-2.5">
								Phụ trợ
							</span>
							{currentBuild.spell ? (
								<div className="flex items-center gap-3">
									<img
										src={currentBuild.spell.iconUrl}
										alt={currentBuild.spell.name}
										width={48}
										height={48}
										loading="lazy"
										className="w-12 h-12 rounded-xl object-cover bg-[var(--surface-subtle)] shrink-0"
									/>
									<div className="min-w-0">
										<div className="text-sm font-bold text-[var(--ink-primary)] truncate">
											{currentBuild.spell.name}
										</div>
										{currentBuild.spell.cooldown &&
											currentBuild.spell.cooldown > 0 && (
												<div className="text-xs text-[var(--ink-secondary)] tabular-nums mt-0.5">
													Hồi chiêu: {currentBuild.spell.cooldown}s
												</div>
											)}
									</div>
								</div>
							) : (
								<p className="text-xs text-[var(--ink-muted)]">
									Chưa chọn phép phụ trợ
								</p>
							)}
						</div>
					</div>

					{/* 3. Bảng ngọc */}
					<div className={blockClass}>
						<div className="flex items-center justify-between gap-2 mb-2.5">
							<span className="text-xs font-bold text-[var(--ink-primary)]">
								Bảng ngọc khuyên dùng
							</span>
							<span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--brand-100)] text-[var(--brand-ink)] tabular-nums">
								Cấp ngọc: {currentBuild.arcanaTotalLevel}
							</span>
						</div>
						<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
							{groupArcanaBranches(currentBuild.arcana).map((branch) => (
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
											{branch.totalCount} viên
										</span>
									</div>
									<div className="space-y-2 mt-2">
										{branch.slots.map((slot) => (
											<div
												key={slot.slug}
												className="flex items-center gap-2 min-w-0"
											>
												<img
													src={slot.iconUrl}
													alt={slot.name}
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
														title={slot.name}
														className="text-xs font-medium text-[var(--ink-secondary)] truncate"
													>
														{slot.name}
													</span>
												</div>
											</div>
										))}
									</div>
								</div>
							))}
						</div>
					</div>

					{currentBuild.note && (
						<p className="text-xs text-[var(--ink-secondary)] px-1">
							<span className="font-semibold text-[var(--brand-ink)]">Lưu ý: </span>
							{currentBuild.note}
						</p>
					)}
				</div>
			)}
		</div>
	);
}
