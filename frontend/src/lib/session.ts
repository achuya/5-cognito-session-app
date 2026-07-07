import { cookies } from "next/headers";

const ACCESS_TOKEN_COOKIE = "access_token";
const ID_TOKEN_COOKIE = "id_token";
const REFRESH_TOKEN_COOKIE = "refresh_token";

interface Tokens {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  expiresIn: number; // 秒
}

/**
 * 認証成功後、3種類のトークンを HttpOnly Cookie に保存する
 * ブラウザのJavaScriptからは読み取れない設定にしている点が重要
 */
export async function setSessionCookies(tokens: Tokens) {
  const cookieStore = await cookies();

  const commonOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: tokens.expiresIn,
  };

  cookieStore.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, commonOptions);
  cookieStore.set(ID_TOKEN_COOKIE, tokens.idToken, commonOptions);

  // リフレッシュトークンはアクセストークンより長く有効(今回は60分に統一しているので同じ値)
  cookieStore.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, commonOptions);
}

export async function getAccessToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
}

export async function getRefreshToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
}

/**
 * ログアウト: すべてのセッションCookieを削除
 */
export async function clearSessionCookies() {
  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_TOKEN_COOKIE);
  cookieStore.delete(ID_TOKEN_COOKIE);
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
}