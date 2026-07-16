import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { uploadImage } from "@/lib/cloudinary";
import { slugify } from "@/lib/utils";

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Thiếu tệp" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Ảnh vượt quá 8 MB" }, { status: 400 });
  if (!ALLOWED.includes(file.type)) {
    return NextResponse.json({ error: "Chỉ nhận JPEG, PNG, WebP, AVIF, GIF" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const name = `${slugify(file.name.replace(/\.[^.]+$/, "")) || "image"}-${Date.now()}`;

  try {
    const result = await uploadImage(buffer, name);
    const media = await prisma.media.create({
      data: {
        publicId: result.publicId,
        url: result.url,
        width: result.width,
        height: result.height,
        format: result.format,
        bytes: result.bytes,
        alt: (form.get("alt") as string) || null,
        uploadedById: session.user.id,
      },
    });
    return NextResponse.json(media, { status: 201 });
  } catch (err) {
    console.error("Upload thất bại:", err);
    return NextResponse.json(
      { error: "Cloudinary từ chối tệp này. Kiểm tra CLOUDINARY_* trong .env." },
      { status: 502 }
    );
  }
}
