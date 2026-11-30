import aovCatalog from "@/data/aov-catalog.json";
import { NamlavPortal, type AovCatalog } from "@/components/NamlavPortal";

export default function HomePage() {
	return <NamlavPortal catalog={aovCatalog as AovCatalog} />;
}
