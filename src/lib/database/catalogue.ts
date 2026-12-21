import type { SupabaseClient } from "@supabase/supabase-js";
import { assembleCatalogue } from "@/lib/catalogue/model";
import type { Database } from "@/types/database";

type CatalogueClient = SupabaseClient<Database>;

export async function listFoodCatalogue(supabase: CatalogueClient) {
  const [
    mealsResult,
    subcategoriesResult,
    dishesResult,
    mappingsResult,
    extrasResult,
  ] = await Promise.all([
    supabase
      .from("catalogue_meals")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("catalogue_subcategories")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase.from("catalogue_dishes").select("*").order("name"),
    supabase.from("catalogue_meal_dishes").select("*"),
    supabase.from("catalogue_extras").select("*").order("name"),
  ]);

  if (mealsResult.error) {
    throw new Error("Unable to load catalogue meals.", {
      cause: mealsResult.error,
    });
  }
  if (subcategoriesResult.error) {
    throw new Error("Unable to load catalogue categories.", {
      cause: subcategoriesResult.error,
    });
  }
  if (dishesResult.error) {
    throw new Error("Unable to load catalogue dishes.", {
      cause: dishesResult.error,
    });
  }
  if (mappingsResult.error) {
    throw new Error("Unable to load catalogue meal mappings.", {
      cause: mappingsResult.error,
    });
  }
  if (extrasResult.error) {
    throw new Error("Unable to load catalogue extras.", {
      cause: extrasResult.error,
    });
  }

  return assembleCatalogue(
    mealsResult.data,
    subcategoriesResult.data,
    dishesResult.data,
    mappingsResult.data,
    extrasResult.data,
  );
}
