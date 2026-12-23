import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { z } from "zod";
import { requiredAuthMiddleware } from "@/server/middlewares/auth";
import { base } from "@/server/middlewares/base";
import { getPlanLimits } from "@/server/services/plans";
import { countUserWorkspaces, countWorkspaceChannels } from "@/server/services/usage";

export const getPlan = base
  .use(requiredAuthMiddleware)
  .route({
    method: "GET",
    path: "/plan",
    summary: "Get Plan",
    description: "Get the current plan, its limits, and the caller's usage.",
    tags: ["Plan"],
  })
  .input(z.void())
  .output(
    z.object({
      planKey: z.string(),
      limits: z.object({
        maxWorkspaces: z.number().nullable(),
        maxChannels: z.number().nullable(),
      }),
      usage: z.object({
        workspaces: z.number(),
        channels: z.number(),
      }),
    })
  )
  .handler(async ({ context }) => {
    const { getOrganization } = getKindeServerSession();
    const organization = await getOrganization();

    const [limits, workspaces, channels] = await Promise.all([
      getPlanLimits(),
      countUserWorkspaces(context.user.id),
      organization?.orgCode ? countWorkspaceChannels(organization.orgCode) : Promise.resolve(0),
    ]);

    return {
      planKey: limits.planKey,
      limits: {
        maxWorkspaces: limits.maxWorkspaces,
        maxChannels: limits.maxChannels,
      },
      usage: {
        workspaces,
        channels,
      },
    };
  });
