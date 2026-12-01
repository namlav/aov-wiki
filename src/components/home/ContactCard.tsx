"use client";

import { useState } from "react";

export function ContactCard() {
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [website, setWebsite] = useState("");
	const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">(
		"idle"
	);
	const [feedback, setFeedback] = useState("");

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (status === "submitting") return;

		setStatus("submitting");
		setFeedback("");

		try {
			const res = await fetch("/api/contact", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ name, email, website }),
			});
			const data = (await res.json()) as {
				ok?: boolean;
				message?: string;
				error?: string;
			};

			if (!res.ok || !data.ok) {
				setStatus("error");
				setFeedback(
					data.error ?? "Không thể gửi thông tin. Vui lòng kiểm tra lại."
				);
				return;
			}

			setStatus("success");
			setFeedback(data.message ?? "Cảm ơn bạn đã liên hệ với Nam Lav!");
			setName("");
			setEmail("");
		} catch {
			setStatus("error");
			setFeedback("Lỗi kết nối mạng. Vui lòng thử lại sau giây lát.");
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
				Contact Me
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
						Name
					</label>
					<input
						id="contact-name"
						name="name"
						type="text"
						required
						autoComplete="name"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Nhập tên của bạn"
						className="w-full h-9 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-500)] focus:bg-[var(--surface-card)] focus:outline-none transition-colors"
					/>
				</div>

				<div>
					<label
						htmlFor="contact-email"
						className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
					>
						Email
					</label>
					<input
						id="contact-email"
						name="email"
						type="email"
						required
						autoComplete="email"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						placeholder="email@example.com"
						className="w-full h-9 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-500)] focus:bg-[var(--surface-card)] focus:outline-none transition-colors"
					/>
				</div>

				<button
					type="submit"
					disabled={status === "submitting"}
					className="w-full h-10 rounded-lg bg-[var(--brand-600)] hover:bg-[var(--brand-700)] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
				>
					{status === "submitting" ? "Đang gửi..." : "Submit"}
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
