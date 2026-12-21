import Image from "next/image";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  Clock3,
  CookingPot,
  MapPin,
  Soup,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

const serviceOptions = [
  {
    title: "Everyday cooking",
    detail: "Fresh meals, made in your kitchen.",
    icon: CookingPot,
  },
  {
    title: "Meal prep",
    detail: "A little planning for a calmer week.",
    icon: Soup,
  },
  {
    title: "Special occasions",
    detail: "A helping hand when the table gets full.",
    icon: Sparkles,
  },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-7xl gap-10 px-5 pt-10 pb-16 md:px-8 md:pt-16 md:pb-24 lg:grid-cols-[1fr_0.95fr] lg:items-center lg:gap-16">
          <div className="flex flex-col items-start">
            <div className="border-border bg-card text-primary mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold">
              <MapPin size={16} aria-hidden="true" /> Thoughtfully starting in
              Pune
            </div>
            <p className="text-accent mb-3 text-xs font-bold tracking-[0.2em] uppercase">
              Your home. Your kitchen. Your cook.
            </p>
            <h1
              aria-label="Good food feels closer to home."
              className="text-foreground max-w-2xl font-serif text-5xl leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-7xl"
            >
              Good food feels{" "}
              <span className="text-primary italic">closer</span> to home.
            </h1>
            <p className="text-muted-foreground mt-6 max-w-lg text-lg leading-relaxed text-pretty">
              Find a professional cook for your own kitchen. You bring the
              ingredients; they bring the skill, care, and a little more room in
              your day.
            </p>
            <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/register"
                className="bg-primary text-on-primary inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 font-bold transition-transform hover:-translate-y-0.5"
              >
                Find a cook <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link
                href="/how-it-works"
                className="border-border bg-card hover:bg-muted inline-flex items-center justify-center gap-2 rounded-full border px-7 py-4 font-bold transition-colors"
              >
                See how it works <ArrowDownRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <div className="border-border text-muted-foreground mt-9 flex items-center gap-3 border-t pt-5 text-sm">
              <span className="bg-muted text-primary grid size-9 place-items-center rounded-full">
                <Check size={17} aria-hidden="true" />
              </span>
              Groceries stay yours. The cooking happens at home.
            </div>
          </div>

          <div className="bg-muted relative min-h-[390px] overflow-hidden rounded-[2rem] sm:min-h-[500px]">
            <Image
              src="https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1400&q=85"
              alt="A bright, welcoming home kitchen ready for cooking"
              fill
              priority
              unoptimized
              sizes="(max-width: 1024px) 100vw, 48vw"
              className="object-cover"
            />
            <div className="from-foreground/55 absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
            <div className="bg-background/90 border-background/40 absolute inset-x-5 bottom-5 rounded-2xl border p-5 backdrop-blur-sm sm:inset-x-7 sm:bottom-7 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
                    A better kind of help
                  </p>
                  <p className="mt-2 max-w-sm font-serif text-2xl leading-snug sm:text-3xl">
                    Your kitchen, your ingredients, a cook who feels right.
                  </p>
                </div>
                <span className="bg-primary text-on-primary grid size-11 shrink-0 place-items-center rounded-full">
                  <CookingPot size={20} aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          className="border-border bg-card border-y"
          aria-labelledby="difference-heading"
        >
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 md:grid-cols-3 md:gap-12 md:px-8 md:py-12">
            <div className="md:col-span-1">
              <p className="text-accent text-xs font-bold tracking-[0.18em] uppercase">
                A simple difference
              </p>
              <h2
                id="difference-heading"
                aria-label="Not delivery. Home cooking."
                className="mt-2 font-serif text-3xl leading-tight"
              >
                Not delivery.{" "}
                <span className="text-primary italic">Home cooking.</span>
              </h2>
            </div>
            <p className="text-muted-foreground text-base leading-relaxed">
              Your cook comes to you and prepares food in your own kitchen. You
              choose the ingredients and the routine that works for your
              household.
            </p>
            <div className="flex items-start gap-3 text-sm leading-relaxed font-semibold">
              <span className="bg-muted text-primary grid size-9 shrink-0 place-items-center rounded-full">
                <Check size={17} aria-hidden="true" />
              </span>
              No food delivery, restaurant meals, or grocery markups. Just a
              cook in your home.
            </div>
          </div>
        </section>

        <section
          className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-24"
          aria-labelledby="services-heading"
        >
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-accent text-xs font-bold tracking-[0.18em] uppercase">
                A little help, your way
              </p>
              <h2
                id="services-heading"
                className="mt-3 max-w-xl font-serif text-4xl leading-tight text-balance md:text-5xl"
              >
                Make space for the parts of home you love.
              </h2>
            </div>
            <Link
              href="/services"
              className="text-primary inline-flex items-center gap-2 text-sm font-bold hover:underline"
            >
              Explore services <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {serviceOptions.map(({ title, detail, icon: Icon }) => (
              <article
                key={title}
                className="border-border bg-card rounded-3xl border p-6 transition-transform hover:-translate-y-1 sm:p-8"
              >
                <span className="bg-muted text-primary grid size-12 place-items-center rounded-2xl">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <h3 className="mt-7 text-xl font-bold">{title}</h3>
                <p className="text-muted-foreground mt-2 leading-relaxed">
                  {detail}
                </p>
                <Link
                  href="/register"
                  className="text-primary mt-6 inline-flex items-center gap-2 text-sm font-bold"
                >
                  Learn more <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-16 md:px-8 md:pb-24">
          <div className="bg-primary text-on-primary flex flex-col justify-between gap-8 overflow-hidden rounded-[2rem] p-7 sm:p-10 lg:flex-row lg:items-center lg:p-14">
            <div className="max-w-2xl">
              <p className="text-on-primary-subtle text-xs font-bold tracking-[0.18em] uppercase">
                For cooks who care about their craft
              </p>
              <h2 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">
                Bring your love of cooking into someone&apos;s home.
              </h2>
              <p className="text-on-primary-soft mt-4 max-w-xl leading-relaxed">
                Meet households looking for a skilled cook. Start by telling us
                a little about yourself.
              </p>
            </div>
            <Link
              href="/become-a-cook"
              className="bg-background text-foreground inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-6 py-4 font-bold transition-transform hover:-translate-y-0.5"
            >
              Cook with RasoiGo <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="border-border bg-muted/60 border-t">
          <div className="text-muted-foreground mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-sm sm:flex-row sm:items-center sm:justify-between md:px-8">
            <span className="inline-flex items-center gap-2">
              <Clock3 size={16} aria-hidden="true" /> Set a routine that works
              for you
            </span>
            <span className="inline-flex items-center gap-2">
              <UsersRound size={16} aria-hidden="true" /> Managed and
              independent cook options
            </span>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
