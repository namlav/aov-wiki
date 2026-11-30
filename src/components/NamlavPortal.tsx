"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
	BrandCrestIcon,
	CheckIcon,
	ChevronDownIcon,
	CloseIcon,
	CopyIcon,
	ExternalLinkIcon,
	MoonIcon,
	PlatformIcon,
	SearchIcon,
	SunIcon,
} from "@/components/Icons";
import {
	HERO_SHORTCUT_LINKS,
	MUSIC_LINKS,
	NAMLAV_PROFILE,
} from "@/data/namlav-links";

export type AovCategory =
	| "heroes"
	| "items"
	| "arcana"
	| "enchantment"
	| "spells";

export interface AovEntry {
	id: string;
	name: string;
	category: AovCategory;
	sub: string;
	image: string;
	/** Canonical R2/Supabase group key (hero role, item category, arcana color, enchantment faction) */
	group?: string;
	/** Arcana tier (1 | 2 | 3) */
	tier?: number;
}

export type AovCatalog = Record<AovCategory, AovEntry[]>;

const CATEGORY_META: { id: AovCategory; label: string; shortLabel: string }[] = [
	{ id: "heroes", label: "Tướng", shortLabel: "Tướng" },
	{ id: "items", label: "Trang bị", shortLabel: "Trang bị" },
	{ id: "arcana", label: "Bảng ngọc", shortLabel: "Bảng ngọc" },
	{ id: "enchantment", label: "Phù hiệu", shortLabel: "Phù hiệu" },
	{ id: "spells", label: "Phép bổ trợ", shortLabel: "Phép bổ trợ" },
];

interface FilterOption {
	value: string;
	label: string;
}

const CATEGORY_FILTERS: Partial<Record<AovCategory, FilterOption[]>> = {
	heroes: [
		{ value: "all", label: "Tất cả" },
		{ value: "warrior", label: "Đấu sĩ" },
		{ value: "tanker", label: "Đỡ đòn" },
		{ value: "mage", label: "Pháp sư" },
		{ value: "assassin", label: "Sát thủ" },
		{ value: "support", label: "Trợ thủ" },
		{ value: "adc", label: "Xạ thủ" },
	],
	items: [
		{ value: "all", label: "Tất cả" },
		{ value: "ad", label: "Công vật lý" },
		{ value: "ap", label: "Công phép" },
		{ value: "defense", label: "Phòng thủ" },
		{ value: "speed", label: "Tốc chạy" },
		{ value: "jungle", label: "Đi rừng" },
		{ value: "support", label: "Trợ thủ" },
	],
	arcana: [
		{ value: "all", label: "Tất cả" },
		{ value: "red", label: "Ngọc Đỏ" },
		{ value: "purple", label: "Ngọc Tím" },
		{ value: "green", label: "Ngọc Xanh" },
	],
	enchantment: [
		{ value: "all", label: "Tất cả" },
		{ value: "rung-nguyen-sinh", label: "Rừng nguyên sinh" },
		{ value: "thanh-khoi-nguyen", label: "Thành khởi nguyên" },
		{ value: "thap-quang-minh", label: "Tháp quang minh" },
		{ value: "vuc-hon-mang", label: "Vực hỗn mang" },
	],
};

const ARCANA_TIERS: { value: number | "all"; label: string }[] = [
	{ value: "all", label: "Mọi cấp" },
	{ value: 1, label: "Cấp I" },
	{ value: 2, label: "Cấp II" },
	{ value: 3, label: "Cấp III" },
];

function normalizeVietnamese(str: string): string {
	return str
		.replace(/đ/g, "d")
		.replace(/Đ/g, "d")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.trim();
}

export interface BrandMedia {
	logoUrl: string;
	donateQrUrl: string;
}

