import type { SocialPlatform } from "@/data/namlav-links";

interface IconProps {
	className?: string;
}

export function BrandCrestIcon({ className = "w-5 h-5" }: IconProps) {
	return (
		<svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
			<path
				d="M12 2L4 5.6V11.8C4 16.9 7.4 20.9 12 22C16.6 20.9 20 16.9 20 11.8V5.6L12 2Z"
				stroke="currentColor"
				strokeWidth="1.9"
				strokeLinejoin="round"
			/>
			<path
				d="M8.5 15.5V8.5L15.5 15.5V8.5"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

export function SearchIcon({ className = "w-4 h-4" }: IconProps) {
	return (
		<svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
			<circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.9" />
			<path d="M13.8 13.8L17.5 17.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
		</svg>
	);
}

export function ChevronDownIcon({ className = "w-4 h-4" }: IconProps) {
	return (
		<svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
			<path
				d="M5.5 7.5L10 12L14.5 7.5"
				stroke="currentColor"
				strokeWidth="1.8"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

export function SunIcon({ className = "w-4 h-4" }: IconProps) {
	return (
		<svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
			<circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.7" />
			<path
				d="M10 2.5V4.2M10 15.8V17.5M2.5 10H4.2M15.8 10H17.5M4.7 4.7L5.9 5.9M14.1 14.1L15.3 15.3M15.3 4.7L14.1 5.9M5.9 14.1L4.7 15.3"
				stroke="currentColor"
				strokeWidth="1.7"
				strokeLinecap="round"
			/>
		</svg>
	);
}

export function MoonIcon({ className = "w-4 h-4" }: IconProps) {
	return (
		<svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
			<path
				d="M16.2 12.6A6.5 6.5 0 0 1 7.4 3.8A6.5 6.5 0 1 0 16.2 12.6Z"
				stroke="currentColor"
				strokeWidth="1.7"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

export function CopyIcon({ className = "w-3.5 h-3.5" }: IconProps) {
	return (
		<svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
			<rect x="7" y="7" width="9.5" height="9.5" rx="2" stroke="currentColor" strokeWidth="1.7" />
			<path
				d="M13 7V5.2A1.7 1.7 0 0 0 11.3 3.5H5.2A1.7 1.7 0 0 0 3.5 5.2V11.3A1.7 1.7 0 0 0 5.2 13H7"
				stroke="currentColor"
				strokeWidth="1.7"
				strokeLinecap="round"
			/>
		</svg>
	);
}

export function CheckIcon({ className = "w-3.5 h-3.5" }: IconProps) {
	return (
		<svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
			<path
				d="M4.5 10.5L8.2 14.2L15.8 6.2"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

export function CloseIcon({ className = "w-4 h-4" }: IconProps) {
	return (
		<svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
			<path
				d="M5.5 5.5L14.5 14.5M14.5 5.5L5.5 14.5"
				stroke="currentColor"
				strokeWidth="1.8"
				strokeLinecap="round"
			/>
		</svg>
	);
}

export function ExternalLinkIcon({ className = "w-3.5 h-3.5" }: IconProps) {
	return (
		<svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
			<path
				d="M11.5 3.5H16.5V8.5M16.2 3.8L9.5 10.5M14.5 11.5V15A1.5 1.5 0 0 1 13 16.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5H8.5"
				stroke="currentColor"
				strokeWidth="1.7"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

export function PlatformIcon({
	platform,
	className = "w-4 h-4",
}: {
	platform: SocialPlatform;
	className?: string;
}) {
	switch (platform) {
		case "youtube":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#E52D27]`} aria-hidden="true">
					<path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.9.5-5.8 0-1.9-.1-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
				</svg>
			);
		case "spotify":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#1DB954]`} aria-hidden="true">
					<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.6 14.4a.75.75 0 0 1-1 .25c-2.8-1.7-6.3-2.1-10.4-1.15a.75.75 0 1 1-.33-1.46c4.5-1.03 8.4-.58 11.5 1.32a.75.75 0 0 1 .23 1.04Zm1.2-2.7a.94.94 0 0 1-1.3.31c-3.2-1.96-8.1-2.53-11.9-1.38a.94.94 0 1 1-.55-1.8c4.34-1.32 9.72-.68 13.43 1.6.44.27.58.84.32 1.27Zm.1-2.8C14.1 8.6 7.8 8.4 4.1 9.5a1.12 1.12 0 1 1-.65-2.15c4.2-1.28 11.2-1.03 15.6 1.59a1.12 1.12 0 0 1-1.15 1.96Z" />
				</svg>
			);
		case "applemusic":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#FA233B]`} aria-hidden="true">
					<path d="M19.2 3.2L9.4 5.3a1 1 0 0 0-.8 1v9.5a3.2 3.2 0 1 0 1.8 2.9V9.6l7.8-1.7v5.9a3.2 3.2 0 1 0 1.8 2.9V4.2a1 1 0 0 0-.8-1Z" />
				</svg>
			);
		case "tidal":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
					<path d="M5 7l3.5 3.5L5 14 1.5 10.5 5 7Zm7 0l3.5 3.5L12 14l-3.5-3.5L12 7Zm7 0l3.5 3.5L19 14l-3.5-3.5L19 7Zm-7 7l3.5 3.5L12 21l-3.5-3.5L12 14Z" />
				</svg>
			);
		case "github":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
					<path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03a9.5 9.5 0 0 1 5 0c1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
				</svg>
			);
		case "zypage":
			return (
				<svg viewBox="0 0 24 24" fill="none" className={`${className} text-[#148040]`} aria-hidden="true">
					<rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" />
					<path d="M8 8.5H16L8 15.5H16" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
				</svg>
			);
		case "fanpage":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#1877F2]`} aria-hidden="true">
					<path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46H15.2c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z" />
				</svg>
			);
		case "tiktok":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
					<path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-2-2.75V9.4a6.33 6.33 0 1 0 5.45 6.27V8.7a8.16 8.16 0 0 0 4.77 1.52V6.78c-.34 0-.67-.03-1-.09Z" />
				</svg>
			);
		case "x":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
					<path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
				</svg>
			);
		case "paypal":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#0070BA]`} aria-hidden="true">
					<path d="M7.08 21.5H4.4a.6.6 0 0 1-.59-.7L6.5 3.6a.9.9 0 0 1 .89-.76h6.47c2.92 0 4.83 1.46 4.44 4.17-.42 2.94-2.5 4.49-5.6 4.49h-2.1l-1.14 7.18a.75.75 0 0 1-.74.63H7.08v2.19Z" />
				</svg>
			);
		case "patreon":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#FF424D]`} aria-hidden="true">
					<circle cx="15" cy="9.5" r="5.5" />
					<rect x="3.5" y="4" width="3.5" height="16" rx="1" />
				</svg>
			);
		case "soundcloud":
			return (
				<svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#FF5500]`} aria-hidden="true">
					<path d="M1.1 14.3a1 1 0 0 0-1.1 1v1.4a1 1 0 0 0 2 0v-1.4a1 1 0 0 0-.9-1Zm3-2.2a1 1 0 0 0-1 1v3.6a1 1 0 0 0 2 0v-3.6a1 1 0 0 0-1-1Zm3-1.4a1 1 0 0 0-1 1v5a1 1 0 0 0 2 0v-5a1 1 0 0 0-1-1Zm3-.7a1 1 0 0 0-1 1v5.7a1 1 0 0 0 2 0V11a1 1 0 0 0-1-1Zm8.4 1.6a4.5 4.5 0 0 0-.7.05A5.5 5.5 0 0 0 12 7.5a5.3 5.3 0 0 0-1 .1v9.1a1 1 0 0 0 1 1h7.5a3.5 3.5 0 0 0 0-7.1Z" />
				</svg>
			);
	}
}

