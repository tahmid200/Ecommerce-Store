import Link from "next/link";

export function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-6">
      <div>
        {eyebrow && <p className="type-eyebrow mb-2">{eyebrow}</p>}
        <h2 className="type-title">{title}</h2>
      </div>
      {href && linkLabel && (
        <Link href={href} className="link-quiet shrink-0">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
