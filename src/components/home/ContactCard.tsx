"use client";

import { useState } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactCard() {
	const { locale, messages } = useLocale();
	const contact = messages.sidebar.contact;

	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [website, setWebsite] = useState("");
	const [status, setStatus] = useState<
		"idle" | "submitting" | "success" | "error"
	>("idle");
	const [feedback, setFeedback] = useState("");

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (status === "submitting") return;

		const trimmedName = name.trim();
		const trimmedEmail = email.trim();

		if (trimmedName.length < 2 || trimmedName.length > 120) {
			setStatus("error");
			setFeedback(contact.errorInvalidName);
			return;
		}
		if (!EMAIL_RE.test(trimmedEmail) || trimmedEmail.length > 254) {
			setStatus("error");
			setFeedback(contact.errorInvalidEmail);
			return;
		}

		setStatus("submitting");
		setFeedback("");

		try {
			const res = await fetch("/api/contact", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name: trimmedName,
					email: trimmedEmail,
					website,
				}),
			});
			const data = (await res.json()) as {
				ok?: boolean;
				message?: string;
				error?: string;
			};

			if (res.status === 429) {
				setStatus("error");
				setFeedback(
					locale === "vi" && data.error ? data.error : contact.errorRateLimit
				);
				return;
			}

			if (!res.ok || !data.ok) {
				setStatus("error");
				setFeedback(
					locale === "vi" && data.error ? data.error : contact.errorGeneric
				);
				return;
			}

			setStatus("success");
			setFeedback(
				locale === "vi" && data.message
					? data.message
					: contact.successFallback
			);
			setName("");
			setEmail("");
		} catch {
			setStatus("error");
			setFeedback(contact.errorNetwork);
		}
	}

	return (
		<section
			id="contact"
			aria-labelledby="contact-heading"
			className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[10px] shadow-[var(--shadow-card)] p-4"
		>
			<h2
				id="contact-heading"
				className="text-sm font-bold text-[var(--ink-primary)] mb-3"
			>
				{contact.title}
			</h2>

			<form onSubmit={handleSubmit} className="space-y-2.5" noValidate>
				<input
					type="text"
					name="website"
					value={website}
					onChange={(e) => setWebsite(e.target.value)}
					tabIndex={-1}
					autoComplete="off"
					aria-hidden="true"
					className="hidden"
				/>
				<div>
					<label
						htmlFor="contact-name"
						className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
					>
						{contact.nameLabel}
					</label>
					<input
						id="contact-name"
						name="name"
						type="text"
						required
						autoComplete="name"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder={contact.namePlaceholder}
						className="w-full h-9 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-500)] focus:bg-[var(--surface-card)] focus:outline-none transition-colors"
					/>
				</div>

				<div>
					<label
						htmlFor="contact-email"
						className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
					>
						{contact.emailLabel}
					</label>
					<input
						id="contact-email"
						name="email"
						type="email"
						required
						autoComplete="email"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						placeholder={contact.emailPlaceholder}
						className="w-full h-9 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-500)] focus:bg-[var(--surface-card)] focus:outline-none transition-colors"
					/>
				</div>

				<button
					type="submit"
					disabled={status === "submitting"}
					className="w-full h-10 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
				>
					{status === "submitting" ? contact.submitSending : contact.submitIdle}
				</button>

				{feedback && (
					<p
						role={status === "error" ? "alert" : "status"}
						className={`text-xs font-medium pt-0.5 ${
							status === "error"
								? "text-[var(--error-ink)]"
								: "text-[var(--brand-ink)]"
						}`}
					>
						{feedback}
					</p>
				)}
			</form>
		</section>
	);
}
