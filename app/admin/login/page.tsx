import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminLoginForm } from "@/components/admin-login-form";

export const metadata: Metadata = { title: "Admin sign in" };

export default function AdminLoginPage() {
  return (
    <div className="page-wrap max-w-md py-14 md:py-20">
      <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> Back to AI Updates</Link>
      <div className="mt-7 rounded-[1.5rem] border border-line bg-white p-7 shadow-card md:p-9">
        <p className="eyebrow">Editorial workspace</p>
        <h1 className="font-display mt-3 text-3xl font-semibold tracking-[-.06em]">Admin sign in</h1>
        <p className="mb-6 mt-2 text-sm leading-6 text-muted">Only users listed in the server-checked admin registry can access publishing tools.</p>
        <AdminLoginForm />
      </div>
    </div>
  );
}
