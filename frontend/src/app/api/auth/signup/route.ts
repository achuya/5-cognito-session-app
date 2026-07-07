import { NextRequest, NextResponse } from "next/server";
import { signUp } from "@/lib/cognito";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "メールアドレスとパスワードは必須です" },
        { status: 400 }
      );
    }

    await signUp(email, password);

    return NextResponse.json({ message: "確認コードをメールに送信しました" });
  } catch (error: unknown) {
    console.error("Sign up error:", error);
    const message =
      error instanceof Error ? error.message : "登録に失敗しました";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}