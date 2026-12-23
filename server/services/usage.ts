import "server-only";

import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { init, Users } from "@kinde/management-api-js";
import { prisma } from "@/server/prisma";
import { getDefaultOrgCode } from "@/server/services/default-org";

/**
 * Number of workspaces (Kinde organizations) the user currently belongs to.
 * The hidden Kinde default organization is excluded.
 *
 * Uses the Management API so the count is always fresh (token claims are only
 * re-minted on login). Falls back to the current token's org claims if the API
 * call fails, so the workspace cap is never silently skipped.
 */
export async function countUserWorkspaces(userId: string): Promise<number> {
  const defaultOrgCode = await getDefaultOrgCode();

  try {
    init();

    const { users } = await Users.getUsers({ userId, expand: "organizations" });
    const organizationCodes = users?.[0]?.organizations;

    if (organizationCodes) {
      return organizationCodes.filter((code) => code !== defaultOrgCode).length;
    }
  } catch (error) {
    console.error("[usage] failed to count user workspaces via the management API", error);
  }

  try {
    const { getUserOrganizations } = getKindeServerSession();
    const organizations = await getUserOrganizations();

    return (organizations?.orgs ?? []).map((org) => org.code).filter((code) => code !== defaultOrgCode).length;
  } catch (error) {
    console.error("[usage] failed to count user workspaces from the session", error);
    return 0;
  }
}

/** Number of channels that exist in a workspace. */
export async function countWorkspaceChannels(workspaceId: string): Promise<number> {
  return prisma.channel.count({ where: { workspaceId } });
}
