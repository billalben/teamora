/** The headers of the current fake request. Its cookie decides who is signed in. */
export const session = {
  headers: new Headers(),
  /** Cookies set by the last procedures, as the browser would store them. */
  cookies: new Map<string, string>(),
};
