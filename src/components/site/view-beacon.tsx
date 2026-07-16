"use client";

import { useEffect } from "react";

/**
 * Đếm lượt xem: chỉ gửi 1 lần / bài / phiên trình duyệt,
 * và chỉ khi người đọc ở lại quá 5 giây — bounce không tính là lượt đọc.
 */
export function ViewBeacon({ articleId }: { articleId: string }) {
  useEffect(() => {
    const key = `viewed:${articleId}`;
    if (sessionStorage.getItem(key)) return;

    const timer = setTimeout(() => {
      sessionStorage.setItem(key, "1");
      const body = JSON.stringify({ articleId });
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/views", new Blob([body], { type: "application/json" }));
      } else {
        fetch("/api/views", { method: "POST", body, keepalive: true });
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [articleId]);

  return null;
}
