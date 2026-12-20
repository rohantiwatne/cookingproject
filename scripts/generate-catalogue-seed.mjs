import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = path.join(root, "docs", "rasoigo-food-catalogue-pune.json");
const outputPath = path.join(root, "supabase", "catalogue", "seed.sql");
const expectedDietaryTypes = ["vegetarian", "egg", "non_vegetarian"];
const expectedMeals = ["breakfast", "lunch", "dinner", "high_tea"];

function assertCatalogue(catalogue) {
  if (
    !Array.isArray(catalogue.meals) ||
    catalogue.meals.length !== expectedMeals.length ||
    !Array.isArray(catalogue.dietary_types) ||
    [...catalogue.dietary_types].sort().join(",") !==
      [...expectedDietaryTypes].sort().join(",")
  ) {
    throw new Error("Catalogue meals or dietary types are invalid.");
  }

  const mealIds = new Set();
  const canonicalDishes = new Map();
  for (const [mealIndex, meal] of catalogue.meals.entries()) {
    if (
      meal.id !== expectedMeals[mealIndex] ||
      typeof meal.name !== "string" ||
      !Array.isArray(meal.subcategories) ||
      !Array.isArray(meal.accompaniments_and_beverages)
    ) {
      throw new Error(`Catalogue meal at index ${mealIndex} is invalid.`);
    }
    mealIds.add(meal.id);

    for (const subcategory of meal.subcategories) {
      if (
        typeof subcategory.name !== "string" ||
        !Array.isArray(subcategory.items)
      ) {
        throw new Error(`Invalid subcategory in ${meal.name}.`);
      }

      for (const item of subcategory.items) {
        if (
          typeof item.name !== "string" ||
          item.item_type !== "dish" ||
          !expectedDietaryTypes.includes(item.dietary_type)
        ) {
          throw new Error(`Invalid dish in ${meal.name}/${subcategory.name}.`);
        }

        const key = item.name.trim().toLocaleLowerCase("en");
        const existingType = canonicalDishes.get(key);
        if (existingType && existingType !== item.dietary_type) {
          throw new Error(
            `Dish "${item.name}" has inconsistent dietary classifications.`,
          );
        }
        canonicalDishes.set(key, item.dietary_type);
      }
    }

    if (
      meal.accompaniments_and_beverages.some(
        (extra) => typeof extra !== "string" || extra.trim().length === 0,
      )
    ) {
      throw new Error(`Invalid optional extra in ${meal.name}.`);
    }
  }

  if (mealIds.size !== expectedMeals.length) {
    throw new Error("Catalogue must define each meal exactly once.");
  }

  return canonicalDishes.size;
}

const catalogue = JSON.parse(await readFile(sourcePath, "utf8"));
const uniqueDishCount = assertCatalogue(catalogue);
const serializedCatalogue = JSON.stringify(catalogue, null, 2);
let dollarQuote = "$catalogue$";
let suffix = 0;
while (serializedCatalogue.includes(dollarQuote)) {
  suffix += 1;
  dollarQuote = `$catalogue_${suffix}$`;
}

const sql = [
  "-- Generated from docs/rasoigo-food-catalogue-pune.json; do not edit.",
  `select public.sync_food_catalogue(${dollarQuote}${serializedCatalogue}${dollarQuote}::jsonb);`,
  "",
].join("\n");

await writeFile(outputPath, sql);
console.log(
  `Generated catalogue seed with ${uniqueDishCount} canonical dishes from ${sourcePath}.`,
);
