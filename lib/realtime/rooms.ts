/** The Durable Object binding, in the form it takes in URLs. */
export const REALTIME_PARTY = "chat";

const WORKSPACE_PREFIX = "workspace-";

/** Presence, and changes to the workspace, its members and its channels. */
export const workspaceRoom = (workspaceId: string) => `${WORKSPACE_PREFIX}${workspaceId}`;

/** Messages, thread replies and reactions in one channel. */
export const channelRoom = (channelId: string) => `channel-${channelId}`;

export const isWorkspaceRoom = (room: string) => room.startsWith(WORKSPACE_PREFIX);
