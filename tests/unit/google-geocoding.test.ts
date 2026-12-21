import { describe, expect, it } from "vitest";
import {
  normalizeGoogleAddress,
  parseCoordinates,
} from "@/lib/geocoding/google";

describe("parseCoordinates", () => {
  it("accepts valid coordinates, including valid boundaries", () => {
    expect(parseCoordinates({ latitude: 18.5204, longitude: 73.8567 })).toEqual(
      { latitude: 18.5204, longitude: 73.8567 },
    );
    expect(parseCoordinates({ latitude: -90, longitude: 180 })).toEqual({
      latitude: -90,
      longitude: 180,
    });
  });

  it("rejects malformed and out-of-range coordinates", () => {
    expect(parseCoordinates({ latitude: "north", longitude: 73.8567 })).toBe(
      null,
    );
    expect(parseCoordinates({ latitude: 91, longitude: 73.8567 })).toBe(null);
    expect(parseCoordinates({ latitude: 18.5, longitude: -181 })).toBe(null);
  });
});

describe("normalizeGoogleAddress", () => {
  it("maps Google address components to editable address form fields", () => {
    expect(
      normalizeGoogleAddress({
        results: [
          {
            addressComponents: [
              { longText: "12", types: ["street_number"] },
              { longText: "FC Road", types: ["route"] },
              { longText: "Shivajinagar", types: ["neighborhood"] },
              {
                longText: "Pune District",
                types: ["administrative_area_level_2"],
              },
              { longText: "Pune", types: ["locality", "political"] },
              {
                longText: "Maharashtra",
                types: ["administrative_area_level_1", "political"],
              },
              { longText: "411005", types: ["postal_code"] },
            ],
          },
        ],
      }),
    ).toEqual({
      addressLine1: "12 FC Road",
      addressLine2: "Shivajinagar",
      city: "Pune",
      state: "Maharashtra",
      postalCode: "411005",
    });
  });

  it("leaves a missing or non-Indian PIN code blank for manual completion", () => {
    expect(
      normalizeGoogleAddress({
        results: [
          {
            addressComponents: [
              { longText: "Main Street", types: ["route"] },
              { longText: "Pune", types: ["locality"] },
              {
                longText: "Maharashtra",
                types: ["administrative_area_level_1"],
              },
              { longText: "411 005", types: ["postal_code"] },
            ],
          },
        ],
      }),
    ).toEqual({
      addressLine1: "Main Street",
      addressLine2: "",
      city: "Pune",
      state: "Maharashtra",
      postalCode: "",
    });
  });

  it("returns no suggestion when Google has no usable address", () => {
    expect(normalizeGoogleAddress({ results: [] })).toBeNull();
    expect(normalizeGoogleAddress({ error: "No result" })).toBeNull();
  });

  it("uses a short formatted address when structured components are absent", () => {
    expect(
      normalizeGoogleAddress({
        results: [{ formattedAddress: "Flat 4, Main Road, Pune" }],
      }),
    ).toEqual({
      addressLine1: "Flat 4, Main Road, Pune",
      addressLine2: "",
      city: "",
      state: "",
      postalCode: "",
    });
  });

  it("uses a later candidate when the first has no usable address", () => {
    expect(
      normalizeGoogleAddress({
        results: [
          { addressComponents: [] },
          {
            addressComponents: [
              { longText: "Main Road", types: ["route"] },
              { longText: "Pune", types: ["locality"] },
            ],
          },
        ],
      }),
    ).toEqual({
      addressLine1: "Main Road",
      addressLine2: "",
      city: "Pune",
      state: "",
      postalCode: "",
    });
  });

  it("supports the legacy Google response field names", () => {
    expect(
      normalizeGoogleAddress({
        results: [
          {
            formatted_address: "12 FC Road, Pune, Maharashtra 411005",
            address_components: [
              { long_name: "12", types: ["street_number"] },
              { long_name: "FC Road", types: ["route"] },
              { long_name: "Pune", types: ["locality"] },
              {
                long_name: "Maharashtra",
                types: ["administrative_area_level_1"],
              },
              { long_name: "411005", types: ["postal_code"] },
            ],
          },
        ],
      }),
    ).toEqual({
      addressLine1: "12 FC Road",
      addressLine2: "",
      city: "Pune",
      state: "Maharashtra",
      postalCode: "411005",
    });
  });

  it("keeps usable fields when a response contains malformed components", () => {
    expect(
      normalizeGoogleAddress({
        results: [
          {
            addressComponents: [
              null,
              { longText: "Unknown", types: "invalid" },
              { longText: "Pune", types: ["locality"] },
            ],
          },
        ],
      }),
    ).toEqual({
      addressLine1: "",
      addressLine2: "",
      city: "Pune",
      state: "",
      postalCode: "",
    });
  });
});
