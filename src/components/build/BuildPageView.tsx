"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { HeroBuildCard } from "@/components/build/HeroBuildCard";
import { CloseIcon, ExternalLinkIcon, SearchIcon } from "@/components/Icons";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LiquidEmeraldStage } from "@/components/layout/LiquidEmeraldStage";
import {
	CATEGORY_META,
	LANE_LABELS,
	normalizeVietnamese,
} from "@/lib/aov-taxonomy";
import type { HeroBuildPageData } from "@/lib/build-data";

export function BuildPageView({ data }: { data: HeroBuildPageData }) {
	const [heroSearch, setHeroSearch] = useState("");
	const [focused, setFocused] = useState(false);
	const boxRef = useRef<HTMLDivElement>(null);

	const normalized = normalizeVietnamese(heroSearch);

	const matchingHeroes = useMemo(() => {
		if (!normalized) return [];
		return data.allHeroes
			.filter(
				(h) =>
					normalizeVietnamese(h.name).includes(normalized) ||
					h.slug.includes(normalized)
			)
			.slice(0, 8);
	}, [data.allHeroes, normalized]);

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
				<div className="relative z-10 max-w-[1140px] mx-auto px-4 mb-5 flex justify-center">
					<nav
						aria-label="Danh mục AOV Wiki"
						className="liquid-glass-nav inline-flex max-w-full items-center gap-1 p-1 rounded-full overflow-x-auto no-scrollbar"
					>
						<Link
							href="/#lookup"
							className="h-8 px-3.5 rounded-full inline-flex items-center text-sm shrink-0 font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12 transition-all"
						>
							Tất cả
						</Link>
						{CATEGORY_META.map((cat) => (
							<Link
								key={cat.id}
								href={`/?cat=${cat.id}#lookup`}
								className={`h-8 px-3.5 rounded-full inline-flex items-center text-sm shrink-0 transition-all ${
									cat.id === "heroes"
										? "liquid-glass-tab-active font-semibold text-white"
										: "font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12"
								}`}
							>
								{cat.label}
							</Link>
						))}
						<Link
							href="/counter"
							className="h-8 px-3.5 rounded-full inline-flex items-center text-sm shrink-0 font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12 transition-all"
						>
							Khắc chế
						</Link>
					</nav>
				</div>

				<div className="relative z-10 max-w-[1140px] mx-auto px-4 flex flex-col items-center text-center">
					<div className="flex items-center justify-center gap-3.5 sm:gap-4 mb-3">
						<BrandLogo src={data.siteLogoUrl} alt="Logo AOV WIKI" />
						<div className="text-left">
							<h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(6,36,18,0.28)]">
								Build {data.hero.name}
							</h1>
							<p className="text-xs sm:text-sm text-[var(--ink-on-brand-muted)] mt-0.5">
								{data.hero.roleLabel} · Trang bị · Phù hiệu · Bảng ngọc · Phụ trợ khuyên dùng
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
								placeholder="Đổi nhanh sang tướng khác (vd: hayate, florentino)..."
								aria-label="Chuyển nhanh sang Build tướng khác"
								className="w-full bg-transparent text-sm text-[#13241a] placeholder:text-[#4d6056] focus:outline-none"
							/>
							{heroSearch && (
								<button
									type="button"
									onClick={() => setHeroSearch("")}
									aria-label="Xóa từ khóa"
									className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[#2c4a38] hover:bg-black/8 cursor-pointer shrink-0"
								>
									<CloseIcon className="w-3.5 h-3.5" />
								</button>
							)}
						</div>

						{focused && normalized.length > 0 && (
							<div className="absolute left-0 right-0 mt-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-default)] shadow-lg overflow-hidden z-30 text-left">
								{matchingHeroes.length === 0 ? (
									<div className="px-4 py-3 text-xs text-[var(--ink-secondary)]">
										Không tìm thấy tướng khớp &ldquo;{heroSearch}&rdquo;.
									</div>
								) : (
									<div className="divide-y divide-[var(--border-default)] max-h-72 overflow-y-auto">
										{matchingHeroes.map((h) => (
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
														alt={h.name}
														width={36}
														height={36}
														className="w-9 h-9 rounded-lg object-cover bg-[var(--surface-subtle)] shrink-0"
													/>
													<div className="min-w-0">
														<div className="text-sm font-bold text-[var(--ink-primary)] truncate">
															{h.name}
														</div>
														<div className="text-xs text-[var(--ink-secondary)]">
															{h.roleLabel}
														</div>
													</div>
												</div>
												<span className="text-xs font-semibold text-[var(--brand-ink)] shrink-0">
													Xem Build
												</span>
											</Link>
										))}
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
					aria-label="Điều hướng"
					className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-secondary)] mb-4"
				>
					<Link href="/" className="hover:text-[var(--brand-ink)] font-medium">
						Trang chủ
					</Link>
					<span aria-hidden="true">/</span>
					<Link
						href="/?cat=heroes#lookup"
						className="hover:text-[var(--brand-ink)] font-medium"
					>
						Tướng
					</Link>
					<span aria-hidden="true">/</span>
					<span className="font-semibold text-[var(--ink-primary)]">
						Build {data.hero.name}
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
								Kèo khắc chế cho {data.hero.name}
							</h2>
							<p className="text-xs text-[var(--ink-secondary)] mt-0.5">
								Xem các tướng khắc chế tốt nhất khi đối đầu với {data.hero.name} theo từng đường.
							</p>
						</div>
						<div className="flex flex-wrap items-center gap-2">
							{data.countersByLane.map((item) => (
								<Link
									key={item.lane}
									href={`/counter?lane=${item.lane}&enemy=${data.hero.slug}`}
									className="h-8 px-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-default)] hover:border-[var(--brand-600)] hover:bg-[var(--brand-soft)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 transition-colors"
								>
									<span>{LANE_LABELS[item.lane]}</span>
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
