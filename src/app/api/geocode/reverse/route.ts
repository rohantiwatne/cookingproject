import { createClient } from "@/lib/supabase/server";
import {
  normalizeGoogleAddress,
  parseCoordinates,
} from "@/lib/geocoding/google";

export async function POST(request: Request) {
  const supabase = await createClient();
  let claimsResult;

  try {
    claimsResult = await supabase.auth.getClaims();
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof Error && error.name === "AuthRetryableFetchError")
    ) {
      return Response.json(
        { error: "We couldn't verify your sign-in. Try again shortly." },
        { status: 503 },
      );
    }
    throw error;
  }

  if (claimsResult.error) {
    const authUnavailable =
      claimsResult.error instanceof TypeError ||
      claimsResult.error.name === "AuthRetryableFetchError";
    return Response.json(
      {
        error: authUnavailable
          ? "We couldn't verify your sign-in. Try again shortly."
          : "Sign in to use location lookup.",
      },
      { status: authUnavailable ? 503 : 401 },
    );
  }
  if (!claimsResult.data || typeof claimsResult.data.claims?.sub !== "string") {
    return Response.json(
      { error: "Sign in to use location lookup." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError) {
      return Response.json(
        { error: "Provide valid latitude and longitude coordinates." },
        { status: 400 },
      );
    }
    throw error;
  }

  const coordinates = parseCoordinates(body);
  if (!coordinates) {
    return Response.json(
      { error: "Provide valid latitude and longitude coordinates." },
      { status: 400 },
    );
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Location lookup isn't configured right now." },
      { status: 503 },
    );
  }

  const geocodeUrl = new URL(
    "https://geocode.googleapis.com/v4/geocode/location",
  );
  geocodeUrl.searchParams.set(
    "location.latitude",
    String(coordinates.latitude),
  );
  geocodeUrl.searchParams.set(
    "location.longitude",
    String(coordinates.longitude),
  );
  geocodeUrl.searchParams.set("languageCode", "en");
  geocodeUrl.searchParams.set("regionCode", "IN");

  let providerResponse: Response;
  try {
    providerResponse = await fetch(geocodeUrl, {
      cache: "no-store",
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "results.addressComponents,results.formattedAddress",
      },
      signal: AbortSignal.timeout(8_000),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      return Response.json(
        { error: "Location lookup is temporarily unavailable." },
        { status: 502 },
      );
    }
    if (error instanceof Error && error.name === "TimeoutError") {
      return Response.json(
        { error: "Location lookup took too long. Please try again." },
        { status: 504 },
      );
    }
    throw error;
  }

  if (!providerResponse.ok) {
    return Response.json(
      { error: "Location lookup is temporarily unavailable." },
      { status: 502 },
    );
  }

  let providerData: unknown;
  try {
    providerData = await providerResponse.json();
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError) {
      return Response.json(
        { error: "Location lookup returned an invalid response." },
        { status: 502 },
      );
    }
    throw error;
  }

  const suggestion = normalizeGoogleAddress(providerData);
  if (!suggestion) {
    const noResults =
      typeof providerData === "object" &&
      providerData !== null &&
      "results" in providerData &&
      Array.isArray(providerData.results) &&
      providerData.results.length === 0;
    return Response.json(
      {
        error: noResults
          ? "Google Maps found no address for this location. Check location accuracy or enter it manually."
          : "Google Maps returned address details we couldn't use. Enter the address manually.",
      },
      { status: noResults ? 404 : 502 },
    );
  }

  return Response.json(
    { data: suggestion },
    { headers: { "Cache-Control": "no-store" } },
  );
}
