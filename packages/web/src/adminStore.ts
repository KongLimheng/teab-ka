import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Photo, PhotoKind, Reply, Wedding, WeddingInput } from "./store";

export type AdminError =
  | "unauthorized"
  | "slugTaken"
  | "hasReplies"
  | "invalid"
  | "photo"
  | "galleryFull"
  | "failed";

type AdminState = {
  token: string;
  weddings: Wedding[] | null;
  replies: Reply[] | null;
  photos: Photo[] | null;
  /** The wedding `photos` belongs to: late answers for another are dropped. */
  photosFor: number | null;
  error: AdminError | null;
  login: (token: string) => Promise<void>;
  logout: () => void;
  load: () => Promise<void>;
  save: (input: WeddingInput, id?: number) => Promise<Wedding | null>;
  loadReplies: (id: number) => Promise<void>;
  remove: (id: number) => Promise<boolean>;
  loadPhotos: (weddingId: number) => Promise<void>;
  addPhoto: (id: number, kind: PhotoKind, photo: Blob) => Promise<boolean>;
  removePhoto: (id: string) => Promise<void>;
};

const errors: Record<number, AdminError> = {
  400: "invalid",
  401: "unauthorized",
  409: "slugTaken",
};

// On delete, 409 means the wedding has RSVPs, not a taken slug.
const deleteErrors: Record<number, AdminError> = { 409: "hasReplies" };

const photoErrors: Record<number, AdminError> = {
  400: "photo",
  409: "galleryFull",
  413: "photo",
};

export const useAdmin = create<AdminState>()(
  persist(
    (set, get) => {
      async function call<T>(
        path: string,
        method = "GET",
        body?: unknown,
      ): Promise<T | null> {
        set({ error: null });
        try {
          const res = await fetch(`/api/admin${path}`, {
            method,
            headers: {
              Authorization: `Bearer ${get().token}`,
              "Content-Type":
                body instanceof Blob ? body.type : "application/json",
            },
            body:
              body instanceof Blob || !body
                ? (body as Blob | undefined)
                : JSON.stringify(body),
          });
          // 204 No Content has no body to parse.
          if (res.status === 204) return true as T;
          if (res.ok) return await res.json();
          const special =
            method === "DELETE"
              ? deleteErrors
              : body instanceof Blob
                ? photoErrors
                : errors;
          set({ error: special[res.status] ?? errors[res.status] ?? "failed" });
          if (res.status === 401) set({ token: "", weddings: null });
        } catch {
          set({ error: "failed" });
        }
        return null;
      }

      return {
        token: "",
        weddings: null,
        replies: null,
        photos: null,
        photosFor: null,
        error: null,
        login: async (token) => {
          set({ token });
          await get().load();
        },
        logout: () =>
          set({
            token: "",
            weddings: null,
            replies: null,
            photos: null,
            photosFor: null,
            error: null,
          }),
        load: async () => {
          const weddings = await call<Wedding[]>("/weddings");
          if (weddings) set({ weddings });
        },
        save: async (input, id) => {
          const saved = id
            ? await call<Wedding>(`/weddings/${id}`, "PUT", input)
            : await call<Wedding>("/weddings", "POST", input);
          if (saved) await get().load();
          return saved;
        },
        remove: async (id) => {
          if (!(await call(`/weddings/${id}`, "DELETE"))) return false;
          set({ weddings: get().weddings?.filter((w) => w.id !== id) ?? null });
          return true;
        },
        loadPhotos: async (weddingId) => {
          set({ photos: null, photosFor: weddingId });
          const photos = await call<Photo[]>(`/weddings/${weddingId}/photos`);
          if (photos && get().photosFor === weddingId) set({ photos });
        },
        addPhoto: async (id, kind, photo) => {
          const path = `/weddings/${id}/photos/${kind}`;
          const added = await call<Photo>(path, "POST", photo);
          if (!added) return false;
          if (get().photosFor !== id) return true;
          // Only the gallery holds more than one photo.
          const kept = (get().photos ?? []).filter(
            (p) => p.id !== added.id && (kind === "gallery" || p.kind !== kind),
          );
          set({ photos: [...kept, added] });
          return true;
        },
        removePhoto: async (id) => {
          if (await call(`/photos/${id}`, "DELETE"))
            set({ photos: get().photos?.filter((p) => p.id !== id) ?? null });
        },
        loadReplies: async (id) => {
          set({ replies: null });
          const replies = await call<Reply[]>(`/weddings/${id}/rsvps`);
          if (replies) set({ replies });
        },
      };
    },
    {
      name: "admin",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ token: s.token }),
    },
  ),
);
