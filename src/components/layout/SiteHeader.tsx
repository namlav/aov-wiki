"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandCrestIcon, MoonIcon, SunIcon } from "@/components/Icons";

interface SiteHeaderProps {
	activeSection?: "wiki" | "counter" | "build";
}

export function SiteHeader({ activeSection = "wiki" }: SiteHeaderProps) {
	const [theme, setTheme] = useState<"light" | "dark">("light");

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
				<div className="max-w-[1140px] mx-auto px-4 h-10 flex items-center justify-between gap-4">
					<div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
						<Link
							href={activeSection !== "wiki" ? "/" : "#top"}
							className="inline-flex items-center gap-1.5 sm:gap-2 pr-2 sm:pr-3 font-extrabold tracking-tight text-sm text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
						>
							<BrandCrestIcon className="w-5 h-5 text-[#4ade80] shrink-0" />
							<span>NAMLAV</span>
						</Link>

						<nav
							aria-label="Chuyển khu vực"
							className="flex items-center h-10 text-xs font-medium overflow-x-auto no-scrollbar"
						>
							<Link
								href={activeSection !== "wiki" ? "/" : "#lookup"}
								className={`h-10 px-2 sm:px-3 inline-flex items-center whitespace-nowrap shrink-0 transition-colors ${
									activeSection === "wiki" || activeSection === "build"
										? "bg-[var(--brand-600)] text-white font-semibold"
										: "text-[#d2ebd9] hover:text-white hover:bg-[var(--brand-900)]"
								}`}
							>
								Liên Quân
							</Link>
							<Link
								href="/counter"
								className={`h-10 px-2 sm:px-3 inline-flex items-center whitespace-nowrap shrink-0 transition-colors ${
									activeSection === "counter"
										? "bg-[var(--brand-600)] text-white font-semibold"
										: "text-[#d2ebd9] hover:text-white hover:bg-[var(--brand-900)]"
								}`}
							>
								Khắc chế
							</Link>
							<Link
								href={activeSection !== "wiki" ? "/#nhac" : "#nhac"}
								className="h-10 px-2 sm:px-3 inline-flex items-center text-[#d2ebd9] hover:text-white hover:bg-[var(--brand-900)] transition-colors whitespace-nowrap shrink-0"
							>
								Music
							</Link>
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
	);
}