export function NamlavPortal({
	catalog,
	brandMedia,
}: {
	catalog: AovCatalog;
	brandMedia?: BrandMedia;
}) {
	const logoUrl = brandMedia?.logoUrl || NAMLAV_PROFILE.avatar;
	const donateQrUrl = brandMedia?.donateQrUrl || NAMLAV_PROFILE.donateQr;
	const [activeNav, setActiveNav] = useState<"home" | AovCategory>("home");
	const [activeTab, setActiveTab] = useState<AovCategory>("heroes");
	const [searchScope, setSearchScope] = useState<"all" | AovCategory>("all");
	const [query, setQuery] = useState("");
	const [searchOpen, setSearchOpen] = useState(false);
	const [subFilter, setSubFilter] = useState<string>("all");
	const [arcanaTier, setArcanaTier] = useState<number | "all">("all");
	const [expanded, setExpanded] = useState(false);
	const [selectedEntry, setSelectedEntry] = useState<AovEntry | null>(null);
	const [theme, setTheme] = useState<"light" | "dark">("light");
	const [copiedAccount, setCopiedAccount] = useState(false);

	// Contact form state
	const [contactName, setContactName] = useState("");
	const [contactEmail, setContactEmail] = useState("");
	const [contactStatus, setContactStatus] = useState<
		"idle" | "submitting" | "success" | "error"
	>("idle");
	const [contactFeedback, setContactFeedback] = useState("");

	const lookupRef = useRef<HTMLElement>(null);
	const searchBoxRef = useRef<HTMLDivElement>(null);
	const liquidStageRef = useRef<HTMLDivElement>(null);

	function handleLiquidPointerMove(e: React.PointerEvent<HTMLDivElement>) {
		const el = liquidStageRef.current;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const x = ((e.clientX - rect.left) / rect.width) * 100;
		const y = ((e.clientY - rect.top) / rect.height) * 100;
		el.style.setProperty("--mx", `${x.toFixed(1)}%`);
		el.style.setProperty("--my", `${y.toFixed(1)}%`);
	}

	useEffect(() => {
		const syncTheme = () => {
			const current = document.documentElement.dataset.theme;
			if (current === "dark" || current === "light") {
				setTheme(current);
			}
		};
		syncTheme();
		const observer = new MutationObserver(syncTheme);
		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ["data-theme"],
		});
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		function handleClickOutside(e: MouseEvent) {
			if (
				searchBoxRef.current &&
				!searchBoxRef.current.contains(e.target as Node)
			) {
				setSearchOpen(false);
			}
		}
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, []);

	const allEntries = useMemo(
		() => [
			...catalog.heroes,
			...catalog.items,
			...catalog.arcana,
			...catalog.enchantment,
			...catalog.spells,
		],
		[catalog]
	);

	const totalAssets = allEntries.length;
	const normalizedQuery = useMemo(() => normalizeVietnamese(query), [query]);

	const instantSuggestions = useMemo(() => {
		if (!normalizedQuery) return [];
		const pool = searchScope === "all" ? allEntries : catalog[searchScope];
		return pool
			.filter(
				(item) =>
					normalizeVietnamese(item.name).includes(normalizedQuery) ||
					normalizeVietnamese(item.sub).includes(normalizedQuery)
			)
			.slice(0, 6);
	}, [allEntries, catalog, normalizedQuery, searchScope]);

	const filteredEntries = useMemo(() => {
		const isSearching = normalizedQuery.length > 0;
		const pool =
			isSearching && searchScope === "all"
				? allEntries
				: catalog[activeTab];

		return pool.filter((item) => {
			if (!isSearching) {
				if (subFilter !== "all") {
					const itemGroup = (item.group ?? "").toLowerCase();
					if (itemGroup) {
						if (itemGroup !== subFilter) return false;
					} else {
						const filterLabel =
							CATEGORY_FILTERS[activeTab]?.find((f) => f.value === subFilter)
								?.label ?? "";
						if (
							filterLabel &&
							!normalizeVietnamese(item.sub).includes(
								normalizeVietnamese(filterLabel)
							)
						) {
							return false;
						}
					}
				}
				if (
					activeTab === "arcana" &&
					arcanaTier !== "all" &&
					item.tier !== arcanaTier
				) {
					return false;
				}
				return true;
			}
			return (
				normalizeVietnamese(item.name).includes(normalizedQuery) ||
				normalizeVietnamese(item.sub).includes(normalizedQuery)
			);
		});
	}, [
		activeTab,
		allEntries,
		arcanaTier,
		catalog,
		normalizedQuery,
		searchScope,
		subFilter,
	]);

	const visibleEntries = useMemo(() => {
		if (normalizedQuery || expanded) return filteredEntries;
		return filteredEntries.slice(0, 24);
	}, [expanded, filteredEntries, normalizedQuery]);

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

	function selectCategory(cat: AovCategory, scrollToLookup = false) {
		setActiveNav(cat);
		setActiveTab(cat);
		setSubFilter("all");
		setArcanaTier("all");
		setExpanded(false);
		setSelectedEntry(null);
		if (scrollToLookup && lookupRef.current) {
			lookupRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
		}
	}

	function handleSearchSubmit(e: React.FormEvent) {
		e.preventDefault();
		setSearchOpen(false);
		if (searchScope !== "all") {
			setActiveTab(searchScope);
		} else if (instantSuggestions.length > 0) {
			setActiveTab(instantSuggestions[0].category);
			setSelectedEntry(instantSuggestions[0]);
		}
		if (lookupRef.current) {
			lookupRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
		}
	}

	function handlePickSuggestion(entry: AovEntry) {
		setActiveTab(entry.category);
		setQuery(entry.name);
		setSelectedEntry(entry);
		setSearchOpen(false);
		if (lookupRef.current) {
			lookupRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
		}
	}

	async function handleCopyAccount() {
		try {
			await navigator.clipboard.writeText(NAMLAV_PROFILE.donateAccountNumber);
			setCopiedAccount(true);
			setTimeout(() => setCopiedAccount(false), 2000);
		} catch {
			// Clipboard API may be unavailable
		}
	}

	async function handleContactSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (contactStatus === "submitting") return;

		setContactStatus("submitting");
		setContactFeedback("");

		try {
			const res = await fetch("/api/contact", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name: contactName,
					email: contactEmail,
				}),
			});
			const data = (await res.json()) as {
				ok?: boolean;
				message?: string;
				error?: string;
			};

			if (!res.ok || !data.ok) {
				setContactStatus("error");
				setContactFeedback(
					data.error ?? "Không thể gửi thông tin. Vui lòng kiểm tra lại."
				);
				return;
			}

			setContactStatus("success");
			setContactFeedback(
				data.message ?? "Cảm ơn bạn đã liên hệ với Nam Lav!"
			);
			setContactName("");
			setContactEmail("");
		} catch {
			setContactStatus("error");
			setContactFeedback("Lỗi kết nối mạng. Vui lòng thử lại sau giây lát.");
		}
	}

	const categoryLabelMap: Record<AovCategory, string> = {
		heroes: "Tướng",
		items: "Trang bị",
		arcana: "Bảng ngọc",
		enchantment: "Phù hiệu",
		spells: "Phép bổ trợ",
	};

	return (
		<div className="min-h-screen flex flex-col bg-[var(--surface-ground)] text-[var(--ink-primary)]">
			{/* Top dark emerald-slate utility bar ( signature two-tier header) */}
			<header>
				<div className="bg-[var(--brand-950)] text-white">
					<div className="max-w-[1140px] mx-auto px-4 h-10 flex items-center justify-between gap-4">
						<div className="flex items-center gap-1 min-w-0">
							<a
								href="#top"
								className="inline-flex items-center gap-2 pr-2.5 sm:pr-3 font-extrabold tracking-tight text-sm text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
							>
								<BrandCrestIcon className="w-5 h-5 text-[#4ade80] shrink-0" />
								<span>NAMLAV</span>
							</a>

							<nav
								aria-label="Chuyển khu vực"
								className="flex items-center h-10 text-xs font-medium overflow-x-auto"
							>
								<a
									href="#lookup"
									className="h-10 px-2.5 sm:px-3 inline-flex items-center bg-[var(--brand-600)] text-white font-semibold whitespace-nowrap shrink-0"
								>
									Liên Quân
								</a>
								<a
									href="#nhac"
									className="h-10 px-2.5 sm:px-3 inline-flex items-center text-[#d2ebd9] hover:text-white hover:bg-[var(--brand-900)] transition-colors whitespace-nowrap shrink-0"
								>
									Music
								</a>
							</nav>
						</div>

						<div className="flex items-center gap-2 shrink-0">
							<button
								type="button"
								onClick={toggleTheme}
								aria-label={
									theme === "light"
										? "Chuyển sang chế độ tối"
										: "Chuyển sang chế độ sáng"
								}
								className="h-7 px-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[#d5f3e0] hover:text-white inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
							>
								{theme === "light" ? (
									<>
										<MoonIcon className="w-3.5 h-3.5" />
										<span className="hidden sm:inline">Tối</span>
									</>
								) : (
									<>
										<SunIcon className="w-3.5 h-3.5" />
										<span className="hidden sm:inline">Sáng</span>
									</>
								)}
							</button>
						</div>
					</div>
				</div>

			</header>

			{/* Main Content */}
			<main id="top" className="flex-1">
				{/* Unified Emerald Liquid Glass Navigation & Hero Stage */}
				<div
					ref={liquidStageRef}
					onPointerMove={handleLiquidPointerMove}
					className="liquid-emerald-stage text-white border-b border-white/25"
				>
					<div className="liquid-emerald-orbs" aria-hidden="true">
						<div className="liquid-emerald-orb liquid-emerald-orb-a" />
						<div className="liquid-emerald-orb liquid-emerald-orb-b" />
						<div className="liquid-emerald-caustic" />
					</div>

					{/* Frosted Liquid Glass Category Navigation Bar */}
					<div className="relative z-10 liquid-glass-nav">
						<nav
							aria-label="Danh mục Liên Quân Mobile"
							className="max-w-[1140px] mx-auto px-4 h-12 flex items-center gap-1 sm:gap-1.5 overflow-x-auto"
						>
							<a
								href="#top"
								onClick={() => {
									setActiveNav("home");
									setQuery("");
									setSelectedEntry(null);
								}}
								className={`h-8 px-3.5 rounded-full inline-flex items-center text-sm shrink-0 transition-all ${activeNav === "home"
									? "liquid-glass-tab-active font-semibold text-white"
									: "font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12"
									}`}
							>
								Trang chủ
							</a>
							{CATEGORY_META.map((cat) => {
								const isCurrent = activeNav === cat.id;
								return (
									<button
										key={cat.id}
										type="button"
										onClick={() => selectCategory(cat.id, true)}
										className={`h-8 px-3.5 rounded-full inline-flex items-center text-sm shrink-0 transition-all cursor-pointer ${isCurrent
											? "liquid-glass-tab-active font-semibold text-white"
											: "font-medium text-[var(--ink-on-brand-muted)] border border-transparent hover:text-white hover:bg-white/12"
											}`}
									>
										{cat.label}
									</button>
								);
							})}
						</nav>
					</div>

					{/* Centered Emerald Liquid Glass Hero */}
					<section
						aria-label="Tìm kiếm và liên kết chính thức AOV WIKI"
						className="relative z-10 pt-6 pb-7 sm:pt-7 sm:pb-8"
					>
						<div className="max-w-[1140px] mx-auto px-4 flex flex-col items-center text-center">
							{/* Centered Winged Geometric Esports Crest + Real Logo + Heavy Geometric Wordmark */}
							<div className="flex items-center justify-center gap-3.5 sm:gap-4 mb-5">
								<div className="liquid-glass-crest relative w-[76px] h-[76px] sm:w-[86px] sm:h-[86px] rounded-[22px] shrink-0 flex items-center justify-center">
									<svg
										viewBox="0 0 88 88"
										fill="none"
										className="absolute inset-1 w-[calc(100%-8px)] h-[calc(100%-8px)] drop-shadow-[0_6px_14px_rgba(6,35,18,0.3)]"
										aria-hidden="true"
									>
										<path
											d="M44 4L55 17H77L68 38L74 52L44 82L14 52L20 38L11 17H33L44 4Z"
											fill="#0B2416"
											stroke="#E8F9EE"
											strokeWidth="2.5"
											strokeLinejoin="round"
										/>
										<path
											d="M44 10L53 20H70L63 38L68 50L44 75L20 50L25 38L18 20H35L44 10Z"
											fill="#148040"
											stroke="#86EFAC"
											strokeWidth="1.5"
											strokeLinejoin="round"
										/>
									</svg>
									<img
										src={logoUrl}
										alt="Logo AOV WIKI"
										width={50}
										height={50}
										className="relative z-10 w-11 h-11 sm:w-[50px] sm:h-[50px] rounded-full object-cover ring-2 ring-white/95"
									/>
								</div>
								<h1 className="text-4xl sm:text-[46px] font-extrabold tracking-[-0.02em] leading-none text-white drop-shadow-[0_2px_14px_rgba(6,36,18,0.28)]">
									{NAMLAV_PROFILE.name}
								</h1>
							</div>

							{/* Sculpted Crystal Liquid-Glass Pill Search Bar */}
							<div ref={searchBoxRef} className="relative w-full max-w-[740px] mb-4">
								<form
									onSubmit={handleSearchSubmit}
									role="search"
									aria-label="Tìm kiếm dữ liệu Liên Quân Mobile"
									className="liquid-glass-search flex items-center text-[#13241a] rounded-full h-[56px] pl-2 pr-2"
								>
									{/* Scope dropdown */}
									<div className="relative shrink-0 flex items-center">
										<label htmlFor="search-scope" className="sr-only">
											Phạm vi tìm kiếm
										</label>
										<select
											id="search-scope"
											value={searchScope}
											onChange={(e) => {
												const val = e.target.value as "all" | AovCategory;
												setSearchScope(val);
												if (val !== "all") setActiveTab(val);
											}}
											className="appearance-none bg-transparent text-[#13241a] font-semibold text-xs sm:text-sm pl-3 sm:pl-4 pr-7 sm:pr-8 h-10 rounded-l-full focus:outline-none cursor-pointer max-w-[96px] sm:max-w-none"
										>
											<option value="all">Tất cả</option>
											<option value="heroes">Tướng ({catalog.heroes.length})</option>
											<option value="items">Trang bị ({catalog.items.length})</option>
											<option value="arcana">Bảng ngọc ({catalog.arcana.length})</option>
											<option value="enchantment">
												Phù hiệu ({catalog.enchantment.length})
											</option>
											<option value="spells">Phép bổ trợ ({catalog.spells.length})</option>
										</select>
										<ChevronDownIcon className="w-4 h-4 text-[#2c4a38] pointer-events-none absolute right-1.5 sm:right-2" />
									</div>

									<span
										aria-hidden="true"
										className="w-px h-6 bg-[#148040]/20 mx-1 shrink-0"
									/>

									{/* Search Input */}
									<div className="flex-1 flex items-center min-w-0 px-1.5 sm:px-2">
										<label htmlFor="aov-search-input" className="sr-only">
											Tìm tướng, trang bị, bảng ngọc, phù hiệu, phép bổ trợ
										</label>
										<input
											id="aov-search-input"
											type="search"
											value={query}
											onFocus={() => setSearchOpen(true)}
											onChange={(e) => {
												setQuery(e.target.value);
												setSearchOpen(true);
											}}
											placeholder="Tìm tướng, trang bị, ngọc, phù hiệu..."
											className="w-full min-w-0 bg-transparent text-[13px] sm:text-[15px] text-[#13241a] placeholder:text-[#3b5746] focus:outline-none"
										/>
										{query && (
											<button
												type="button"
												onClick={() => {
													setQuery("");
													setSelectedEntry(null);
												}}
												aria-label="Xóa từ khóa tìm kiếm"
												className="p-1.5 text-[#3b5746] hover:text-[#13241a] cursor-pointer shrink-0"
											>
												<CloseIcon className="w-4 h-4" />
											</button>
										)}
									</div>

									{/* Signature GGWP mark + Liquid Emerald TÌM CTA */}
									<span
										aria-hidden="true"
										className="hidden sm:inline-block font-extrabold text-lg tracking-tight text-[#0f6b35] mr-2.5 select-none"
									>
										GGWP
									</span>
									<button
										type="submit"
										className="liquid-glass-cta h-10 px-3.5 sm:px-5 rounded-full text-white font-bold text-xs sm:text-sm tracking-wide inline-flex items-center gap-1.5 cursor-pointer shrink-0"
									>
										<SearchIcon className="w-4 h-4 sm:hidden" />
										<span className="hidden sm:inline">TÌM</span>
									</button>
								</form>

								{/* Live Instant Search Popover */}
								{searchOpen && normalizedQuery.length > 0 && (
									<div
										role="listbox"
										aria-label="Kết quả gợi ý nhanh"
										className="absolute left-0 right-0 top-[64px] z-30 bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)] rounded-2xl shadow-[var(--shadow-popover)] overflow-hidden text-left animate-panel-reveal"
									>
										{instantSuggestions.length > 0 ? (
											<ul className="divide-y divide-[var(--border-default)]">
												{instantSuggestions.map((item) => (
													<li key={`${item.category}-${item.id}`}>
														<button
															type="button"
															onClick={() => handlePickSuggestion(item)}
															className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[var(--surface-hover)] transition-colors text-left cursor-pointer"
														>
															<img
																src={item.image}
																alt=""
																width={36}
																height={36}
																className="w-9 h-9 rounded-lg object-cover border border-[var(--border-default)] bg-[var(--surface-subtle)] shrink-0"
															/>
															<div className="min-w-0 flex-1">
																<div className="text-sm font-semibold text-[var(--ink-primary)] truncate">
																	{item.name}
																</div>
																{item.sub && (
																	<div className="text-xs text-[var(--ink-secondary)] truncate">
																		{item.sub}
																	</div>
																)}
															</div>
															<span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-[var(--brand-100)] text-[var(--brand-ink)] shrink-0">
																{categoryLabelMap[item.category]}
															</span>
														</button>
													</li>
												))}
											</ul>
										) : (
											<div className="px-4 py-5 text-sm text-[var(--ink-secondary)] text-center">
												Không tìm thấy mục nào khớp với &ldquo;{query}&rdquo;.
											</div>
										)}
									</div>
								)}
							</div>

							{/* Centered Row of 9 Liquid-Glass Creator Shortcut Pills */}
							<div
								id="linkbio"
								aria-label="Liên kết chính thức của Nam Lav"
								className="flex flex-wrap items-center justify-center gap-2 max-w-[940px]"
							>
								{HERO_SHORTCUT_LINKS.map((link) => (
									<a
										key={link.id}
										href={link.href}
										target="_blank"
										rel="noopener noreferrer"
										className="liquid-glass-pill inline-flex items-center gap-2 h-8 pl-1.5 pr-3.5 rounded-full text-xs sm:text-[13px] font-semibold"
									>
										<span className="w-5 h-5 rounded-full bg-white/95 text-[#182620] inline-flex items-center justify-center shadow-[0_1px_2px_rgba(6,38,19,0.18)] shrink-0">
											<PlatformIcon platform={link.platform} className="w-3 h-3 shrink-0" />
										</span>
										<span className="drop-shadow-[0_1px_2px_rgba(6,38,19,0.28)]">
											{link.label}
										</span>
									</a>
								))}
							</div>
						</div>
					</section>
				</div>

				{/* Two-Column Modular Portal Deck ( Classic Option 1) */}
				<div className="max-w-[1140px] mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_328px] gap-4 items-start">
					{/* LEFT COLUMN: Tra Cứu Nhanh AoV (Real Local WebP Assets) */}
					<section
						id="lookup"
						ref={lookupRef}
						aria-labelledby="lookup-heading"
						className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] overflow-hidden"
					>
						{/* Header */}
						<div className="px-5 pt-4 pb-3 border-b border-[var(--border-default)] flex flex-wrap items-center justify-between gap-2">
							<h2
								id="lookup-heading"
								className="text-base sm:text-[17px] font-bold text-[var(--ink-primary)] tracking-[-0.01em]"
							>
								Tra Cứu Nhanh Liên Quân Mobile
							</h2>
						</div>

						{/*  Tab Bar */}
						<div
							role="tablist"
							aria-label="Danh mục tài nguyên Liên Quân"
							className="px-4 border-b border-[var(--border-default)] flex items-center gap-1 overflow-x-auto bg-[var(--surface-subtle)]"
						>
							{CATEGORY_META.map((cat) => {
								const isActive = activeTab === cat.id && !(normalizedQuery && searchScope === "all");
								const count = catalog[cat.id].length;
								return (
									<button
										key={cat.id}
										type="button"
										role="tab"
										aria-selected={isActive}
										onClick={() => {
											setSearchScope(cat.id);
											selectCategory(cat.id, false);
										}}
										className={`px-3 py-3 text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1.5 border-b-2 transition-colors shrink-0 cursor-pointer focus-visible:outline-offset-[-2px] ${isActive
											? "border-[var(--brand-500)] text-[var(--brand-ink)] bg-[var(--surface-card)]"
											: "border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
											}`}
									>
										<span>{cat.label}</span>
										<span
											className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums ${isActive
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

						{/* Dynamic Sub-Category Filter Strip (Heroes role, Items type, Arcana color + tier, Enchantments faction) */}
						{!normalizedQuery && CATEGORY_FILTERS[activeTab] && (
							<div className="px-5 py-2.5 border-b border-[var(--border-default)] flex flex-wrap items-center gap-1.5">
								{CATEGORY_FILTERS[activeTab]!.map((opt) => {
									const selected = subFilter === opt.value;
									return (
										<button
											key={opt.value}
											type="button"
											onClick={() => {
												setSubFilter(opt.value);
												setExpanded(false);
											}}
											className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${selected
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
													onClick={() => {
														setArcanaTier(tierOpt.value);
														setExpanded(false);
													}}
													className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums ${selected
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

						{/* Inline Selected Asset Inspector (no blocking modal) */}
						{selectedEntry && (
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
											{categoryLabelMap[selectedEntry.category]}
										</span>
									</div>
									{selectedEntry.sub ? (
										<p className="mt-1 text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed max-w-[65ch]">
											{selectedEntry.sub}
										</p>
									) : (
										<p className="mt-1 text-xs text-[var(--ink-secondary)]">
											Tài nguyên chính thức từ kho dữ liệu Liên Quân Mobile.
										</p>
									)}
								</div>
								<button
									type="button"
									onClick={() => setSelectedEntry(null)}
									aria-label="Đóng chi tiết"
									className="p-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-card)] transition-colors cursor-pointer"
								>
									<CloseIcon className="w-4 h-4" />
								</button>
							</div>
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
													onClick={() => setSelectedEntry(item)}
													className={`group flex flex-col items-center text-center rounded-xl p-1.5 transition-colors cursor-pointer ${isSelected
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

									{/* Expand / Collapse toggle */}
									{!normalizedQuery && filteredEntries.length > 24 && (
										<div className="mt-5 pt-4 border-t border-[var(--border-default)] flex justify-center">
											<button
												type="button"
												onClick={() => setExpanded((prev) => !prev)}
												className="h-9 px-5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:bg-[var(--brand-100)] hover:border-[var(--brand-500)] text-xs sm:text-sm font-semibold text-[var(--ink-primary)] transition-colors cursor-pointer tabular-nums"
											>
												{expanded
													? "Thu gọn danh sách"
													: `Xem toàn bộ ${filteredEntries.length} ${categoryLabelMap[activeTab].toLowerCase()}`}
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
										onClick={() => {
											setQuery("");
											setSearchScope("all");
											setSubFilter("all");
											setArcanaTier("all");
										}}
										className="mt-4 h-9 px-4 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white text-xs font-semibold transition-colors cursor-pointer"
									>
										Đặt lại bộ lọc
									</button>
								</div>
							)}
						</div>
					</section>

					{/* RIGHT SIDEBAR COLUMN: 3 Flat Sibling Cards (Music/YouTube, Donation QR, Contact Me) */}
					<aside className="space-y-4">
						{/* Card 1: Nghe Nhạc Nam Lav & YouTube */}
						<section
							id="nhac"
							aria-labelledby="music-heading"
							className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] p-4"
						>
							<h2
								id="music-heading"
								className="text-sm font-bold text-[var(--ink-primary)] mb-3"
							>
								Nghe Nhạc Nam Lav
							</h2>

							<div className="flex items-center gap-1.5 mb-3">
								{MUSIC_LINKS.map((item) => {
									const isSpotify = item.platform === "spotify";
									return (
										<a
											key={item.id}
											href={item.href}
											target="_blank"
											rel="noopener noreferrer"
											className={`h-9 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${isSpotify
												? "bg-[var(--brand-600)] hover:bg-[var(--brand-700)] text-white flex-1"
												: item.platform === "applemusic"
													? "border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--ink-primary)] flex-[1.35]"
													: "border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--ink-primary)] flex-[0.85]"
												}`}
										>
											<PlatformIcon
												platform={item.platform}
												className={`w-3.5 h-3.5 shrink-0 ${isSpotify ? "!text-white" : ""}`}
											/>
											<span>{item.label}</span>
										</a>
									);
								})}
							</div>

							<a
								href={NAMLAV_PROFILE.youtubeUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="w-full h-10 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] flex items-center justify-between gap-2 transition-colors"
							>
								<span className="inline-flex items-center gap-2 min-w-0">
									<PlatformIcon platform="youtube" className="w-4 h-4 shrink-0" />
									<span className="text-xs font-semibold text-[var(--ink-primary)] truncate">
										{NAMLAV_PROFILE.youtubeHandle}
									</span>
								</span>
								<ExternalLinkIcon className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
							</a>
						</section>

						{/* Card 2: DONATION HERE ^^ (Real VietQR from Linkbio) */}
						<section
							id="donate"
							aria-labelledby="donate-heading"
							className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] p-3.5 text-center"
						>
							<h2
								id="donate-heading"
								className="text-sm font-bold text-[var(--ink-primary)] tracking-wide mb-2.5"
							>
								{NAMLAV_PROFILE.donateHeading}
							</h2>

							<div className="mx-auto w-36 aspect-square rounded-xl overflow-hidden border border-[var(--border-default)] bg-white">
								<img
									src={donateQrUrl}
									alt="Mã VietQR ủng hộ Nam Lav - LA VAN NAM 999917860000"
									width={144}
									height={144}
									className="w-full h-full object-cover"
								/>
							</div>

							<div className="mt-2.5 pt-2.5 border-t border-[var(--border-default)] flex items-center justify-between gap-2 text-left">
								<div className="min-w-0">
									<div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
										{NAMLAV_PROFILE.donateAccountName}
									</div>
									<div className="text-xs font-bold text-[var(--ink-primary)] tabular-nums">
										{NAMLAV_PROFILE.donateAccountNumber}
									</div>
									<div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
										{NAMLAV_PROFILE.donateBankName}
									</div>
								</div>
								<button
									type="button"
									onClick={handleCopyAccount}
									className="h-8 px-2.5 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--brand-100)] hover:border-[var(--brand-500)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
								>
									{copiedAccount ? (
										<>
											<CheckIcon className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
											<span>Đã chép</span>
										</>
									) : (
										<>
											<CopyIcon className="w-3.5 h-3.5" />
											<span>Sao chép</span>
										</>
									)}
								</button>
							</div>
						</section>

						{/* Card 3: Contact Me (Migrated from Linkbio) */}
						<section
							id="contact"
							aria-labelledby="contact-heading"
							className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] p-4"
						>
							<h2
								id="contact-heading"
								className="text-sm font-bold text-[var(--ink-primary)] mb-3"
							>
								Contact Me
							</h2>

							<form onSubmit={handleContactSubmit} className="space-y-2.5" noValidate>
								<div>
									<label
										htmlFor="contact-name"
										className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
									>
										Name
									</label>
									<input
										id="contact-name"
										name="name"
										type="text"
										required
										autoComplete="name"
										value={contactName}
										onChange={(e) => setContactName(e.target.value)}
										placeholder="Nhập tên của bạn"
										className="w-full h-9 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-500)] focus:bg-[var(--surface-card)] focus:outline-none transition-colors"
									/>
								</div>

								<div>
									<label
										htmlFor="contact-email"
										className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
									>
										Email
									</label>
									<input
										id="contact-email"
										name="email"
										type="email"
										required
										autoComplete="email"
										value={contactEmail}
										onChange={(e) => setContactEmail(e.target.value)}
										placeholder="email@example.com"
										className="w-full h-9 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-500)] focus:bg-[var(--surface-card)] focus:outline-none transition-colors"
									/>
								</div>

								<button
									type="submit"
									disabled={contactStatus === "submitting"}
									className="w-full h-10 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
								>
									{contactStatus === "submitting" ? "Đang gửi..." : "Submit"}
								</button>

								{contactFeedback && (
									<p
										role={contactStatus === "error" ? "alert" : "status"}
										className={`text-xs font-medium pt-0.5 ${contactStatus === "error"
											? "text-[var(--error-ink)]"
											: "text-[var(--brand-ink)]"
											}`}
									>
										{contactFeedback}
									</p>
								)}
							</form>
						</section>
					</aside>
				</div>
			</main>

			{/* Clean style Compact Footer */}
			<footer className="bg-[var(--surface-card)] border-t border-[var(--border-default)] mt-6">
				<div className="max-w-[1140px] mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--ink-secondary)]">
					<div className="flex items-center gap-2">
						<span>AOV WIKI is contributed by {/*{NAMLAV_PROFILE.tagline}*/}</span>
						<BrandCrestIcon className="w-4 h-4 text-[var(--brand-600)]" />
						<span className="font-extrabold text-[var(--ink-primary)] tracking-tight">
							NAMLAV
						</span>
					</div>

					<div className="flex flex-wrap items-center justify-center gap-4">
						{CATEGORY_META.map((cat) => (
							<button
								key={cat.id}
								type="button"
								onClick={() => selectCategory(cat.id, true)}
								className="hover:text-[var(--brand-600)] font-medium transition-colors cursor-pointer"
							>
								{cat.label}
							</button>
						))}
					</div>
				</div>
			</footer>
		</div>
	);
}
