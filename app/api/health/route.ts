import { NextResponse } from "next/server";
import { checkStorageHealth } from "@/lib/storage";

export async function GET() {
  const storage = checkStorageHealth();
  return NextResponse.json(
    {
      ok: storage.ok,
      service: "veriledger",
      storageBackend: storage.backend,
      timestamp: new Date().toISOString(),
    },
    { status: storage.ok ? 200 : 503 }
  );
}
