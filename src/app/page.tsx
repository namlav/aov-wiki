import { NamlavPortal } from "@/components/NamlavPortal";
import { loadAovPortalData } from "@/lib/aov-data";

export const revalidate = 300;

export default async function HomePage() {
	const { catalog, brandMedia, buildsByHero } = await loadAovPortalData();
	return (
		<NamlavPortal
			catalog={catalog}
			brandMedia={brandMedia}
			buildsByHero={buildsByHero}
		/>
	);
}
