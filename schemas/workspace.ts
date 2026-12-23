import { z } from "zod";
import { workspaceRoleSchema } from "./member";

export const workspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "The workspace name must be at least 2 characters.")
    .max(32, "Workspace name must be at most 32 characters."),
});

export type WorkspaceSchemaType = z.infer<typeof workspaceSchema>;

export const workspaceIdSchema = z.object({ workspaceId: z.string().min(1) });

export const updateWorkspaceSchema = workspaceIdSchema.extend(workspaceSchema.shape);

export const workspaceSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  role: workspaceRoleSchema,
});
