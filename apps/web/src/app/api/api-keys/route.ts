import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { randomBytes } from "crypto";
import { hash } from "bcrypt";
import { getDb, workspaceApiKeys, eq } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";

const createKeySchema = z.object({
  name: z.string().min(1).max(255),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "fail", message: "Invalid JSON body", code: "VALIDATION_ERROR" },
      { status: 400 },
    );
  }

  const parsed = createKeySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        status: "fail",
        message: "Validation failed",
        code: "VALIDATION_ERROR",
        errors: parsed.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 422 },
    );
  }

  const rawKey = `ck_live_${randomBytes(16).toString("hex")}`;
  const prefix = rawKey.slice(0, 8);
  const keyHash = await hash(rawKey, 10);

  const db = getDb();
  const [created] = await db
    .insert(workspaceApiKeys)
    .values({
      workspaceId: auth.workspaceId,
      name: parsed.data.name,
      keyPrefix: prefix,
      keyHash,
    })
    .returning();

  return NextResponse.json(
    {
      status: "success",
      data: {
        id: created!.id,
        name: created!.name,
        key: rawKey,
        prefix,
        createdAt: created!.createdAt,
      },
    },
    { status: 201 },
  );
}

export async function GET(): Promise<NextResponse> {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const db = getDb();
  const keys = await db.query.workspaceApiKeys.findMany({
    where: eq(workspaceApiKeys.workspaceId, auth.workspaceId),
    columns: {
      id: true,
      name: true,
      keyPrefix: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ status: "success", data: keys });
}
