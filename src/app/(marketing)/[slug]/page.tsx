import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, MapPin } from "lucide-react";
import { CustomerLoginForm } from "@/components/auth/customer-login-form";
import { CustomerRegistrationForm } from "@/components/auth/customer-registration-form";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

const pages = {
  "how-it-works": {
    title: "A good cook. In your own kitchen.",
    eyebrow: "How it works",
    description:
      "You choose what you want cooked and when. Your cook comes to your home, prepares meals with your groceries, and leaves your kitchen ready for the next day.",
    points: [
      "Tell us about your household and routine",
      "Choose a cook and a schedule that suits you",
      "Keep groceries and ingredients in your hands",
      "Your cook prepares food at home",
    ],
  },
  services: {
    title: "Cooking help that fits real life.",
    eyebrow: "Our services",
    description:
      "From everyday meals to planned meal prep, get cooking support in the place it matters most: your own kitchen.",
    points: [
      "Everyday home cooking",
      "Meal preparation for the week",
      "Occasion and gathering support",
      "One-time or recurring arrangements",
    ],
  },
  pricing: {
    title: "Clear plans, shaped around your home.",
    eyebrow: "Pricing",
    description:
      "Your needs and schedule are unique. Tell us what you have in mind and we’ll help you understand the available options before you decide.",
    points: [
      "Discuss your schedule and household needs",
      "Understand the service scope up front",
      "You provide the groceries",
      "No commitment before you know the details",
    ],
  },
  about: {
    title: "A little more ease around the table.",
    eyebrow: "About RasoiGo",
    description:
      "RasoiGo is being built to help households connect with professional cooks who prepare meals at home, using the ingredients the household chooses.",
    points: [
      "Home cooking, not food delivery",
      "Designed for households and cooks",
      "Starting with Pune, Maharashtra",
      "Built with care for everyday routines",
    ],
  },
  contact: {
    title: "Let’s talk about your kitchen.",
    eyebrow: "Contact",
    description:
      "We’re shaping RasoiGo for Pune households and cooks. Reach out to share what would make home cooking work better for you.",
    points: [
      "Households exploring a cook",
      "Cooks interested in joining",
      "Questions about how it works",
      "Ideas for bringing RasoiGo to your area",
    ],
  },
  "become-a-cook": {
    title: "Your skills belong at the heart of a home.",
    eyebrow: "For cooks",
    description:
      "Meet households looking for a skilled cook in their own kitchen. Share your experience and the kind of work that suits you.",
    points: [
      "Work in a household’s own kitchen",
      "Bring your cooking experience to the table",
      "Explore managed or independent opportunities",
      "Start with a conversation about your availability",
    ],
  },
  login: {
    title: "Welcome back to RasoiGo.",
    eyebrow: "Login",
    description: "Sign in to continue to your RasoiGo customer account.",
    points: [
      "Use the email and password from your customer registration",
      "Your account details are stored securely",
      "Booking features are still being built",
    ],
  },
  register: {
    title: "Let’s find what works for your home.",
    eyebrow: "Get started",
    description:
      "Create a RasoiGo customer account to get started. Phone and home details can be added later.",
    points: [
      "Create an account with your name and email",
      "Groceries stay in your hands",
      "RasoiGo is starting in Pune",
    ],
  },
} satisfies Record<
  string,
  { title: string; eyebrow: string; description: string; points: string[] }
>;

type MarketingSlug = keyof typeof pages;

export async function generateStaticParams() {
  return Object.keys(pages).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = pages[slug as MarketingSlug];
  return page ? { title: page.eyebrow, description: page.description } : {};
}

export default async function MarketingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = pages[slug as MarketingSlug];
  if (!page) notFound();

  if (slug === "register") {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto min-h-[65vh] max-w-7xl px-5 py-12 md:px-8 md:py-20">
          <CustomerRegistrationForm />
        </main>
        <SiteFooter />
      </>
    );
  }

  if (slug === "login") {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto min-h-[65vh] max-w-7xl px-5 py-12 md:px-8 md:py-20">
          <CustomerLoginForm />
        </main>
        <SiteFooter />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[65vh] max-w-7xl px-5 py-16 md:px-8 md:py-24">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-accent inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] uppercase">
              <MapPin size={15} aria-hidden="true" /> {page.eyebrow} · Pune
            </p>
            <h1 className="mt-5 max-w-3xl font-serif text-5xl leading-[1.08] text-balance sm:text-6xl">
              {page.title}
            </h1>
            <p className="text-muted-foreground mt-6 max-w-2xl text-lg leading-relaxed">
              {page.description}
            </p>
            <Link
              href="/contact"
              className="bg-primary text-primary-foreground mt-8 inline-flex items-center gap-2 rounded-full px-6 py-4 font-bold"
            >
              {slug === "become-a-cook" ? "Get in touch" : "Talk to us"}{" "}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="border-border bg-card rounded-[2rem] border p-7 sm:p-10">
            <p className="text-primary text-sm font-bold">
              The RasoiGo difference
            </p>
            <ul className="mt-6 flex flex-col gap-5">
              {page.points.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 leading-relaxed"
                >
                  <span className="bg-muted text-primary mt-0.5 grid size-6 shrink-0 place-items-center rounded-full">
                    <Check size={14} aria-hidden="true" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
