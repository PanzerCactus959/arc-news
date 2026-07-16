import { NextResponse } from "next/server";
import { z } from "zod";
import { recordView } from "@/lib/db/views";

const schema = z.object({ articleId: z.string().uuid() });

/** Chống spam đơn giản trong bộ nhớ tiến trình. Đủ cho quy mô này. */
const seen = new Map<string, number>();
const WINDOW = 60_000;
const LIMIT = 30;

function throttled(ip: string) {
  const now = Date.now();
  for (const [key, ts] of seen) if (now - ts > WINDOW) seen.delete(key);
  const count = [...seen.keys()].filter((k) => k.startsWith(`${ip}:`)).length;
  if (count >= LIMIT) return true;
  seen.set(`${ip}:${now}`, now);
  return false;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (throttled(ip)) return new NextResponse(null, { status: 429 });

  try {
    const body = schema.parse(await req.json());
    await recordView(body.articleId);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  return new NextResponse(null, { status: 204 });
}
