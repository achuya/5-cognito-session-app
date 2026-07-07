import { NextResponse } from "next/server";
import { getAccessToken, clearSessionCookies } from "@/lib/session";
import { globalSignOut } from "@/lib/cognito";

export async function POST() {
  const accessToken = await getAccessToken();

  if (accessToken) {
    try {
      await globalSignOut(accessToken);
    } catch (error) {
      // アクセストークンが既に失効している場合などはエラーになるが、
      // どちらにせよCookieは削除するので握りつぶして続行する
      console.error("Global sign out error:", error);
    }
  }

  await clearSessionCookies();
  return NextResponse.json({ message: "ログアウトしました" });
}