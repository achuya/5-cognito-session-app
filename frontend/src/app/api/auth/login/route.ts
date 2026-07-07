import { NextRequest, NextResponse } from "next/server";
import { login } from "@/lib/cognito";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "メールアドレスとパスワードは必須です" },
        { status: 400 }
      );
    }

    const result = await login(email, password);

    // MFA(EMAIL_OTP)チャレンジが必須の設定なので、通常はここに到達する
    if (result.ChallengeName === "EMAIL_OTP") {
      return NextResponse.json({
        challengeName: result.ChallengeName,
        session: result.Session,
      });
    }

    // 万が一チャレンジなしで直接トークンが返ってきた場合(MFA設定によっては起こりうる)
    return NextResponse.json(
      { error: "予期しない認証結果です" },
      { status: 500 }
    );
  } catch (error: unknown) {
    console.error("Login error:", error);
    const message =
      error instanceof Error ? error.message : "ログインに失敗しました";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}