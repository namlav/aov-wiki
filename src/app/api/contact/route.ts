import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const rateLimitStore = new Map<string, number[]>();

function getClientIp(request: Request): string {
	const cfIp = request.headers.get("cf-connecting-ip")?.trim();
	if (cfIp) return cfIp;
	const forwarded = request.headers.get("x-forwarded-for");
	if (forwarded) {
		const first = forwarded.split(",")[0]?.trim();
		if (first) return first;
	}
	return "unknown";
}

function isRateLimited(ip: string, now: number): boolean {
	const cutoff = now - RATE_LIMIT_WINDOW_MS;
	for (const [key, timestamps] of rateLimitStore.entries()) {
		const active = timestamps.filter((t) => t > cutoff);
		if (active.length === 0) {
			rateLimitStore.delete(key);
		} else if (active.length !== timestamps.length) {
			rateLimitStore.set(key, active);
		}
	}

	const recent = (rateLimitStore.get(ip) ?? []).filter((t) => t > cutoff);
	if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
		rateLimitStore.set(ip, recent);
		return true;
	}
	recent.push(now);
	rateLimitStore.set(ip, recent);
	return false;
}

export async function POST(request: Request) {
	try {
		const body = (await request.json()) as {
			name?: string;
			email?: string;
			message?: string;
			website?: string;
		};

		if ((body.website ?? "").trim().length > 0) {
			return NextResponse.json({
				ok: true,
				persisted: false,
				message: "Đã nhận thông tin liên hệ!",
			});
		}

		const clientIp = getClientIp(request);
		if (isRateLimited(clientIp, Date.now())) {
			return NextResponse.json(
				{
					ok: false,
					error: "Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.",
				},
				{ status: 429 }
			);
		}

		const name = (body.name ?? "").trim();
		const email = (body.email ?? "").trim();
		const message = (body.message ?? "").trim() || null;

		if (name.length < 2 || name.length > 120) {
			return NextResponse.json(
				{ ok: false, error: "Vui lòng nhập tên hợp lệ (2–120 ký tự)." },
				{ status: 400 }
			);
		}
		if (!EMAIL_RE.test(email) || email.length > 254) {
			return NextResponse.json(
				{ ok: false, error: "Địa chỉ email chưa đúng định dạng." },
				{ status: 400 }
			);
		}
		if (message && message.length > 2000) {
			return NextResponse.json(
				{ ok: false, error: "Nội dung tin nhắn quá dài (tối đa 2000 ký tự)." },
				{ status: 400 }
			);
		}

		const supabase = getSupabaseClient();
		let persisted = false;

		if (supabase) {
			try {
				const { error } = await supabase
					.from("contacts")
					.insert([{ name, email, message }]);
				if (!error) persisted = true;
			} catch {
				// Contacts table unavailable
			}
		}

		if (persisted) {
			return NextResponse.json({
				ok: true,
				persisted: true,
				message:
					"Đã lưu thông tin liên hệ thành công! Nam Lav sẽ phản hồi qua email.",
			});
		}

		return NextResponse.json(
			{
				ok: false,
				persisted: false,
				error:
					"Hệ thống nhận tin nhắn chưa sẵn sàng. Vui lòng nhắn trực tiếp qua Fanpage hoặc YouTube @namlavofficial.",
			},
			{ status: 503 }
		);
	} catch {
		return NextResponse.json(
			{ ok: false, error: "Không thể xử lý yêu cầu lúc này. Vui lòng thử lại." },
			{ status: 400 }
		);
	}
}
