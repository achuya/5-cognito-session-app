import { NextRequest, NextResponse } from "next/server";
import { respondToEmailOtp } from "@/lib/cognito";
import { setSessionCookies } from "@/lib/session";

export async function POST(request: NextRequest) {
  try {
    const { email, code, session } = await request.json();

    if (!email || !code || !session) {
      return NextResponse.json(
        { error: "メールアドレス、コード、セッションは必須です" },
        { status: 400 }
      );
    }

    const result = await respondToEmailOtp(email, code, session);
    const tokens = result.AuthenticationResult;

    if (!tokens?.AccessToken || !tokens.IdToken || !tokens.ExpiresIn) {
      return NextResponse.json(
        { error: "認証に失敗しました" },
        { status: 401 }
      );
    }

    // リフレッシュトークンは初回ログイン時のみ発行される
    // (リフレッシュ後の再発行では返ってこない仕様、以前の実験で確認済み)
    if (tokens.RefreshToken) {
      await setSessionCookies({
        accessToken: tokens.AccessToken,
        idToken: tokens.IdToken,
        refreshToken: tokens.RefreshToken,
        expiresIn: tokens.ExpiresIn,
      });
    }

    return NextResponse.json({ message: "ログインに成功しました" });
  } catch (error: unknown) {
    console.error("Verify OTP error:", error);
    const message =
      error instanceof Error ? error.message : "コードの検証に失敗しました";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}