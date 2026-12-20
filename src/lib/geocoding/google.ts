import { z } from "zod";

const coordinatesSchema = z.object({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
});

export const addressSuggestionSchema = z.object({
  addressLine1: z.string(),
  addressLine2: z.string(),
  city: z.string(),
  state: z.string(),
  postalCode: z.string(),
});

export type AddressSuggestion = z.infer<typeof addressSuggestionSchema>;

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readString(value: unknown, key: string) {
  const field = asRecord(value)?.[key];
  return typeof field === "string" ? field : "";
}

export function parseCoordinates(value: unknown) {
  const parsed = coordinatesSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export function normalizeGoogleAddress(
  value: unknown,
): AddressSuggestion | null {
  const response = asRecord(value);
  if (!response || !Array.isArray(response.results)) {
    return null;
  }

  const results = response.results
    .map(asRecord)
    .filter((result): result is Record<string, unknown> => result !== null);

  for (const result of results) {
    const camelComponents = result.addressComponents;
    const snakeComponents = result.address_components;
    const rawComponents = Array.isArray(camelComponents)
      ? camelComponents
      : Array.isArray(snakeComponents)
        ? snakeComponents
        : [];
    const components = rawComponents
      .map(asRecord)
      .filter(
        (component): component is Record<string, unknown> => component !== null,
      );
    const component = (...types: string[]) => {
      for (const type of types) {
        const match = components.find((item) => {
          const itemTypes = Array.isArray(item.types)
            ? item.types.filter(
                (itemType): itemType is string => typeof itemType === "string",
              )
            : [];
          return itemTypes.includes(type);
        });
        if (match) {
          return (
            readString(match, "longText") || readString(match, "long_name")
          );
        }
      }
      return "";
    };
    const addressLine1 = [
      component("subpremise"),
      component("premise"),
      component("street_number"),
      component("route"),
    ]
      .filter(Boolean)
      .join(" ");
    const addressLine2 = component(
      "neighborhood",
      "sublocality_level_1",
      "sublocality",
    );
    const city = component(
      "locality",
      "postal_town",
      "administrative_area_level_2",
    );
    const providerPostalCode = component("postal_code");
    const suggestion = {
      addressLine1,
      addressLine2,
      city,
      state: component("administrative_area_level_1"),
      postalCode: /^\d{6}$/.test(providerPostalCode) ? providerPostalCode : "",
    };

    if (Object.values(suggestion).some(Boolean)) {
      return suggestion;
    }
  }

  for (const result of results) {
    const formattedAddress = (
      readString(result, "formattedAddress") ||
      readString(result, "formatted_address")
    ).trim();
    if (formattedAddress && formattedAddress.length <= 200) {
      return {
        addressLine1: formattedAddress,
        addressLine2: "",
        city: "",
        state: "",
        postalCode: "",
      };
    }
  }

  return null;
}
