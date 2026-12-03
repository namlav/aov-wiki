"use client";

import { CheckIcon, CopyIcon } from "@/components/Icons";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { NAMLAV_PROFILE } from "@/data/namlav-links";
import { useCopyFeedback } from "@/lib/use-copy-feedback";

export function DonateCard({ donateQrUrl }: { donateQrUrl: string }) {
	const { messages } = useLocale();
	const { copied, copy } = useCopyFeedback(2000);

	return (
		<section
			id="donate"
			aria-labelledby="donate-heading"
			className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] p-3.5 text-center"
		>
			<h2
				id="donate-heading"
				className="text-sm font-bold text-[var(--ink-primary)] tracking-wide mb-2.5"
			>
				{NAMLAV_PROFILE.donateHeading}
			</h2>

			<div className="mx-auto w-36 aspect-square rounded-xl overflow-hidden border border-[var(--border-default)] bg-white">
				<img
					src={donateQrUrl}
					alt={messages.sidebar.donate.qrAlt}
					width={144}
					height={144}
					className="w-full h-full object-cover"
				/>
			</div>

			<div className="mt-2.5 pt-2.5 border-t border-[var(--border-default)] flex items-center justify-between gap-2 text-left">
				<div className="min-w-0">
					<div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
						{NAMLAV_PROFILE.donateAccountName}
					</div>
					<div className="text-xs font-bold text-[var(--ink-primary)] tabular-nums">
						{NAMLAV_PROFILE.donateAccountNumber}
					</div>
					<div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
						{NAMLAV_PROFILE.donateBankName}
					</div>
				</div>
				<button
					type="button"
					onClick={() => copy(NAMLAV_PROFILE.donateAccountNumber)}
					className="h-8 px-2.5 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--brand-100)] hover:border-[var(--brand-500)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
				>
					{copied ? (
						<>
							<CheckIcon className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
							<span>{messages.sidebar.donate.copiedAccount}</span>
						</>
					) : (
						<>
							<CopyIcon className="w-3.5 h-3.5" />
							<span>{messages.sidebar.donate.copyAccount}</span>
						</>
					)}
				</button>
			</div>
		</section>
	);
}
