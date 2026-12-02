"use client";

import type { RefObject } from "react";
import { HeroBuildCard } from "@/components/build/HeroBuildCard";
import { CloseIcon } from "@/components/Icons";
import {
	ARCANA_TIERS,
	CATEGORY_FILTERS,
	CATEGORY_LABELS,
	CATEGORY_META,
	type AovCatalog,
	type AovCategory,
	type AovEntry,
	type HeroBuild,
} from "@/lib/aov-taxonomy";

interface CatalogBrowserProps {
	lookupRef: RefObject<HTMLElement | null>;
	catalog: AovCatalog;
	buildsByHero: Record<string, HeroBuild[]>;
	activeTab: AovCategory;
	searchScope: "all" | AovCategory;
	query: string;
	normalizedQuery: string;
	subFilter: string;
	arcanaTier: number | "all";
	expanded: boolean;
	selectedEntry: AovEntry | null;
	filteredEntries: AovEntry[];
	visibleEntries: AovEntry[];
	onSelectTab: (cat: AovCategory) => void;
	onSelectSubFilter: (value: string) => void;
	onSelectArcanaTier: (value: number | "all") => void;
	onSelectEntry: (entry: AovEntry | null) => void;
	onToggleExpand: () => void;
	onResetFilters: () => void;
}

