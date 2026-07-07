import { NextResponse } from "next/server";
import { getAccessToken } from "@/lib/session";

export async function GET() {
  const accessToken = await getAccessToken();

  if (!accessToken) {
    return NextResponse.json(
      { error: "ログインが必要です" },
      { status: 401 }
    );
  }

  const apiEndpoint = process.env.API_ENDPOINT;

  const response = await fetch(`${apiEndpoint}/items`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data = await response.json();

  return NextResponse.json(data, { status: response.status });
}