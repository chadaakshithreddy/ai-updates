import { NextResponse } from "next/server";
import { z } from "zod";
import { subscribeNewsletter } from "@/lib/newsletter";

const Payload = z.object({ email: z.string().email().max(254) });

export async function POST(request: Request) {
  let input: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 2000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    input = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsed = Payload.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  try {
    await subscribeNewsletter(parsed.data.email.trim().toLowerCase());
    return NextResponse.json({ message: "Thanks — if this address needs confirmation, check your inbox." }, { status: 202 });
  } catch (error) {
    console.error("Newsletter subscription failed:", error);
    return NextResponse.json({ error: "We couldn't complete the subscription. Please try again later." }, { status: 503 });
  }
}
