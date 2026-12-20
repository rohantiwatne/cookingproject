import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarDays, LogOut } from "lucide-react";
import { signOutCustomer } from "@/app/actions/customer-sign-out";
import { FoodCatalogueBrowser } from "@/components/catalogue/food-catalogue-browser";
import { listFoodCatalogue } from "@/lib/database/catalogue";
import { requireCustomerSession } from "@/lib/supabase/customer-session";

export const metadata: Metadata = {
  title: "Menu | RasoiGo",
  description:
    "Choose dishes and optional extras for your RasoiGo home-cooking booking.",
};

export default async function CustomerMenuPage() {
  const { supabase } = await requireCustomerSession();
  const meals = await listFoodCatalogue(supabase);

  return (
    <main className="bg-background min-h-screen">
      <header className="border-border bg-card sticky top-0 z-30 border-b">
        <div className="mx-auto grid min-h-[68px] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:min-h-[76px] sm:px-7">
          <Link
            href="/customer/dashboard"
            aria-label="Back to customer dashboard"
            className="focus-visible:outline-primary text-muted-foreground hover:bg-muted hover:text-foreground justify-self-start rounded-full p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <ArrowLeft size={23} aria-hidden="true" />
          </Link>
          <h1 className="text-center text-xl font-bold sm:text-2xl">Menu</h1>
          <div className="flex items-center justify-self-end">
            <Link
              href="/customer/bookings"
              aria-label="View bookings"
              className="focus-visible:outline-primary text-muted-foreground hover:bg-muted hover:text-foreground rounded-full p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <CalendarDays size={20} aria-hidden="true" />
            </Link>
            <form action={signOutCustomer}>
              <button
                type="submit"
                aria-label="Sign out"
                className="focus-visible:outline-primary text-muted-foreground hover:bg-muted hover:text-foreground rounded-full p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <LogOut size={20} aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <FoodCatalogueBrowser meals={meals} bookingActions />
    </main>
  );
}
