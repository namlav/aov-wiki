import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { buildR2Url } from "@/lib/aov-taxonomy";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
	variable: "--font-sans-ui",
	subsets: ["latin", "vietnamese"],
	weight: ["400", "500", "600", "700", "800"],
	display: "swap",
});

const ADSENSE_ID = process.env.NEXT_PUBLIC_ADSENSE_ID;

export const metadata: Metadata = {
	metadataBase: new URL("https://namlav.me"),
	title: {
		default: "AOV WIKI (aovwiki) - Tra Cứu Liên Quân Mobile | Nam Lav",
		template: "%s | AOV WIKI - Nam Lav",
	},
	description:
		"AOV Wiki (aovwiki) by Nam Lav (namlav.me) - Bách khoa toàn thư tra cứu nhanh tướng, trang bị, bảng ngọc, phù hiệu và khắc chế tướng Liên Quân Mobile.",
	keywords: [
		"aovwiki",
		"aov wiki",
		"namlav",
		"nam lav",
		"namlav.me",
		"bách khoa toàn thư liên quân",
		"wiki liên quân",
		"tra cứu liên quân mobile",
		"tra cứu aov",
		"tra cứu tướng liên quân",
		"tra cứu trang bị liên quân",
		"tra cứu bảng ngọc liên quân",
		"tra cứu phù hiệu liên quân",
		"tra cứu khắc chế liên quân",
		"aov ưiki",
		"arena of valor wiki",
		"arena of valor",
		"arena of valor encyclopedia",
	],
	openGraph: {
		title: "AOV Wiki - Tra Cứu Liên Quân Mobile | Nam Lav",
		description:
			"Tra cứu nhanh tướng, trang bị, bảng ngọc, phù hiệu và khắc chế Liên Quân Mobile tại AOV Wiki (namlav.me).",
		url: "https://namlav.me",
		siteName: "AOV Wiki - Nam Lav",
		type: "website",
	},
	other: ADSENSE_ID
		? {
			"google-adsense-account": ADSENSE_ID,
		}
		: undefined,
};

const FAVICON_URL = buildR2Url("logo/aovwiki-logo.gif");

const jsonLd = {
	"@context": "https://schema.org",
	"@graph": [
		{
			"@type": "WebSite",
			"@id": "https://namlav.me/#website",
			url: "https://namlav.me",
			name: "AoV Wiki",
			alternateName: [
				"aovwiki",
				"AOV WIKI",
				"Nam Lav",
				"namlav",
				"aov wiki",
				"AOVWIKI",
				"AoV Wiki",
				"aov ưiki",
			],
			description:
				"Trang tra cứu nhanh Liên Quân Mobile (AoV) do Nam Lav phát triển.",
			inLanguage: "vi",
		},
		{
			"@type": "Person",
			"@id": "https://namlav.me/#person",
			name: "Nam Lav",
			alternateName: ["namlav", "namlavofficial"],
			url: "https://namlav.me",
			sameAs: [
				"https://www.youtube.com/@namlavofficial",
				"https://open.spotify.com/artist/2xrnGJoN7xNSJE29UJLEGp",
				"https://soundcloud.com/nam-lav-922215661",
				"https://www.tiktok.com/@namlavofficial",
				"https://github.com/namlav",
				"https://www.facebook.com/namlavpage",
				"https://zypage.com/namlav",
				"https://www.paypal.me/namlav",
				"https://x.com/namlavofficial",
				"https://music.apple.com/us/artist/nam-lav/1860307261",
			],
		},
	],
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="vi" suppressHydrationWarning>
			<head>
				<link rel="icon" href={FAVICON_URL} type="image/gif" />
				<script
					dangerouslySetInnerHTML={{
						__html: `(function(){try{var t=localStorage.getItem('namlav-theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}}catch(e){}})();`,
					}}
				/>
				{process.env.NODE_ENV === "production" && ADSENSE_ID && (
					<script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_ID}`} crossOrigin="anonymous" />
				)}
			</head>
			<body className={`${beVietnamPro.variable} antialiased`}>
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
				/>
				<LocaleProvider>{children}</LocaleProvider>
			</body>
		</html>
	);
}
