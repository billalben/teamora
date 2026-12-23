/** Fixed caps that keep a public deployment from being abused. */
export const LIMITS = {
  workspacesPerUser: 20,
  membersPerWorkspace: 100,
  channelsPerWorkspace: 50,
  uploadsPerGuest: 5,
  activeGuests: 500,
} as const;
