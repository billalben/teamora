import { generateCompose, generateThreadSummary } from "./ai";
import { deleteUpload } from "./attachment";
import {
  createChannel,
  deleteChannel,
  getChannel,
  leaveChannel,
  listChannelMembers,
  listChannels,
  updateChannel,
  updateChannelMembers,
} from "./channel";
import { startDemo } from "./demo";
import { acceptInvitation, cancelInvitation, createInvitation, listInvitations } from "./invitation";
import { leaveWorkspace, listActivity, listMembers, removeMember, updateMemberRole } from "./member";
import {
  createMessage,
  deleteMessage,
  listMessages,
  listThreadReplies,
  restoreMessage,
  toggleMessageReaction,
  updateMessage,
} from "./message";
import { createRealtimeToken } from "./realtime";
import { createWorkspace, deleteWorkspace, listWorkspaces, updateWorkspace } from "./workspace";

export const router = {
  demo: {
    start: startDemo,
  },
  workspace: {
    list: listWorkspaces,
    create: createWorkspace,
    update: updateWorkspace,
    delete: deleteWorkspace,
    member: {
      list: listMembers,
      updateRole: updateMemberRole,
      remove: removeMember,
      leave: leaveWorkspace,
      activity: listActivity,
    },
    invitation: {
      list: listInvitations,
      create: createInvitation,
      cancel: cancelInvitation,
      accept: acceptInvitation,
    },
  },
  channel: {
    list: listChannels,
    create: createChannel,
    get: getChannel,
    update: updateChannel,
    delete: deleteChannel,
    member: {
      list: listChannelMembers,
      update: updateChannelMembers,
    },
    leave: leaveChannel,
  },
  message: {
    create: createMessage,
    list: listMessages,
    update: updateMessage,
    delete: deleteMessage,
    restore: restoreMessage,
    thread: {
      list: listThreadReplies,
    },
    reaction: {
      toggle: toggleMessageReaction,
    },
  },
  realtime: {
    token: createRealtimeToken,
  },
  attachment: {
    deleteUpload,
  },
  ai: {
    compose: {
      generate: generateCompose,
    },
    thread: {
      summary: {
        generate: generateThreadSummary,
      },
    },
  },
};
