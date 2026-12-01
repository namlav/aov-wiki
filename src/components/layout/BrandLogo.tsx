import { BrandCrestIcon } from "@/components/Icons";

interface BrandLogoProps {
	src?: string | null;
	alt?: string;
	className?: string;
}

export function BrandLogo({
	src,
	alt = "Logo AOV WIKI",
	className = "",
}: BrandLogoProps) {
	return (
		<div
			className={`liquid-glass-crest relative w-14 h-14 sm:w-16 sm:h-16 rounded-[16px] overflow-hidden shrink-0 flex items-center justify-center ${className}`.trim()}
		>
			{src ? (
				<img
					src={src}
					alt={alt}
					width={64}
					height={64}
					className="w-full h-full object-cover block"
				/>
			) : (
				<BrandCrestIcon className="w-7 h-7 text-white" />
			)}
			<span
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 rounded-[16px] ring-1 ring-inset ring-white/40"
			/>
		</div>
	);
}
