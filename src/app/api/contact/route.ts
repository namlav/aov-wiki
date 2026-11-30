import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
	try {
		const body = (await request.json()) as { name?: string; email?: string };
		const name = (body.name ?? "").trim();
		const email = (body.email ?? "").trim();

		if (name.length < 2) {
			return NextResponse.json(
				{ ok: false, error: "Vui lòng nhập tên hợp lệ (tối thiểu 2 ký tự)." },
				{ status: 400 }
			);
		}
		if (!EMAIL_RE.test(email)) {
			return NextResponse.json(
				{ ok: false, error: "Địa chỉ email chưa đúng định dạng." },
				{ status: 400 }
			);
		}

		let persisted = false;
		if (
			process.env.NEXT_PUBLIC_SUPABASE_URL &&
			process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
		) {
			try {
				const cookieStore = await cookies();
				const supabase = createClient(cookieStore);
				const { error } = await supabase
					.from("contacts")
					.insert([{ name, email }]);
				if (!error) persisted = true;
			} catch {
				// Contacts table not yet provisioned in Supabase
			}
		}

		if (persisted) {
			return NextResponse.json({
				ok: true,
				persisted: true,
				message: "Đã lưu thông tin liên hệ thành công! Nam Lav sẽ phản hồi qua email.",
			});
		}

		return NextResponse.json(
			{
				ok: false,
				persisted: false,
				error:
					"Hệ thống nhận tin nhắn đang bảo trì (chưa kết nối bảng contacts). Vui lòng nhắn trực tiếp qua Fanpage hoặc YouTube @namlavofficial.",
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
