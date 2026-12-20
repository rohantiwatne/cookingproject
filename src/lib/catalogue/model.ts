import type { CatalogueDietaryType, Database } from "@/types/database";

type CatalogueMealRow = Database["public"]["Tables"]["catalogue_meals"]["Row"];
type CatalogueSubcategoryRow =
  Database["public"]["Tables"]["catalogue_subcategories"]["Row"];
type CatalogueDishRow = Database["public"]["Tables"]["catalogue_dishes"]["Row"];
type CatalogueMealDishRow =
  Database["public"]["Tables"]["catalogue_meal_dishes"]["Row"];
type CatalogueExtraRow =
  Database["public"]["Tables"]["catalogue_extras"]["Row"];

export type DietaryType = CatalogueDietaryType;
export type DietaryFilter = "all" | DietaryType;

export type CatalogueSubcategory = CatalogueSubcategoryRow & {
  dishes: CatalogueDishRow[];
};

export type CatalogueMeal = CatalogueMealRow & {
  subcategories: CatalogueSubcategory[];
  extras: CatalogueExtraRow[];
};

export function assembleCatalogue(
  meals: CatalogueMealRow[],
  subcategories: CatalogueSubcategoryRow[],
  dishes: CatalogueDishRow[],
  mappings: CatalogueMealDishRow[],
  extras: CatalogueExtraRow[],
): CatalogueMeal[] {
  const dishesById = new Map(dishes.map((dish) => [dish.id, dish]));
  const dishesBySubcategory = new Map<string, Map<string, CatalogueDishRow>>();

  for (const mapping of mappings) {
    const dish = dishesById.get(mapping.dish_id);
    if (!dish) continue;

    const categoryDishes =
      dishesBySubcategory.get(mapping.subcategory_id) ?? new Map();
    categoryDishes.set(dish.id, dish);
    dishesBySubcategory.set(mapping.subcategory_id, categoryDishes);
  }

  return meals.map((meal) => ({
    ...meal,
    subcategories: subcategories
      .filter((subcategory) => subcategory.meal_id === meal.id)
      .sort((left, right) => left.sort_order - right.sort_order)
      .map((subcategory) => ({
        ...subcategory,
        dishes: [
          ...(dishesBySubcategory.get(subcategory.id)?.values() ?? []),
        ].sort((left, right) => left.name.localeCompare(right.name)),
      })),
    extras: extras
      .filter((extra) => extra.meal_id === meal.id)
      .sort((left, right) => left.name.localeCompare(right.name)),
  }));
}

export function filterCatalogueDishes(
  meal: CatalogueMeal,
  dietaryFilter: DietaryFilter,
  subcategoryId: string,
) {
  return meal.subcategories
    .filter(
      (subcategory) =>
        subcategoryId === "all" || subcategory.id === subcategoryId,
    )
    .flatMap((subcategory) =>
      subcategory.dishes
        .filter(
          (dish) =>
            dietaryFilter === "all" || dish.dietary_type === dietaryFilter,
        )
        .map((dish) => ({ ...dish, subcategoryName: subcategory.name })),
    );
}
