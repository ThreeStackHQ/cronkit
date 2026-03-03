import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getDb, workspaceApiKeys, eq, and } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
): Promise<NextResponse> {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const db = getDb();

  const existing = await db.query.workspaceApiKeys.findFirst({
    where: and(
      eq(workspaceApiKeys.id, params.id),
      eq(workspaceApiKeys.workspaceId, auth.workspaceId),
    ),
  });

  if (!existing) {
    return NextResponse.json(
      { status: "fail", message: "API key not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  await db
    .delete(workspaceApiKeys)
    .where(
      and(
        eq(workspaceApiKeys.id, params.id),
        eq(workspaceApiKeys.workspaceId, auth.workspaceId),
      ),
    );

  return new NextResponse(null, { status: 204 });
}
