import baseUserEvent from "@testing-library/user-event";

/**
 * Tests only: `userEvent` with no `setTimeout` between keystrokes. The library's default
 * (`delay: 0`) yields to the event loop once per character, which is most of what a typing
 * test costs under load. Each call gets a fresh session, like the library's direct API.
 */
function fresh() {
  return baseUserEvent.setup({ delay: null });
}

type Session = ReturnType<typeof fresh>;

export const userEvent = {
  setup: fresh,
  click: (...args: Parameters<Session["click"]>) => fresh().click(...args),
  clear: (...args: Parameters<Session["clear"]>) => fresh().clear(...args),
  type: (...args: Parameters<Session["type"]>) => fresh().type(...args),
  upload: (...args: Parameters<Session["upload"]>) => fresh().upload(...args),
};
