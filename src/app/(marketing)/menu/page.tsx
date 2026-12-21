import type { Metadata } from "next";
import { FoodCatalogueBrowser } from "@/components/catalogue/food-catalogue-browser";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { listFoodCatalogue } from "@/lib/database/catalogue";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Food catalogue",
  description:
    "Browse RasoiGo's Pune home-cooking catalogue by meal, dietary preference, and dish.",
};

export default async function FoodCataloguePage() {
  const supabase = await createClient();
  const catalogue = await listFoodCatalogue(supabase);

  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-20">
          <p className="text-accent text-xs font-bold tracking-[0.18em] uppercase">
            Pune home-cooking catalogue
          </p>
          <h1 className="mt-4 max-w-3xl font-serif text-5xl leading-tight text-balance sm:text-6xl">
            Choose the dishes that feel like home.
          </h1>
          <p className="text-muted-foreground mt-5 max-w-2xl text-lg leading-relaxed">
            Browse dishes by meal and dietary preference, then select individual
            dishes. Optional accompaniments and beverages are listed separately.
          </p>
          <FoodCatalogueBrowser meals={catalogue} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
