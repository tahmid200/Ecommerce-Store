// Static storefront content (not database-backed). Images are Unsplash photos
// (https://unsplash.com/license). Products, categories and stock live in Postgres.

const unsplash = (id: string, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const hero = {
  eyebrow: "Winter 2026",
  title: "The Quiet Season",
  body: "Tailored outerwear and considered essentials, cut for the colder months.",
  image: unsplash("1539109136881-3be0616acf4b", 2000),
  alt: "Model in a pale blue wool coat standing in a historic city square",
};

export const stories = [
  {
    eyebrow: "The Edit",
    title: "Colour, Considered",
    body: "A palette of saturated tones, worn in clean, confident silhouettes.",
    cta: "Explore the edit",
    image: unsplash("1515886657613-9f3515b0c78f", 1400),
    alt: "Woman in a mustard yellow tracksuit standing against a pale blue sky",
  },
  {
    eyebrow: "Occasion",
    title: "Evening, Redefined",
    body: "Dresses and tailoring made for the long night ahead.",
    cta: "Shop evening",
    image: unsplash("1572804013309-59a88b7e92f1", 1400),
    alt: "Smiling woman in a red floral dress against a warm orange backdrop",
  },
];

export const services = [
  { title: "Complimentary shipping", body: "On all orders over $250." },
  { title: "Free returns", body: "Within 30 days of delivery." },
  { title: "Gift wrapping", body: "Presented in our signature box." },
  { title: "Client service", body: "Available seven days a week." },
];

export const navLinks = [
  { href: "#new-arrivals", label: "New" },
  { href: "#collections", label: "Women" },
  { href: "#collections", label: "Men" },
  { href: "#collections", label: "Bags" },
  { href: "#collections", label: "Shoes" },
];

export const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
