import { expect, it, vi } from "vitest";
import { createDb } from "./index.js";

it("keeps running when the database drops an idle connection", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const { $client } = createDb("postgres://localhost/unused");
  // Without a listener, Node ends the whole process on this event.
  expect(() => $client.emit("error", new Error("gone"))).not.toThrow();
  expect(log).toHaveBeenCalledOnce();
});
