import { isWorkspaceAdmin, workspaceRoleSchema } from "@/schemas/member";
import type { CurrentUser } from "@/schemas/user";
import { prisma } from "@/server/prisma";
import { base } from "./base";

const workspaceBase = base.$context<{ user: CurrentUser }>();

async function findMembership(workspaceId: string, userId: string) {
  const membership = await prisma.member.findUnique({
    where: { organizationId_userId: { organizationId: workspaceId, userId } },
    select: { id: true, role: true, organization: { select: { id: true, name: true } } },
  });

  if (!membership) return null;

  return {
    workspace: membership.organization,
    membership: { id: membership.id, role: workspaceRoleSchema.parse(membership.role) },
  };
}

/** Requires the user to belong to the workspace named in the input. */
export const requiredWorkspaceMiddleware = workspaceBase.middleware(
  async ({ context, next, errors }, input: { workspaceId: string }) => {
    const access = await findMembership(input.workspaceId, context.user.id);

    if (!access) {
      throw errors.NOT_FOUND({ message: "This workspace doesn't exist or you don't have access to it." });
    }

    return next({ context: access });
  }
);

/** Requires the user to be an owner or admin of the workspace named in the input. */
export const requiredWorkspaceAdminMiddleware = workspaceBase.middleware(
  async ({ context, next, errors }, input: { workspaceId: string }) => {
    const access = await findMembership(input.workspaceId, context.user.id);

    if (!access) {
      throw errors.NOT_FOUND({ message: "This workspace doesn't exist or you don't have access to it." });
    }

    if (!isWorkspaceAdmin(access.membership.role)) {
      throw errors.FORBIDDEN({ message: "Only workspace admins can perform this action." });
    }

    return next({ context: access });
  }
);
