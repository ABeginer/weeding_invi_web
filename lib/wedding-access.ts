export type WeddingAccessLevel = "owner" | "editor" | "viewer";

/** Pure access resolver dùng chung cho runtime và unit tests. */
export function resolveWeddingAccessLevel(params: {
  weddingOwnerId: string;
  userId: string;
  emailVerified?: boolean;
  collaboratorRole?: string | null;
  opsRole?: string | null;
}): WeddingAccessLevel | null {
  if (params.weddingOwnerId === params.userId) return "owner";
  if (params.emailVerified !== true) return null;
  if (params.collaboratorRole === "editor") return "editor";
  if (params.collaboratorRole === "viewer") return "viewer";
  if (params.opsRole === "admin") return "editor";
  return null;
}

export function canWriteWedding(role: WeddingAccessLevel | null): boolean {
  return role === "owner" || role === "editor";
}
