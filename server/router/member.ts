import { headers } from "next/headers";
import { z } from "zod";
import {
  assignableRoleSchema,
  workspaceActivitySchema,
  workspaceMemberSchema,
  workspaceRoleSchema,
} from "@/schemas/member";
import { workspaceIdSchema } from "@/schemas/workspace";
import { auth } from "@/server/auth";
import { requiredAuthMiddleware } from "@/server/middlewares/auth";
import { base } from "@/server/middlewares/base";
import {
  heavyWriteSecurityMiddleware,
  readSecurityMiddleware,
  standardSecurityMiddleware,
} from "@/server/middlewares/security";
import { requiredWorkspaceAdminMiddleware, requiredWorkspaceMiddleware } from "@/server/middlewares/workspace";
import { prisma } from "@/server/prisma";
import { withAuthErrors } from "@/server/services/auth-errors";

const memberInputSchema = workspaceIdSchema.extend({ userId: z.string().min(1) });
const publicUserSelect = { id: true, name: true, image: true } as const;

function findMemberId(workspaceId: string, userId: string) {
  return prisma.member.findUnique({
    where: { organizationId_userId: { organizationId: workspaceId, userId } },
    select: { id: true },
  });
}

export const listMembers = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(readSecurityMiddleware)
  .route({ method: "GET", path: "/workspaces/:workspaceId/members", summary: "List Members", tags: ["Member"] })
  .input(workspaceIdSchema)
  .use(requiredWorkspaceMiddleware)
  .output(z.array(workspaceMemberSchema))
  .handler(async ({ context }) => {
    const members = await prisma.member.findMany({
      where: { organizationId: context.workspace.id },
      select: { role: true, user: { select: { ...publicUserSelect, email: true } } },
      orderBy: [{ user: { name: "asc" } }, { userId: "asc" }],
    });

    return members.map(({ role, user }) => ({ ...user, role: workspaceRoleSchema.parse(role) }));
  });

export const removeMember = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({
    method: "DELETE",
    path: "/workspaces/:workspaceId/members/:userId",
    summary: "Remove Member",
    tags: ["Member"],
  })
  .input(memberInputSchema)
  .use(requiredWorkspaceAdminMiddleware)
  .output(z.void())
  .handler(async ({ context, input, errors }) => {
    if (input.userId === context.user.id) {
      throw errors.BAD_REQUEST({ message: "Use “Leave workspace” to remove yourself." });
    }

    const member = await findMemberId(context.workspace.id, input.userId);

    if (!member) {
      throw errors.NOT_FOUND({ message: "This person is not a member of the workspace." });
    }

    const requestHeaders = await headers();
    await withAuthErrors(() =>
      auth.api.removeMember({
        body: { memberIdOrEmail: member.id, organizationId: context.workspace.id },
        headers: requestHeaders,
      })
    );

    await prisma.workspaceActivity.create({
      data: {
        type: "MEMBER_REMOVED",
        workspaceId: context.workspace.id,
        actorId: context.user.id,
        targetId: input.userId,
      },
    });
  });

export const updateMemberRole = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({
    method: "PUT",
    path: "/workspaces/:workspaceId/members/:userId/role",
    summary: "Change Member Role",
    tags: ["Member"],
  })
  .input(memberInputSchema.extend({ role: assignableRoleSchema }))
  .use(requiredWorkspaceAdminMiddleware)
  .output(z.void())
  .handler(async ({ context, input, errors }) => {
    const member = await findMemberId(context.workspace.id, input.userId);

    if (!member) {
      throw errors.NOT_FOUND({ message: "This person is not a member of the workspace." });
    }

    const requestHeaders = await headers();
    await withAuthErrors(() =>
      auth.api.updateMemberRole({
        body: { memberId: member.id, role: input.role, organizationId: context.workspace.id },
        headers: requestHeaders,
      })
    );
  });

export const leaveWorkspace = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({ method: "POST", path: "/workspaces/:workspaceId/leave", summary: "Leave Workspace", tags: ["Member"] })
  .input(workspaceIdSchema)
  .use(requiredWorkspaceMiddleware)
  .output(z.void())
  .handler(async ({ context }) => {
    const requestHeaders = await headers();
    await withAuthErrors(() =>
      auth.api.leaveOrganization({ body: { organizationId: context.workspace.id }, headers: requestHeaders })
    );

    await prisma.workspaceActivity.create({
      data: { type: "MEMBER_LEFT", workspaceId: context.workspace.id, targetId: context.user.id },
    });
  });

export const listActivity = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(readSecurityMiddleware)
  .route({
    method: "GET",
    path: "/workspaces/:workspaceId/activity",
    summary: "List Workspace Activity",
    tags: ["Member"],
  })
  .input(workspaceIdSchema)
  .use(requiredWorkspaceMiddleware)
  .output(z.array(workspaceActivitySchema))
  .handler(({ context }) =>
    prisma.workspaceActivity.findMany({
      where: { workspaceId: context.workspace.id },
      select: {
        id: true,
        type: true,
        createdAt: true,
        actor: { select: publicUserSelect },
        target: { select: publicUserSelect },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    })
  );
