import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
	const now = new Date();
	return [
		{ url: "https://namlav.me", lastModified: now, priority: 1 },
		{ url: "https://namlav.me/counter", lastModified: now, priority: 0.8 },
		{ url: "https://namlav.me/build", lastModified: now, priority: 0.8 },
		{ url: "https://namlav.me/about", lastModified: now, priority: 0.6 },
		{ url: "https://namlav.me/contact", lastModified: now, priority: 0.6 },
		{ url: "https://namlav.me/privacy-policy", lastModified: now, priority: 0.5 },
	];
}
