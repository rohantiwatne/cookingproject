import { listServiceAreas } from "@/lib/database/service-areas";

export async function GET() {
  try {
    const serviceAreas = await listServiceAreas();
    return Response.json({ data: serviceAreas });
  } catch {
    return Response.json(
      { error: "Service areas are temporarily unavailable." },
      { status: 503 },
    );
  }
}
