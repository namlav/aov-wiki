import { buildR2Url } from "@/lib/aov-taxonomy";

export type SocialPlatform =
	| "youtube"
	| "spotify"
	| "applemusic"
	| "tidal"
	| "soundcloud"
	| "github"
	| "zypage"
	| "fanpage"
	| "tiktok"
	| "x"
	| "paypal"
	| "patreon";

interface CreatorLink {
	id: string;
	label: string;
	href: string;
	platform: SocialPlatform;
}

export const NAMLAV_PROFILE = {
	name: "AOV WIKI",
	avatar: buildR2Url("logo/aovwiki-logo.gif"),
	youtubeHandle: "@namlavofficial",
	youtubeUrl: "https://www.youtube.com/@namlavofficial",
	donateQr: buildR2Url("logo/namlav-donate-qr.jpg"),
	donateHeading: "DONATION HERE ^^",
	donateAccountName: "LA VAN NAM",
	donateAccountNumber: "999917860000",
	donateBankName: "MBBANK",
} as const;

export const HERO_SHORTCUT_LINKS: CreatorLink[] = [
	{
		id: "youtube",
		label: "YouTube",
		href: "https://www.youtube.com/@namlavofficial",
		platform: "youtube",
	},
	{
		id: "spotify",
		label: "Spotify",
		href: "https://open.spotify.com/artist/2xrnGJoN7xNSJE29UJLEGp",
		platform: "spotify",
	},
	{
		id: "github",
		label: "GitHub",
		href: "https://github.com/namlav",
		platform: "github",
	},
	{
		id: "zypage",
		label: "ZYPAGE",
		href: "https://zypage.com/namlav",
		platform: "zypage",
	},
	{
		id: "fanpage",
		label: "Fanpage",
		href: "https://www.facebook.com/share/1JuzM275wp/",
		platform: "fanpage",
	},
	{
		id: "tiktok",
		label: "TikTok",
		href: "https://www.tiktok.com/@namlavofficial",
		platform: "tiktok",
	},
	{
		id: "paypal",
		label: "PayPal",
		href: "https://www.paypal.me/namlav",
		platform: "paypal",
	},
	{
		id: "applemusic",
		label: "Apple Music",
		href: "https://music.apple.com/us/artist/nam-lav/1860307261",
		platform: "applemusic",
	},
	{
		id: "soundcloud",
		label: "SoundCloud",
		href: "https://soundcloud.com/nam-lav-922215661",
		platform: "soundcloud",
	},
	{
		id: "patreon",
		label: "Patreon",
		href: "https://patreon.com/namlavofficial",
		platform: "patreon",
	},
	{
		id: "x",
		label: "X",
		href: "https://www.twitter.com/namlavofficial",
		platform: "x",
	},
];

export const MUSIC_LINKS: CreatorLink[] = [
	{
		id: "spotify-music",
		label: "Spotify",
		href: "https://open.spotify.com/artist/2xrnGJoN7xNSJE29UJLEGp",
		platform: "spotify",
	},
	{
		id: "apple-music",
		label: "Apple Music",
		href: "https://music.apple.com/us/artist/nam-lav/1860307261",
		platform: "applemusic",
	},
	{
		id: "tidal-music",
		label: "Tidal",
		href: "https://www.tidal.com/artist/70393714",
		platform: "tidal",
	},
	{
		id: "soundcloud-music",
		label: "SoundCloud",
		href: "https://soundcloud.com/nam-lav-922215661",
		platform: "soundcloud",
	}
];
