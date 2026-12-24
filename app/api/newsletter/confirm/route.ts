import { NextResponse } from "next/server";
import { confirmNewsletter } from "@/lib/newsletter";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") || "";
  try {
    const confirmed = await confirmNewsletter(token);
    return NextResponse.redirect(new URL(`/newsletter?status=${confirmed ? "confirmed" : "invalid"}`, request.url));
  } catch (error) {
    console.error("Newsletter confirmation failed:", error);
    return NextResponse.redirect(new URL("/newsletter?status=invalid", request.url));
  }
}
