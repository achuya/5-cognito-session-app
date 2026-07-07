import { NextRequest, NextResponse } from "next/server";
import { confirmSignUp } from "@/lib/cognito";

export async function POST(request: NextRequest) {
  try {
    const { email, code } = await request.json();

    if (!email || !code) {
      return NextResponse.json(
        { error: "メールアドレスと確認コードは必須です" },
        { status: 400 }
      );
    }

    await confirmSignUp(email, code);

    return NextResponse.json({ message: "アカウントが有効化されました" });
  } catch (error: unknown) {
    console.error("Confirm sign up error:", error);
    const message =
      error instanceof Error ? error.message : "確認に失敗しました";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}