"use client";

import { ExternalLinkIcon, PlatformIcon } from "@/components/Icons";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { MUSIC_LINKS, NAMLAV_PROFILE } from "@/data/namlav-links";

export function MusicCard() {
	const { messages } = useLocale();

	return (
		<section
			id="nhac"
			aria-labelledby="music-heading"
			className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] p-4"
		>
			<h2
				id="music-heading"
				className="text-sm font-bold text-[var(--ink-primary)] mb-3"
			>
				{messages.sidebar.music.title}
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
							className={`h-9 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
								isSpotify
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
	);
}
