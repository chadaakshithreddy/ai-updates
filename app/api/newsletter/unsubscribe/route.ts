import { NextResponse } from "next/server";
import { unsubscribeNewsletter } from "@/lib/newsletter";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") || "";
  try {
    const unsubscribed = await unsubscribeNewsletter(token);
    return NextResponse.redirect(new URL(`/newsletter?status=${unsubscribed ? "unsubscribed" : "invalid"}`, request.url));
  } catch (error) {
    console.error("Newsletter unsubscribe failed:", error);
    return NextResponse.redirect(new URL("/newsletter?status=invalid", request.url));
  }
}
