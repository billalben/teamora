import { headers } from "next/headers";
import { z } from "zod";
import { inviteMemberSchema, pendingInvitationSchema, workspaceRoleSchema } from "@/schemas/member";
import { workspaceIdSchema } from "@/schemas/workspace";
import { auth } from "@/server/auth";
import { requiredAuthMiddleware } from "@/server/middlewares/auth";
import { base } from "@/server/middlewares/base";
import {
  heavyWriteSecurityMiddleware,
  readSecurityMiddleware,
  standardSecurityMiddleware,
} from "@/server/middlewares/security";
import { requiredWorkspaceAdminMiddleware } from "@/server/middlewares/workspace";
import { prisma } from "@/server/prisma";
import { workspaceRoom } from "@/lib/realtime/rooms";
import { withAuthErrors } from "@/server/services/auth-errors";
import { notifyRoom } from "@/server/services/realtime";

export const listInvitations = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(readSecurityMiddleware)
  .route({
    method: "GET",
    path: "/workspaces/:workspaceId/invitations",
    summary: "List Pending Invitations",
    description: "Invitation IDs grant access, so only workspace admins can list them.",
    tags: ["Invitation"],
  })
  .input(workspaceIdSchema)
  .use(requiredWorkspaceAdminMiddleware)
  .output(z.array(pendingInvitationSchema))
  .handler(async ({ context }) => {
    const invitations = await prisma.invitation.findMany({
      where: { organizationId: context.workspace.id, status: "pending", expiresAt: { gt: new Date() } },
      select: { id: true, email: true, role: true, expiresAt: true },
      orderBy: { createdAt: "desc" },
    });

    return invitations.map(({ role, ...invitation }) => ({
      ...invitation,
      role: workspaceRoleSchema.parse(role ?? "member"),
    }));
  });

export const createInvitation = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({
    method: "POST",
    path: "/workspaces/:workspaceId/invitations",
    summary: "Invite Member",
    description: "Creates an invitation. No email is sent; the caller shares the link.",
    tags: ["Invitation"],
  })
  .input(workspaceIdSchema.extend(inviteMemberSchema.shape))
  .use(requiredWorkspaceAdminMiddleware)
  .output(z.object({ id: z.string() }))
  .handler(async ({ context, input }) => {
    const requestHeaders = await headers();
    const invitation = await withAuthErrors(() =>
      auth.api.createInvitation({
        body: { email: input.email, role: input.role, organizationId: context.workspace.id },
        headers: requestHeaders,
      })
    );

    return { id: invitation.id };
  });

export const cancelInvitation = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({
    method: "DELETE",
    path: "/workspaces/:workspaceId/invitations/:invitationId",
    summary: "Cancel Invitation",
    tags: ["Invitation"],
  })
  .input(workspaceIdSchema.extend({ invitationId: z.string().min(1) }))
  .use(requiredWorkspaceAdminMiddleware)
  .output(z.void())
  .handler(async ({ context, input }) => {
    await prisma.invitation.updateMany({
      where: { id: input.invitationId, organizationId: context.workspace.id, status: "pending" },
      data: { status: "canceled" },
    });
  });

export const acceptInvitation = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({
    method: "POST",
    path: "/invitations/:invitationId/accept",
    summary: "Accept Invitation",
    description: "Joins the workspace. The signed-in email must match the invited one.",
    tags: ["Invitation"],
  })
  .input(z.object({ invitationId: z.string().min(1) }))
  .output(z.object({ workspaceId: z.string() }))
  .handler(async ({ context, input }) => {
    const requestHeaders = await headers();
    const result = await withAuthErrors(() =>
      auth.api.acceptInvitation({ body: { invitationId: input.invitationId }, headers: requestHeaders })
    );

    const workspaceId = result.invitation.organizationId;

    await prisma.workspaceActivity.create({
      data: { type: "MEMBER_JOINED", workspaceId, targetId: context.user.id },
    });

    await notifyRoom(workspaceRoom(workspaceId), {
      event: { type: "members:changed", payload: { userId: context.user.id } },
    });

    return { workspaceId };
  });
