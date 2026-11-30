export type SocialPlatform =
	| "youtube"
	| "spotify"
	| "applemusic"
	| "tidal"
	| "github"
	| "zypage"
	| "fanpage"
	| "tiktok"
	| "x"
	| "paypal"
	| "patreon";

export interface CreatorLink {
	id: string;
	label: string;
	handle?: string;
	href: string;
	platform: SocialPlatform;
	group: "primary" | "music" | "support";
}

const CDN_BASE = (
	process.env.NEXT_PUBLIC_CDN_URL || "https://cdn.namlav.me"
).replace(/\/+$/, "");

export const NAMLAV_PROFILE = {
	name: "AOV WIKI",
	displayName: "Nam Lav",
	//tagline: "Enjoy your life•",
	//subtitle: "Contributed by Nam Lav",
	avatar: `${CDN_BASE}/logo/aovwiki-logo.gif`,
	youtubeHandle: "@namlavofficial",
	youtubeUrl: "https://www.youtube.com/@namlavofficial",
	donateQr:
		"https://bio.linkcdn.cc/upload/7091919ptng3m/2026111306/179455006703094332.jpg",
	donateHeading: "DONATION HERE ^^",
	donateAccountName: "LA VAN NAM",
	donateAccountNumber: "999917860000",
	donateBankName: "MBBANK",
} as const;

export const HERO_SHORTCUT_LINKS: CreatorLink[] = [
	{
		id: "youtube",
		label: "YouTube",
		handle: "@namlavofficial",
		href: "https://www.youtube.com/@namlavofficial",
		platform: "youtube",
		group: "primary",
	},
	{
		id: "spotify",
		label: "Spotify",
		href: "https://open.spotify.com/artist/2xrnGJoN7xNSJE29UJLEGp",
		platform: "spotify",
		group: "music",
	},
	{
		id: "github",
		label: "GitHub",
		handle: "namlav",
		href: "https://github.com/namlav",
		platform: "github",
		group: "primary",
	},
	{
		id: "zypage",
		label: "ZYPAGE",
		href: "https://zypage.com/namlav",
		platform: "zypage",
		group: "primary",
	},
	{
		id: "fanpage",
		label: "Fanpage",
		href: "https://www.facebook.com/share/1JuzM275wp/",
		platform: "fanpage",
		group: "primary",
	},
	{
		id: "tiktok",
		label: "TikTok",
		href: "https://www.tiktok.com/@namlavofficial",
		platform: "tiktok",
		group: "primary",
	},
	{
		id: "x",
		label: "X",
		handle: "@namlavofficial",
		href: "https://www.twitter.com/namlavofficial",
		platform: "x",
		group: "primary",
	},
	{
		id: "paypal",
		label: "PayPal",
		href: "https://www.paypal.me/namlav",
		platform: "paypal",
		group: "support",
	},
	{
		id: "patreon",
		label: "Patreon",
		href: "https://patreon.com/namlavofficial",
		platform: "patreon",
		group: "support",
	},
];

export const MUSIC_LINKS: CreatorLink[] = [
	{
		id: "spotify-music",
		label: "Spotify",
		href: "https://open.spotify.com/artist/2xrnGJoN7xNSJE29UJLEGp",
		platform: "spotify",
		group: "music",
	},
	{
		id: "apple-music",
		label: "Apple Music",
		href: "https://music.apple.com/us/artist/nam-lav/1860307261",
		platform: "applemusic",
		group: "music",
	},
	{
		id: "tidal-music",
		label: "Tidal",
		href: "https://www.tidal.com/artist/70393714",
		platform: "tidal",
		group: "music",
	},
];
