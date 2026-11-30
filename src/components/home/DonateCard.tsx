"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/Icons";
import { NAMLAV_PROFILE } from "@/data/namlav-links";

export function DonateCard({ donateQrUrl }: { donateQrUrl: string }) {
	const [copied, setCopied] = useState(false);

	async function handleCopyAccount() {
		try {
			await navigator.clipboard.writeText(NAMLAV_PROFILE.donateAccountNumber);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			// Clipboard API may be unavailable
		}
	}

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
					alt="Mã VietQR ủng hộ Nam Lav - LA VAN NAM 999917860000"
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
					onClick={handleCopyAccount}
					className="h-8 px-2.5 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--brand-100)] hover:border-[var(--brand-500)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
				>
					{copied ? (
						<>
							<CheckIcon className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
							<span>Đã chép</span>
						</>
					) : (
						<>
							<CopyIcon className="w-3.5 h-3.5" />
							<span>Sao chép</span>
						</>
					)}
				</button>
			</div>
		</section>
	);
}
