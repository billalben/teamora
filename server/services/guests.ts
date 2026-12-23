import { GUEST_LIFETIME_MS } from "@/lib/guest";
import { prisma } from "@/server/prisma";
import { deleteFiles } from "@/server/services/attachments";

/** Enough to keep up: every new demo removes more than it adds. */
const CLEANUP_BATCH_SIZE = 20;

const expiredBefore = () => new Date(Date.now() - GUEST_LIFETIME_MS);

export function countActiveGuests() {
  return prisma.user.count({ where: { isAnonymous: true, createdAt: { gte: expiredBefore() } } });
}

/** Deletes the workspaces these guests own and every file in them. The accounts themselves stay. */
export async function deleteGuestWorkspaces(guestIds: string[]) {
  const ownedByGuests = { members: { some: { userId: { in: guestIds }, role: "owner" } } };

  const attachments = await prisma.attachment.findMany({
    where: { OR: [{ uploaderId: { in: guestIds } }, { message: { channel: { workspace: ownedByGuests } } }] },
    select: { key: true },
  });

  await prisma.organization.deleteMany({ where: ownedByGuests });
  await deleteFiles(attachments);
}

export async function deleteExpiredGuests() {
  const guests = await prisma.user.findMany({
    where: { isAnonymous: true, createdAt: { lt: expiredBefore() } },
    select: { id: true },
    orderBy: { createdAt: "asc" },
    take: CLEANUP_BATCH_SIZE,
  });

  if (guests.length === 0) return;

  const guestIds = guests.map(({ id }) => id);

  await deleteGuestWorkspaces(guestIds);
  await prisma.user.deleteMany({ where: { id: { in: guestIds }, isAnonymous: true } });
}