export function StarIcon({
	className = "w-4 h-4",
	filled = true,
}: IconProps & { filled?: boolean }) {
	return (
		<svg
			viewBox="0 0 20 20"
			fill={filled ? "currentColor" : "none"}
			stroke="currentColor"
			strokeWidth="1.5"
			className={className}
			aria-hidden="true"
		>
			<path
				strokeLinejoin="round"
				d="M10 2.5l2.31 4.68 5.17.75-3.74 3.64.88 5.15L10 14.29l-4.62 2.43.88-5.15L2.52 7.93l5.17-.75L10 2.5z"
			/>
		</svg>
	);
}

export function SwapIcon({ className = "w-4 h-4" }: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className={className}
			aria-hidden="true"
		>
			<path d="M16 3l4 4-4 4" />
			<path d="M20 7H4" />
			<path d="M8 21l-4-4 4-4" />
			<path d="M4 17h16" />
		</svg>
	);
}

export function GridIcon({ className = "w-4 h-4" }: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className={className}
			aria-hidden="true"
		>
			<rect x="3" y="3" width="7" height="7" rx="1.5" />
			<rect x="14" y="3" width="7" height="7" rx="1.5" />
			<rect x="3" y="14" width="7" height="7" rx="1.5" />
			<rect x="14" y="14" width="7" height="7" rx="1.5" />
		</svg>
	);
}

export function ShareIcon({ className = "w-4 h-4" }: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className={className}
			aria-hidden="true"
		>
			<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
			<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
		</svg>
	);
}

export function BellIcon({ className = "w-4 h-4" }: IconProps) {
	return (
		<svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
			<path
				d="M15 7.5A5 5 0 0 0 5 7.5C5 11.4 3.4 13 2.5 14H17.5C16.6 13 15 11.4 15 7.5Z"
				stroke="currentColor"
				strokeWidth="1.7"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M8.5 16.5C8.9 17.1 9.4 17.5 10 17.5C10.6 17.5 11.1 17.1 11.5 16.5"
				stroke="currentColor"
				strokeWidth="1.7"
				strokeLinecap="round"
			/>
		</svg>
	);
}

export function GlobeIcon({ className = "w-4 h-4" }: IconProps) {
	return (
		<svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
			<circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.7" />
			<ellipse
				cx="10"
				cy="10"
				rx="3.4"
				ry="7.5"
				stroke="currentColor"
				strokeWidth="1.7"
			/>
			<path
				d="M2.8 10H17.2M3.9 6.5H16.1M3.9 13.5H16.1"
				stroke="currentColor"
				strokeWidth="1.5"
				strokeLinecap="round"
			/>
		</svg>
	);
}