export function CatalogBrowser({
	lookupRef,
	catalog,
	buildsByHero,
	activeTab,
	searchScope,
	query,
	normalizedQuery,
	subFilter,
	arcanaTier,
	expanded,
	selectedEntry,
	filteredEntries,
	visibleEntries,
	onSelectTab,
	onSelectSubFilter,
	onSelectArcanaTier,
	onSelectEntry,
	onToggleExpand,
	onResetFilters,
}: CatalogBrowserProps) {
	return (
		<section
			id="lookup"
			ref={lookupRef}
			aria-labelledby="lookup-heading"
			className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] overflow-hidden"
		>
			<div className="px-5 pt-4 pb-3 border-b border-[var(--border-default)] flex flex-wrap items-center justify-between gap-2">
				<h2
					id="lookup-heading"
					className="text-base sm:text-[17px] font-bold text-[var(--ink-primary)] tracking-[-0.01em]"
				>
					Tra Cứu Nhanh Liên Quân Mobile
				</h2>
			</div>

			{/* Category Tab Bar */}
			<div
				role="tablist"
				aria-label="Danh mục tài nguyên Liên Quân"
				className="px-4 border-b border-[var(--border-default)] flex items-center gap-1 overflow-x-auto bg-[var(--surface-subtle)]"
			>
				{CATEGORY_META.map((cat) => {
					const isActive =
						activeTab === cat.id && !(normalizedQuery && searchScope === "all");
					const count = catalog[cat.id].length;
					return (
						<button
							key={cat.id}
							type="button"
							role="tab"
							aria-selected={isActive}
							onClick={() => onSelectTab(cat.id)}
							className={`px-3 py-3 text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1.5 border-b-2 transition-colors shrink-0 cursor-pointer focus-visible:outline-offset-[-2px] ${
								isActive
									? "border-[var(--brand-500)] text-[var(--brand-ink)] bg-[var(--surface-card)]"
									: "border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
							}`}
						>
							<span>{cat.label}</span>
							<span
								className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums ${
									isActive
										? "bg-[var(--brand-100)] text-[var(--brand-ink)]"
										: "bg-[var(--surface-ground)] text-[var(--ink-secondary)]"
								}`}
							>
								{count}
							</span>
						</button>
					);
				})}
			</div>

			{/* Dynamic Sub-Category Filter Strip */}
			{!normalizedQuery && CATEGORY_FILTERS[activeTab] && (
				<div className="px-5 py-2.5 border-b border-[var(--border-default)] flex flex-wrap items-center gap-1.5">
					{CATEGORY_FILTERS[activeTab]!.map((opt) => {
						const selected = subFilter === opt.value;
						return (
							<button
								key={opt.value}
								type="button"
								onClick={() => onSelectSubFilter(opt.value)}
								className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
									selected
										? "bg-[var(--brand-600)] text-white"
										: "bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
								}`}
							>
								{opt.label}
							</button>
						);
					})}

					{activeTab === "arcana" && (
						<>
							<span
								aria-hidden="true"
								className="w-px h-4 bg-[var(--border-strong)] mx-1"
							/>
							{ARCANA_TIERS.map((tierOpt) => {
								const selected = arcanaTier === tierOpt.value;
								return (
									<button
										key={String(tierOpt.value)}
										type="button"
										onClick={() => onSelectArcanaTier(tierOpt.value)}
										className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
											selected
												? "bg-[var(--brand-600)] text-white"
												: "bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
										}`}
									>
										{tierOpt.label}
									</button>
								);
							})}
						</>
					)}
				</div>
			)}

			{/* Inline Selected Asset Inspector */}
			{selectedEntry && selectedEntry.category === "heroes" ? (
				<HeroBuildCard
					hero={{
						slug: selectedEntry.slug,
						name: selectedEntry.name,
						roleLabel: selectedEntry.sub || "Tướng",
						iconUrl: selectedEntry.image,
					}}
					builds={buildsByHero[selectedEntry.slug] ?? []}
					variant="inline"
					onClose={() => onSelectEntry(null)}
				/>
			) : (
				selectedEntry && (
					<div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--brand-100)]/55 flex items-start gap-4 animate-panel-reveal">
						<img
							src={selectedEntry.image}
							alt={selectedEntry.name}
							width={64}
							height={64}
							className="w-16 h-16 rounded-xl object-cover border border-[var(--brand-200)] bg-[var(--surface-card)] shrink-0"
						/>
						<div className="min-w-0 flex-1">
							<div className="flex flex-wrap items-center gap-2">
								<h3 className="text-base font-bold text-[var(--ink-primary)]">
									{selectedEntry.name}
								</h3>
								<span className="px-2 py-0.5 rounded text-xs font-semibold bg-[var(--brand-600)] text-white">
									{CATEGORY_LABELS[selectedEntry.category]}
								</span>
							</div>
							<p className="mt-1 text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed max-w-[65ch]">
								{selectedEntry.sub ||
									"Tài nguyên chính thức từ kho dữ liệu Liên Quân Mobile."}
							</p>
						</div>
						<button
							type="button"
							onClick={() => onSelectEntry(null)}
							aria-label="Đóng chi tiết"
							className="p-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-card)] transition-colors cursor-pointer"
						>
							<CloseIcon className="w-4 h-4" />
						</button>
					</div>
				)
			)}

			{/* Asset Matrix Grid */}
			<div className="p-5">
				{visibleEntries.length > 0 ? (
					<>
						<div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-x-3 gap-y-4">
							{visibleEntries.map((item) => {
								const isSelected =
									selectedEntry?.id === item.id &&
									selectedEntry?.category === item.category;
								return (
									<button
										key={`${item.category}-${item.id}`}
										type="button"
										onClick={() => onSelectEntry(item)}
										className={`group flex flex-col items-center text-center rounded-xl p-1.5 transition-colors cursor-pointer ${
											isSelected
												? "bg-[var(--brand-100)] ring-1 ring-[var(--brand-600)]"
												: "hover:bg-[var(--surface-hover)]"
										}`}
									>
										<div className="w-full aspect-square rounded-xl overflow-hidden border border-[var(--border-default)] group-hover:border-[var(--brand-500)] bg-[var(--surface-subtle)] transition-colors">
											<img
												src={item.image}
												alt={item.name}
												width={120}
												height={120}
												loading="lazy"
												className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-200"
											/>
										</div>
										<span className="mt-1.5 text-xs font-semibold text-[var(--ink-primary)] leading-snug line-clamp-1 w-full">
											{item.name}
										</span>
										{item.sub && item.category !== "spells" && (
											<span className="text-[11px] text-[var(--ink-muted)] line-clamp-1 w-full tabular-nums">
												{item.sub}
											</span>
										)}
									</button>
								);
							})}
						</div>

						{!normalizedQuery && filteredEntries.length > 24 && (
							<div className="mt-5 pt-4 border-t border-[var(--border-default)] flex justify-center">
								<button
									type="button"
									onClick={onToggleExpand}
									className="h-9 px-5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:bg-[var(--brand-100)] hover:border-[var(--brand-500)] text-xs sm:text-sm font-semibold text-[var(--ink-primary)] transition-colors cursor-pointer tabular-nums"
								>
									{expanded
										? "Thu gọn danh sách"
										: `Xem toàn bộ ${filteredEntries.length} ${CATEGORY_LABELS[activeTab].toLowerCase()}`}
								</button>
							</div>
						)}
					</>
				) : (
					<div className="py-12 text-center">
						<p className="text-sm font-semibold text-[var(--ink-primary)]">
							Không tìm thấy dữ liệu phù hợp với &ldquo;{query}&rdquo;
						</p>
						<p className="mt-1 text-xs text-[var(--ink-secondary)]">
							Thử tìm bằng tên tiếng Việt không dấu hoặc chuyển phạm vi sang Tất cả.
						</p>
						<button
							type="button"
							onClick={onResetFilters}
							className="mt-4 h-9 px-4 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white text-xs font-semibold transition-colors cursor-pointer"
						>
							Đặt lại bộ lọc
						</button>
					</div>
				)}
			</div>
		</section>
	);
}
