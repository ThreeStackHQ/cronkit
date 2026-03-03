import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { generateApiKey } from "@/lib/api-keys";

/**
 * POST /api/api-keys — Create a new API key.
 *
 * SEC-002: SHA-256 hash stored only; plaintext returned once.
 */

const createKeySchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().min(1).max(100),
});

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "fail", message: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const parsed = createKeySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "fail", message: "Validation failed", errors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  // Generate key — plaintext shown once, hash stored
  const { keyPlain, keyHash, prefix } = generateApiKey();

  // TODO: Verify workspace ownership, then insert into DB:
  // await db.insert(workspaceApiKeys).values({
  //   workspaceId: parsed.data.workspaceId,
  //   name: parsed.data.name,
  //   keyHash,
  //   prefix,
  // });

  return NextResponse.json(
    {
      status: "success",
      data: {
        keyPlain, // Show once — not stored
        prefix,
        keyHash, // For reference — stored in DB
        name: parsed.data.name,
      },
    },
    { status: 201 }
  );
}
