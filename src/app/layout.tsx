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

export const metadata: Metadata = {
	title: "AOV WIKI",
	description: "•Enjoy your life•",
};

const FAVICON_URL = buildR2Url("logo/aovwiki-logo.gif");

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
			</head>
			<body className={`${beVietnamPro.variable} antialiased`}>
				<LocaleProvider>{children}</LocaleProvider>
			</body>
		</html>
	);
}
