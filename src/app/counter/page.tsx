import type { Metadata } from "next";
import {
	CounterExplorer,
	type CounterLaneFilter,
	type CounterViewMode,
} from "@/components/counter/CounterExplorer";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { loadHeroCounters } from "@/lib/counter-data";

export const metadata: Metadata = {
	title: "Khắc chế tướng theo đường | AOV Wiki",
	description:
		"Tra cứu bảng khắc chế tướng Liên Quân Mobile theo 5 vị trí đường (Đường Tà Thần, Rừng, Đường Giữa, Xạ Thủ, Trợ Thủ).",
};

const VALID_LANES: CounterLaneFilter[] = [
	"all",
	"top",
	"jungle",
	"mid",
	"adc",
	"support",
];
const VALID_MODES: CounterViewMode[] = ["vs", "my", "sheet"];

function pickFirst(
	value: string | string[] | undefined
): string | undefined {
	if (Array.isArray(value)) return value[0];
	return value;
}

export default async function CounterPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const resolved = await searchParams;
	const rawLane = pickFirst(resolved.lane);
	const rawMode = pickFirst(resolved.mode);
	const rawHero =
		pickFirst(resolved.enemy) ?? pickFirst(resolved.hero) ?? undefined;

	const initialLane: CounterLaneFilter = VALID_LANES.includes(
		rawLane as CounterLaneFilter
	)
		? (rawLane as CounterLaneFilter)
		: "all";
	const initialMode: CounterViewMode = VALID_MODES.includes(
		rawMode as CounterViewMode
	)
		? (rawMode as CounterViewMode)
		: "vs";

	const catalog = await loadHeroCounters();

	return (
		<div className="min-h-screen flex flex-col bg-[var(--surface-ground)]">
			<SiteHeader activeSection="counter" />
			<CounterExplorer
				catalog={catalog}
				initialLane={initialLane}
				initialHeroSlug={rawHero}
				initialMode={initialMode}
			/>
			<SiteFooter />
		</div>
	);
}
