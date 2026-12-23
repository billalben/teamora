import { z } from "zod";
import { currentUserSchema, publicUserSchema } from "./user";

export const workspaceRoleSchema = z.enum(["owner", "admin", "member"]);

export type WorkspaceRole = z.infer<typeof workspaceRoleSchema>;

/** Owners and admins manage channels, members and invitations. */
export function isWorkspaceAdmin(role?: WorkspaceRole | null) {
  return role === "owner" || role === "admin";
}

/** Roles that can be granted. Ownership is only given to the creator. */
export const assignableRoleSchema = z.enum(["admin", "member"]);

export type AssignableRole = z.infer<typeof assignableRoleSchema>;

export const workspaceMemberSchema = currentUserSchema.extend({ role: workspaceRoleSchema });

export type WorkspaceMember = z.infer<typeof workspaceMemberSchema>;

export const inviteMemberSchema = z.object({
  email: z.email("Please enter a valid email address."),
  role: assignableRoleSchema,
});

export type InviteMemberSchemaType = z.infer<typeof inviteMemberSchema>;

export const pendingInvitationSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: workspaceRoleSchema,
  expiresAt: z.date(),
});

export const workspaceActivitySchema = z.object({
  id: z.string(),
  type: z.enum(["MEMBER_JOINED", "MEMBER_LEFT", "MEMBER_REMOVED"]),
  createdAt: z.date(),
  actor: publicUserSchema.nullable(),
  target: publicUserSchema,
});

export type WorkspaceActivity = z.infer<typeof workspaceActivitySchema>;
