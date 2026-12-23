import { generateCatchUp, generateCompose, generateThreadSummary } from "./ai";
import { deleteUpload } from "./attachment";
import {
  createChannel,
  deleteChannel,
  getChannel,
  getChannelAudience,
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
  listPinnedMessages,
  listThreadReplies,
  pinMessage,
  restoreMessage,
  toggleMessageReaction,
  updateMessage,
} from "./message";
import { createRealtimeToken } from "./realtime";
import { searchMessages } from "./search";
import { listChannelUnread, listMentions, markChannelRead, markMentionsRead } from "./unread";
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
    audience: getChannelAudience,
    unread: {
      list: listChannelUnread,
      markRead: markChannelRead,
    },
  },
  mention: {
    list: listMentions,
    markRead: markMentionsRead,
  },
  message: {
    create: createMessage,
    list: listMessages,
    update: updateMessage,
    delete: deleteMessage,
    restore: restoreMessage,
    search: searchMessages,
    pin: {
      list: listPinnedMessages,
      set: pinMessage,
    },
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
    channel: {
      catchUp: {
        generate: generateCatchUp,
      },
    },
    thread: {
      summary: {
        generate: generateThreadSummary,
      },
    },
  },
};
