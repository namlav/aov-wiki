"use client";

import type { PointerEvent, ReactNode } from "react";

interface LiquidEmeraldStageProps {
	as?: "div" | "section";
	className?: string;
	children: ReactNode;
}

export function LiquidEmeraldStage({
	as = "div",
	className = "",
	children,
}: LiquidEmeraldStageProps) {
	function handlePointerMove(e: PointerEvent<HTMLElement>) {
		const el = e.currentTarget;
		const rect = el.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;
		const x = ((e.clientX - rect.left) / rect.width) * 100;
		const y = ((e.clientY - rect.top) / rect.height) * 100;
		el.style.setProperty("--mx", `${x.toFixed(1)}%`);
		el.style.setProperty("--my", `${y.toFixed(1)}%`);
	}

	const orbs = (
		<div className="liquid-emerald-orbs" aria-hidden="true">
			<div className="liquid-emerald-orb liquid-emerald-orb-a" />
			<div className="liquid-emerald-orb liquid-emerald-orb-b" />
			<div className="liquid-emerald-caustic" />
		</div>
	);

	const combinedClassName = `liquid-emerald-stage ${className}`.trim();

	if (as === "section") {
		return (
			<section onPointerMove={handlePointerMove} className={combinedClassName}>
				{orbs}
				{children}
			</section>
		);
	}

	return (
		<div onPointerMove={handlePointerMove} className={combinedClassName}>
			{orbs}
			{children}
		</div>
	);
}
