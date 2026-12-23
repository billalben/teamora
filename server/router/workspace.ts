import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { workspaceRoleSchema } from "@/schemas/member";
import { updateWorkspaceSchema, workspaceIdSchema, workspaceSchema, workspaceSummarySchema } from "@/schemas/workspace";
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
import { workspaceRoom } from "@/lib/realtime/rooms";
import { deleteFiles } from "@/server/services/attachments";
import { withAuthErrors } from "@/server/services/auth-errors";
import { disconnectFromChannels, notifyRoom } from "@/server/services/realtime";

export const listWorkspaces = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(readSecurityMiddleware)
  .route({ method: "GET", path: "/workspaces", summary: "List Workspaces", tags: ["Workspace"] })
  .output(z.array(workspaceSummarySchema))
  .handler(async ({ context }) => {
    const memberships = await prisma.member.findMany({
      where: { userId: context.user.id },
      select: { role: true, organization: { select: { id: true, name: true } } },
      orderBy: [{ organization: { name: "asc" } }, { organizationId: "asc" }],
    });

    return memberships.map(({ role, organization }) => ({
      id: organization.id,
      name: organization.name,
      role: workspaceRoleSchema.parse(role),
    }));
  });

export const createWorkspace = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({ method: "POST", path: "/workspaces", summary: "Create Workspace", tags: ["Workspace"] })
  .input(workspaceSchema)
  .output(z.object({ id: z.string(), name: z.string() }))
  .handler(async ({ input }) => {
    const requestHeaders = await headers();
    const workspace = await withAuthErrors(() =>
      // The slug is required but never shown, so it only needs to be unique.
      auth.api.createOrganization({ body: { name: input.name, slug: randomUUID() }, headers: requestHeaders })
    );

    return { id: workspace.id, name: workspace.name };
  });

export const updateWorkspace = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({ method: "PUT", path: "/workspaces/:workspaceId", summary: "Rename Workspace", tags: ["Workspace"] })
  .input(updateWorkspaceSchema)
  .use(requiredWorkspaceAdminMiddleware)
  .output(z.void())
  .handler(async ({ context, input }) => {
    await prisma.organization.update({ where: { id: context.workspace.id }, data: { name: input.name } });

    await notifyRoom(workspaceRoom(context.workspace.id), { event: { type: "workspace:updated" } });
  });

export const deleteWorkspace = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({ method: "DELETE", path: "/workspaces/:workspaceId", summary: "Delete Workspace", tags: ["Workspace"] })
  .input(workspaceIdSchema)
  .use(requiredWorkspaceMiddleware)
  .output(z.void())
  .handler(async ({ context, errors }) => {
    if (context.membership.role !== "owner") {
      throw errors.FORBIDDEN({ message: "Only the workspace owner can delete it." });
    }

    const { id: workspaceId } = context.workspace;
    const [channels, attachments] = await Promise.all([
      prisma.channel.findMany({ where: { workspaceId }, select: { id: true } }),
      prisma.attachment.findMany({ where: { message: { channel: { workspaceId } } }, select: { key: true } }),
    ]);

    // Members, invitations, channels, messages and activity cascade.
    await prisma.organization.delete({ where: { id: workspaceId } });

    await Promise.all([
      notifyRoom(workspaceRoom(workspaceId), { event: { type: "workspace:deleted" }, disconnect: "everyone" }),
      disconnectFromChannels(channels, "everyone"),
      deleteFiles(attachments),
    ]);
  });
