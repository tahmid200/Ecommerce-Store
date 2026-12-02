import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import { hero, services, stories } from "@/data/content";
import { getFeaturedCategories, getNewArrivals } from "@/lib/catalog";

export default async function Home() {
  const [categories, newArrivals] = await Promise.all([
    getFeaturedCategories(),
    getNewArrivals(),
  ]);

  return (
    <>
      {/* Hero: full-bleed editorial image */}
      <section className="relative h-[calc(100svh-var(--spacing-header))] min-h-[30rem] max-h-[56rem] overflow-hidden bg-surface">
        <Image
          src={hero.image}
          alt={hero.alt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[50%_20%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
        <div className="container-page absolute inset-x-0 bottom-0 pb-12 text-canvas md:pb-20">
          <p className="type-eyebrow mb-4 !text-canvas/80">{hero.eyebrow}</p>
          <h1 className="type-display max-w-[14ch]">{hero.title}</h1>
          <p className="mt-4 max-w-md text-lead !text-canvas/85">{hero.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="#new-arrivals" className="btn btn-inverse">
              Shop new arrivals
            </Link>
            <Link href="#collections" className="btn btn-inverse">
              Discover collections
            </Link>
          </div>
        </div>
      </section>

      {/* Featured collections */}
      <section id="collections" className="section scroll-mt-16">
        <div className="container-page">
          <SectionHeading eyebrow="Shop by category" title="Featured collections" />
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:mt-12 lg:grid-cols-4 lg:gap-x-5">
            {categories.map((c) => (
              <Link key={c.slug} href={`/categories/${c.slug}`} className="group block">
                <div className="media-portrait">
                  <Image
                    src={c.image}
                    alt={c.alt}
                    fill
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="group-hover:scale-[1.03]"
                  />
                </div>
                {c.eyebrow && <p className="type-eyebrow mt-4">{c.eyebrow}</p>}
                <p className="type-title mt-1">{c.name}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* New arrivals: product-focused grid */}
      <section id="new-arrivals" className="section hairline-t scroll-mt-16">
        <div className="container-page">
          <SectionHeading
            eyebrow="Just in"
            title="New arrivals"
            href="/#new-arrivals"
            linkLabel="View all"
          />
        </div>
        <div className="container-page mt-8 md:mt-12">
          <div className="product-grid hairline">
            {newArrivals.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Editorial stories: alternating large images */}
      <section className="grid md:grid-cols-2">
        {stories.map((s) => (
          <article key={s.title} className="relative aspect-[4/5] overflow-hidden bg-surface md:aspect-[3/4]">
            <Image
              src={s.image}
              alt={s.alt}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-[var(--spacing-gutter)] pb-10 text-canvas">
              <p className="type-eyebrow mb-3 !text-canvas/80">{s.eyebrow}</p>
              <h2 className="type-title">{s.title}</h2>
              <p className="mt-3 max-w-sm text-body !text-canvas/85">{s.body}</p>
              <Link href="#" className="btn btn-inverse mt-6">
                {s.cta}
              </Link>
            </div>
          </article>
        ))}
      </section>

      {/* Services */}
      <section className="section">
        <div className="container-page">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {services.map((s) => (
              <li key={s.title} className="hairline-t pt-5">
                <p className="type-ui">{s.title}</p>
                <p className="mt-2 text-label text-ink-soft">{s.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Newsletter (visual placeholder, not wired to a backend) */}
      <section className="hairline-t bg-surface">
        <div className="container-prose section text-center">
          <p className="type-eyebrow mb-3">Newsletter</p>
          <h2 className="type-title">Be first to see new collections</h2>
          <form action="#" className="mx-auto mt-8 flex max-w-md flex-col gap-4 sm:flex-row sm:items-end">
            <label className="sr-only" htmlFor="newsletter-email">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              placeholder="Email address"
              className="field flex-1 text-left"
            />
            <button type="submit" className="btn btn-primary">
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
