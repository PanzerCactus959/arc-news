import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { auth, signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/field";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/admin");

  const { error, callbackUrl } = await searchParams;

  async function login(formData: FormData) {
    "use server";
    try {
      await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        redirectTo: (formData.get("callbackUrl") as string) || "/admin",
      });
    } catch (err) {
      if (err instanceof AuthError) redirect("/admin/login?error=1");
      throw err;
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <p className="font-mono text-[13px] tracking-[0.14em] text-ink">
          ARC<span className="text-signal">/</span>NEWS
        </p>
        <h1 className="mt-6 text-[24px] font-medium tracking-[-0.02em]">Đăng nhập quản trị</h1>
        <p className="mt-2 text-[13px] text-slate">Chỉ tài khoản quản trị viên mới vào được khu vực này.</p>

        <form action={login} className="mt-8 space-y-4">
          <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/admin"} />
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="username" required />
          </div>
          <div>
            <Label htmlFor="password">Mật khẩu</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} />
          </div>

          {error && <FieldError>Email hoặc mật khẩu không đúng.</FieldError>}

          <Button type="submit" className="w-full">
            Đăng nhập
          </Button>
        </form>
      </div>
    </div>
  );
}
