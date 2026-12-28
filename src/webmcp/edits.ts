// Set while a shopping tool writes to the cart, so the timer can tell tool edits from page edits.
export const edits = { tool: false };

export function asTool<T>(write: () => T) {
  edits.tool = true;
  try {
    return write();
  } finally {
    edits.tool = false;
  }
}
