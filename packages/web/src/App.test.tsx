import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { useAdmin } from "./adminStore";
import { adminText } from "./adminText";
import { text } from "./content";
import { useLang } from "./store";

const { km, en } = text;

const wedding = {
  id: 1,
  slug: "sok-dara",
  groomKm: "សុខ",
  groomEn: "Sok",
  brideKm: "ដារា",
  brideEn: "Dara",
  startsAt: "2027-06-12T10:00:00.000Z",
  venueKm: "ភ្នំពេញ",
  venueEn: "Phnom Penh",
  mapUrl: "",
  contact: "012",
};
const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

let rsvpStatus = 201;

beforeEach(() => {
  useLang.setState({ lang: "km" });
  useAdmin.getState().logout();
  window.history.pushState({}, "", "/w/sok-dara");
  rsvpStatus = 201;
  vi.spyOn(globalThis, "fetch").mockImplementation((url) => {
    if (String(url).endsWith("/rsvp")) return json({}, rsvpStatus);
    if (String(url).endsWith("/rsvps"))
      return json([
        {
          id: 1,
          name: "Chan",
          attending: true,
          guestCount: 3,
          message: "",
        },
      ]);
    if (String(url) === "/api/admin/weddings") return json([wedding]);
    return json(wedding);
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function open() {
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole("button", { name: `🎀${km.open}` }));
  return user;
}

describe("language toggle", () => {
  it("defaults to Khmer, switches and persists", async () => {
    const user = await open();
    screen.getByRole("heading", { name: km.rsvp });
    await user.click(screen.getByRole("button", { name: km.switchTo }));
    screen.getByRole("heading", { name: en.rsvp });
    expect(screen.queryByText(km.welcome)).toBeNull();
    expect(localStorage.getItem("lang")).toContain('"en"');
  });
});

describe("RSVP form", () => {
  it.each([
    [201, "status", km.success],
    [500, "alert", km.error],
  ])("on %i shows a %s message", async (status, role, message) => {
    rsvpStatus = status;
    const user = await open();
    await user.type(screen.getByLabelText(km.name), "Sok");
    await user.click(screen.getByRole("button", { name: km.send }));
    expect((await screen.findByRole(role)).textContent).toBe(message);
    const [url, init] = vi.mocked(fetch).mock.lastCall ?? [];
    expect(url).toBe("/api/weddings/sok-dara/rsvp");
    expect(JSON.parse(String(init?.body))).toEqual({
      name: "Sok",
      attending: true,
      guestCount: 1,
      message: "",
    });
  });
});

describe("music", () => {
  it("only plays after the guest presses play", async () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue();
    const user = await open();
    expect(play).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: km.play }));
    expect(play).toHaveBeenCalledOnce();
  });
});

describe("admin dashboard", () => {
  it("signs in, lists weddings and shows RSVPs", async () => {
    window.history.pushState({}, "", "/admin");
    useLang.setState({ lang: "en" });
    const user = userEvent.setup();
    render(<App />);
    const t = adminText.en;
    await user.type(screen.getByLabelText(t.password), "secret");
    await user.click(screen.getByRole("button", { name: t.signIn }));
    await screen.findByRole("heading", { name: "Sok & Dara" });
    await user.click(screen.getByRole("button", { name: t.replies }));
    await screen.findByText("Chan");
    screen.getByText(`${t.totalGuests}: 03`);
  });

  it("saves an edited wedding in Cambodia time", async () => {
    window.history.pushState({}, "", "/admin");
    useLang.setState({ lang: "en" });
    useAdmin.setState({ token: "secret" });
    const user = userEvent.setup();
    render(<App />);
    const t = adminText.en;
    await user.click(await screen.findByRole("button", { name: t.edit }));
    await user.click(screen.getByRole("button", { name: t.save }));
    await screen.findByRole("button", { name: t.create });
    const put = vi
      .mocked(fetch)
      .mock.calls.find(([, init]) => init?.method === "PUT");
    expect(put?.[0]).toBe("/api/admin/weddings/1");
    expect(JSON.parse(String(put?.[1]?.body)).startsAt).toBe(
      "2027-06-12T17:00:00+07:00",
    );
  });

  it("deletes a wedding only after confirming", async () => {
    window.history.pushState({}, "", "/admin");
    useLang.setState({ lang: "en" });
    useAdmin.setState({ token: "secret" });
    const user = userEvent.setup();
    render(<App />);
    const t = adminText.en;
    await user.click(await screen.findByRole("button", { name: t.edit }));
    await user.click(screen.getByRole("button", { name: t.remove }));
    const deletes = () =>
      vi
        .mocked(fetch)
        .mock.calls.filter(([, init]) => init?.method === "DELETE");
    expect(deletes()).toHaveLength(0);
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await user.click(screen.getByRole("button", { name: t.yesRemove }));
    await screen.findByRole("button", { name: t.create });
    expect(deletes()[0]?.[0]).toBe("/api/admin/weddings/1");
    expect(screen.queryByRole("heading", { name: "Sok & Dara" })).toBeNull();
  });
});
