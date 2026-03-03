import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "./auth";
import { getDb, workspaces, eq } from "@cronkit/db";

interface AuthResult {
  userId: string;
  workspaceId: string;
}

export async function requireAuth(): Promise<AuthResult | NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized", code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }

  const userId = (session.user as { id?: string }).id;
  if (!userId) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized", code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }

  const db = getDb();
  let workspace = await db.query.workspaces.findFirst({
    where: eq(workspaces.userId, userId),
  });

  if (!workspace) {
    const [created] = await db
      .insert(workspaces)
      .values({
        userId,
        name: "Default Workspace",
      })
      .returning();
    workspace = created;
  }

  if (!workspace) {
    return NextResponse.json(
      { status: "fail", message: "Failed to create workspace", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }

  return { userId, workspaceId: workspace.id };
}

export function isAuthError(result: AuthResult | NextResponse): result is NextResponse {
  return result instanceof NextResponse;
}
