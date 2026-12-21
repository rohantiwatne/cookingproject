import { describe, expect, it } from "vitest";
import {
  assembleCatalogue,
  filterCatalogueDishes,
  type CatalogueMeal,
} from "@/lib/catalogue/model";

const meals = [
  {
    id: "breakfast",
    name: "Breakfast",
    sort_order: 1,
    is_active: true,
  },
  { id: "lunch", name: "Lunch", sort_order: 2, is_active: true },
];

const subcategories = [
  {
    id: "breakfast-category",
    meal_id: "breakfast",
    name: "Quick & healthy",
    sort_order: 1,
    is_active: true,
  },
  {
    id: "lunch-category",
    meal_id: "lunch",
    name: "Egg dishes",
    sort_order: 1,
    is_active: true,
  },
];

const dishes = [
  {
    id: "poha",
    name: "Kanda Poha",
    normalized_name: "kanda poha",
    dietary_type: "vegetarian" as const,
    is_active: true,
  },
  {
    id: "egg-bhurji",
    name: "Egg Bhurji",
    normalized_name: "egg bhurji",
    dietary_type: "egg" as const,
    is_active: true,
  },
  {
    id: "chicken-curry",
    name: "Chicken Curry",
    normalized_name: "chicken curry",
    dietary_type: "non_vegetarian" as const,
    is_active: true,
  },
];

const mappings = [
  {
    subcategory_id: "breakfast-category",
    dish_id: "poha",
    is_active: true,
  },
  {
    subcategory_id: "breakfast-category",
    dish_id: "egg-bhurji",
    is_active: true,
  },
  {
    subcategory_id: "lunch-category",
    dish_id: "egg-bhurji",
    is_active: true,
  },
  {
    subcategory_id: "lunch-category",
    dish_id: "chicken-curry",
    is_active: true,
  },
];

const catalogue: CatalogueMeal[] = assembleCatalogue(
  meals,
  subcategories,
  dishes,
  mappings,
  [],
);

describe("catalogue model", () => {
  it("filters dishes by dietary classification without treating egg as vegetarian", () => {
    const breakfast = catalogue[0];
    expect(
      filterCatalogueDishes(breakfast, "vegetarian", "all").map(
        (dish) => dish.name,
      ),
    ).toEqual(["Kanda Poha"]);
    expect(
      filterCatalogueDishes(breakfast, "egg", "all").map((dish) => dish.name),
    ).toEqual(["Egg Bhurji"]);
    expect(filterCatalogueDishes(breakfast, "non_vegetarian", "all")).toEqual(
      [],
    );
    expect(filterCatalogueDishes(breakfast, "all", "all")).toHaveLength(2);
  });

  it("filters subcategories and reuses a canonical dish across meal mappings", () => {
    const lunch = catalogue[1];
    expect(
      filterCatalogueDishes(lunch, "all", "lunch-category").map(
        (dish) => dish.name,
      ),
    ).toEqual(["Chicken Curry", "Egg Bhurji"]);

    const breakfastEgg = catalogue[0].subcategories[0].dishes.find(
      (dish) => dish.id === "egg-bhurji",
    );
    const lunchEgg = lunch.subcategories[0].dishes.find(
      (dish) => dish.id === "egg-bhurji",
    );
    expect(breakfastEgg).toBe(lunchEgg);
  });
});
