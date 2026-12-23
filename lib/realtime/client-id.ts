export const CLIENT_ID_HEADER = "x-realtime-client-id";

/**
 * Identifies this browser tab. It goes out with every API call and socket, so
 * the server can skip the tab that made a change and has already applied it.
 */
export const realtimeClientId = crypto.randomUUID();
