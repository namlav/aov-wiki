"use client";

import { useEffect } from "react";

declare global {
    interface Window {
        adsbygoogle?: unknown[];
    }
}

interface AdBannerProps {
    adSlot: string; // Mã Slot ID lấy khi tạo đơn vị quảng cáo trên AdSense
    className?: string;
}

export function AdBanner({ adSlot, className = "" }: AdBannerProps) {
    const adClient = process.env.NEXT_PUBLIC_ADSENSE_ID;

    useEffect(() => {
        if (process.env.NODE_ENV !== "production" || !adClient) return;
        try {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch {
            // Bỏ qua lỗi nếu trình duyệt người dùng bật AdBlock
        }
    }, [adClient, adSlot]);

    if (process.env.NODE_ENV !== "production" || !adClient) return null;

    return (
        <div className={`my-4 overflow-hidden text-center ${className}`}>
            <ins
                className="adsbygoogle"
                style={{ display: "block" }}
                data-ad-client={adClient}
                data-ad-slot={adSlot}
                data-ad-format="auto"
                data-full-width-responsive="true"
            />
        </div>
    );
}