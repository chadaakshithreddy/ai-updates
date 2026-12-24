import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHeading({ title, description, href }: { title: string; description?: string; href?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="section-title">{title}</h2>
        {description && <p className="mt-2 max-w-xl text-sm text-muted">{description}</p>}
      </div>
      {href && <Link href={href} className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-sm text-sm font-semibold text-orange-dark hover:underline">See all <ArrowRight size={15} /></Link>}
    </div>
  );
}
