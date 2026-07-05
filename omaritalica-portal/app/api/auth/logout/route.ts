import { NextResponse } from "next/server";
import { clearedCookie } from "@/lib/session";

export async function POST(request: Request) {
  const response = NextResponse.redirect(new URL("/", request.url), 303);
  response.cookies.set(clearedCookie());
  return response;
}
