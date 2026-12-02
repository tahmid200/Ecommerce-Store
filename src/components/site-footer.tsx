import Link from "next/link";

const columns = [
  { title: "Client service", links: ["Contact us", "Shipping", "Returns", "Care guide"] },
  { title: "The house", links: ["Our story", "Sustainability", "Careers", "Press"] },
  { title: "Legal", links: ["Terms", "Privacy", "Cookies", "Accessibility"] },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-ink text-canvas">
      <div className="container-page section">
        <div className="grid gap-12 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div>
            <p className="font-display text-2xl uppercase tracking-[0.3em]">Gabdhury</p>
            <p className="mt-4 max-w-xs text-label text-canvas/60">
              Sample storefront. Product names, prices and imagery are placeholders.
            </p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="type-ui mb-5 font-sans">{col.title}</h3>
              <ul className="space-y-3 text-label">
                {col.links.map((label) => (
                  <li key={label}>
                    <Link href="#" className="text-canvas/60 transition-colors hover:text-canvas">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="type-eyebrow mt-16 border-t border-canvas/20 pt-6 !text-canvas/50">
          © 2026 Gabdhury
        </p>
      </div>
    </footer>
  );
}
