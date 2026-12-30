import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { useAdmin } from "./adminStore";
import { adminText } from "./adminText";
import { calendarFile } from "./calendar";
import { text } from "./content";
import { useLang, type Wedding } from "./store";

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
  groomParentsKm: "លោក ក\nលោកស្រី ខ",
  groomParentsEn: "Mr. K\nMrs. Kh",
  brideParentsKm: "",
  brideParentsEn: "",
  programme: [
    {
      at: "2027-06-11T09:30:00.000Z",
      km: "សូត្រមន្ត",
      en: "Monks' blessing",
      icon: "bowl",
    },
    {
      at: "2027-06-12T00:15:00.000Z",
      km: "ហែជំនូន",
      en: "Procession",
      icon: "fruit",
    },
  ],
  photos: [
    { id: "p1", kind: "groom" },
    { id: "p9", kind: "qr" },
    ...[2, 3, 4, 5, 6, 7, 8].map((id) => ({ id: `p${id}`, kind: "gallery" })),
  ],
};
const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

let rsvpStatus = 201;
let page: object = wedding;

// jsdom has no media playback or modal dialogs.
const play = vi.fn(async () => {});
HTMLMediaElement.prototype.play = play;
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};

beforeEach(() => {
  useLang.setState({ lang: "km" });
  useAdmin.getState().logout();
  window.history.pushState({}, "", "/w/sok-dara");
  rsvpStatus = 201;
  page = wedding;
  play.mockClear();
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
    if (String(url).endsWith("/photos")) return json(wedding.photos);
    return json(page);
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function open() {
  const user = userEvent.setup();
  render(<App />);
  await user.click(
    await screen.findByRole("button", { name: `${km.invited}. ${km.open}` }),
  );
  return user;
}

describe("language toggle", () => {
  it("defaults to Khmer, switches and persists", async () => {
    const user = await open();
    screen.getByRole("heading", { name: km.rsvp });
    await user.click(screen.getByRole("button", { name: km.switchTo }));
    screen.getByRole("heading", { name: en.rsvp });
    expect(screen.queryByText(km.together)).toBeNull();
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
  it("starts with the tap that opens the doors, not before", async () => {
    render(<App />);
    const gate = await screen.findByRole("button", {
      name: `${km.invited}. ${km.open}`,
    });
    expect(play).not.toHaveBeenCalled();
    await userEvent.click(gate);
    expect(play).toHaveBeenCalledOnce();
  });
});

describe("invitation", () => {
  it("shows parents, both programme days and the date in Khmer", async () => {
    await open();
    screen.getByText(/លោកស្រី ខ/);
    expect(screen.queryByText(km.brideParents)).toBeNull();
    screen.getByRole("heading", {
      name: "ថ្ងៃទី១៖ ថ្ងៃសុក្រ ទី១១ ខែមិថុនា ឆ្នាំ២០២៧",
    });
    screen.getByRole("heading", {
      name: "ថ្ងៃទី២៖ ថ្ងៃសៅរ៍ ទី១២ ខែមិថុនា ឆ្នាំ២០២៧",
    });
    screen.getByText("៤:៣០ រសៀល");
    screen.getByText("៧:១៥ ព្រឹក");
  });

  it("previews six photos and opens them all", async () => {
    const user = await open();
    expect(screen.getAllByRole("img", { name: /^រូបថត/ })).toHaveLength(6);
    await user.click(
      screen.getByRole("button", { name: `${km.allPhotos} (៧)` }),
    );
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getAllByRole("img")).toHaveLength(7);
    await user.click(within(dialog).getByRole("button", { name: /បិទ/ }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("leaves out the sections that have nothing to show", async () => {
    page = { ...wedding, programme: [], photos: [] };
    await open();
    for (const name of [km.gallery, km.programme, km.gift])
      expect(screen.queryByRole("heading", { name })).toBeNull();
    screen.getByRole("heading", { name: km.couple });
  });
});

describe("calendar file", () => {
  it("holds the start time in UTC and escapes text", () => {
    const file = calendarFile(
      { ...wedding, venueEn: "Hall A, Phnom Penh" } as Wedding,
      0,
    );
    expect(file).toContain("DTSTART:20270612T100000Z\r\n");
    expect(file).toContain("LOCATION:Hall A\\, Phnom Penh\r\n");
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
    const body = JSON.parse(String(put?.[1]?.body));
    expect(body.startsAt).toBe("2027-06-12T17:00:00+07:00");
    expect(body.groomParentsEn).toBe("Mr. K\nMrs. Kh");
    expect(body.programme[1]).toEqual({
      ...wedding.programme[1],
      at: "2027-06-12T07:15:00+07:00",
    });
  });

  it("fills in a typical programme and removes a photo", async () => {
    vi.mocked(fetch).mockImplementationOnce(() =>
      json([{ ...wedding, programme: [] }]),
    );
    window.history.pushState({}, "", "/admin");
    useLang.setState({ lang: "en" });
    useAdmin.setState({ token: "secret" });
    const user = userEvent.setup();
    render(<App />);
    const t = adminText.en;
    await user.click(await screen.findByRole("button", { name: t.edit }));
    await user.click(screen.getByRole("button", { name: t.addTypical }));
    const times = screen.getAllByLabelText<HTMLInputElement>(t.programmeAt);
    expect(times).toHaveLength(11);
    expect(times[0].value).toBe("2027-06-11T14:45");
    expect(times[10].value).toBe("2027-06-12T17:00");

    const name = `${t.photoKinds.qr} 1`;
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await user.click(
      await screen.findByRole("button", { name: `${t.removeRow}: ${name}` }),
    );
    await waitFor(() => expect(screen.queryByAltText(name)).toBeNull());
    expect(vi.mocked(fetch).mock.lastCall?.[0]).toBe("/api/admin/photos/p9");
  });

  it("keeps late photo answers out of another wedding", async () => {
    const answers: ((body: unknown) => void)[] = [];
    vi.mocked(fetch).mockImplementation(
      () =>
        new Promise((done) => {
          answers.push((body) => done(new Response(JSON.stringify(body))));
        }),
    );
    const { loadPhotos, addPhoto } = useAdmin.getState();
    const own = [{ id: "b1", kind: "groom" }];
    const loadA = loadPhotos(1);
    const addA = addPhoto(1, "groom", new Blob(["x"], { type: "image/jpeg" }));
    const loadB = loadPhotos(2);
    answers[2](own);
    await loadB;
    answers[0]([{ id: "a1", kind: "bride" }]);
    answers[1]({ id: "a2", kind: "groom" });
    await loadA;
    expect(await addA).toBe(true);
    expect(useAdmin.getState().photos).toEqual(own);
  });

  it("says when the gallery is full", async () => {
    vi.mocked(fetch).mockImplementation(() => json({}, 409));
    const photo = new Blob(["x"], { type: "image/jpeg" });
    expect(await useAdmin.getState().addPhoto(1, "gallery", photo)).toBe(false);
    expect(useAdmin.getState().error).toBe("galleryFull");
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
