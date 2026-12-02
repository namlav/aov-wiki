"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CloseIcon, SearchIcon } from "@/components/Icons";
import { AovSectionNav } from "@/components/layout/AovSectionNav";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LiquidEmeraldStage } from "@/components/layout/LiquidEmeraldStage";
import { normalizeVietnamese, ROLE_LABELS } from "@/lib/aov-taxonomy";
import type { HeroBuildSummary } from "@/lib/build-data";

interface BuildDirectoryViewProps {
	allHeroes: HeroBuildSummary[];
	heroSlugsWithBuilds: string[];
	siteLogoUrl: string;
}

const ROLE_FILTERS: { id: string; label: string }[] = [
	{ id: "all", label: "Tất cả" },
	...Object.entries(ROLE_LABELS).map(([id, label]) => ({ id, label })),
];

export function BuildDirectoryView({
	allHeroes,
	heroSlugsWithBuilds,
	siteLogoUrl,
}: BuildDirectoryViewProps) {
	const [query, setQuery] = useState("");
	const [roleFilter, setRoleFilter] = useState("all");

	const builtSet = useMemo(
		() => new Set(heroSlugsWithBuilds),
		[heroSlugsWithBuilds]
	);

	const normalized = normalizeVietnamese(query);

	const visibleHeroes = useMemo(() => {
		const filtered = allHeroes.filter((hero) => {
			if (roleFilter !== "all" && hero.role !== roleFilter) return false;
			if (!normalized) return true;
			return (
				normalizeVietnamese(hero.name).includes(normalized) ||
				hero.slug.includes(normalized) ||
				normalizeVietnamese(hero.roleLabel).includes(normalized)
			);
		});
		return [...filtered].sort((a, b) => {
			const aHas = builtSet.has(a.slug) ? 0 : 1;
			const bHas = builtSet.has(b.slug) ? 0 : 1;
			if (aHas !== bHas) return aHas - bHas;
			return a.name.localeCompare(b.name, "vi");
		});
	}, [allHeroes, builtSet, normalized, roleFilter]);

	return (
		<>
			<LiquidEmeraldStage
				as="section"
				className="text-[var(--ink-on-brand)] pt-3 pb-7 md:pb-8"
			>
				<AovSectionNav activeItem="builds" />

				<div className="relative z-10 max-w-[1140px] mx-auto px-4 flex flex-col items-center text-center">
					<div className="flex items-center justify-center gap-3.5 sm:gap-4 mb-3">
						<BrandLogo src={siteLogoUrl} alt="Logo AOV WIKI" />
						<div className="text-left">
							<h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(6,36,18,0.28)]">
								Build khuyên dùng theo tướng
							</h1>
							<p className="text-xs sm:text-sm text-[var(--ink-on-brand-muted)] mt-0.5">
								Trang bị · Phù hiệu · Bảng ngọc · Phụ trợ khuyên dùng theo từng tướng
							</p>
						</div>
					</div>

					<div className="relative w-full max-w-[540px] mt-2">
						<div className="liquid-glass-search flex items-center text-[#13241a] rounded-full h-11 pl-3.5 pr-2">
							<SearchIcon className="w-4 h-4 text-[#2c4a38] shrink-0 mr-2" />
							<input
								type="text"
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								placeholder="Tìm tên tướng cần xem Build (vd: hayate, florentino)..."
								aria-label="Tìm tướng xem Build"
								className="w-full bg-transparent text-sm text-[#13241a] placeholder:text-[#4d6056] focus:outline-none"
							/>
							{query && (
								<button
									type="button"
									onClick={() => setQuery("")}
									aria-label="Xóa từ khóa"
									className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[#2c4a38] hover:bg-black/8 cursor-pointer shrink-0"
								>
									<CloseIcon className="w-3.5 h-3.5" />
								</button>
							)}
						</div>
					</div>
				</div>
			</LiquidEmeraldStage>

			<main className="flex-1 w-full max-w-[1140px] mx-auto px-4 py-6">
				<section className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] p-4 sm:p-5">
					<div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-default)]">
						<h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--ink-primary)]">
							Danh sách tướng ({visibleHeroes.length})
						</h2>
						<span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--brand-100)] text-[var(--brand-ink)] tabular-nums">
							Đã có Build: {heroSlugsWithBuilds.length}
						</span>
					</div>

					<div className="flex flex-wrap items-center gap-1.5 py-3">
						{ROLE_FILTERS.map((role) => {
							const active = roleFilter === role.id;
							return (
								<button
									key={role.id}
									type="button"
									onClick={() => setRoleFilter(role.id)}
									className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
										active
											? "bg-[var(--brand-600)] text-white"
											: "bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
									}`}
								>
									{role.label}
								</button>
							);
						})}
					</div>

					{visibleHeroes.length === 0 ? (
						<p className="py-10 text-center text-sm text-[var(--ink-secondary)]">
							Không tìm thấy tướng phù hợp với từ khóa hiện tại.
						</p>
					) : (
						<div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 pt-1">
							{visibleHeroes.map((hero) => {
								const hasBuild = builtSet.has(hero.slug);
								return (
									<Link
										key={hero.slug}
										href={`/build/${hero.slug}`}
										className="group p-2 rounded-lg bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] transition-colors flex flex-col items-center text-center"
									>
										<div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[var(--surface-card)]">
											<img
												src={hero.iconUrl}
												alt={hero.name}
												width={120}
												height={120}
												loading="lazy"
												className="w-full h-full object-cover"
											/>
											{hasBuild && (
												<span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[var(--brand-600)] text-white text-xs font-bold leading-none">
													Build
												</span>
											)}
										</div>
										<span className="mt-1.5 text-xs sm:text-sm font-bold text-[var(--ink-primary)] group-hover:text-[var(--brand-ink)] truncate max-w-full">
											{hero.name}
										</span>
										<span className="text-xs text-[var(--ink-muted)] truncate max-w-full">
											{hero.roleLabel}
										</span>
									</Link>
								);
							})}
						</div>
					)}
				</section>
			</main>
		</>
	);
}
