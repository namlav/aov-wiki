import { NextResponse } from "next/server";
import { createIpRateLimiter } from "@/lib/rate-limit";
import { getSupabaseClient } from "@/lib/supabase";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isRateLimited = createIpRateLimiter(10 * 60 * 1000, 5);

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

		if (isRateLimited(request)) {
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
