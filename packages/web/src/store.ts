import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Lang = "km" | "en";

export const useLang = create<{ lang: Lang; toggle: () => void }>()(
  persist(
    (set) => ({
      lang: "km",
      toggle: () => set((s) => ({ lang: s.lang === "km" ? "en" : "km" })),
    }),
    { name: "lang" },
  ),
);

export type Wedding = {
  id: number;
  slug: string;
  groomKm: string;
  groomEn: string;
  brideKm: string;
  brideEn: string;
  startsAt: string;
  venueKm: string;
  venueEn: string;
  mapUrl: string;
  contact: string;
};

export type WeddingInput = Omit<Wedding, "id">;

export type Reply = {
  id: number;
  name: string;
  attending: boolean;
  guestCount: number;
  message: string;
};

export const useWedding = create<{
  wedding: Wedding | null;
  status: "loading" | "ready" | "missing" | "error";
  load: (slug: string) => Promise<void>;
}>()((set) => ({
  wedding: null,
  status: "loading",
  load: async (slug) => {
    set({ wedding: null, status: "loading" });
    try {
      const res = await fetch(`/api/weddings/${encodeURIComponent(slug)}`);
      if (res.status === 404) return set({ status: "missing" });
      if (!res.ok) throw new Error(`Load failed: ${res.status}`);
      set({ wedding: await res.json(), status: "ready" });
    } catch {
      set({ status: "error" });
    }
  },
}));
