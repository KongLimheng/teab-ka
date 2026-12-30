import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Reply, Wedding, WeddingInput } from "./store";

export type AdminError =
  "unauthorized" | "slugTaken" | "hasReplies" | "invalid" | "failed";

type AdminState = {
  token: string;
  weddings: Wedding[] | null;
  replies: Reply[] | null;
  error: AdminError | null;
  login: (token: string) => Promise<void>;
  logout: () => void;
  load: () => Promise<void>;
  save: (input: WeddingInput, id?: number) => Promise<boolean>;
  loadReplies: (id: number) => Promise<void>;
  remove: (id: number) => Promise<boolean>;
};

const errors: Record<number, AdminError> = {
  400: "invalid",
  401: "unauthorized",
  409: "slugTaken",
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
              "Content-Type": "application/json",
            },
            body: body ? JSON.stringify(body) : undefined,
          });
          // 204 No Content has no body to parse.
          if (res.status === 204) return true as T;
          if (res.ok) return await res.json();
          // On delete, 409 means the wedding has RSVPs, not a taken slug.
          const error =
            method === "DELETE" && res.status === 409
              ? "hasReplies"
              : errors[res.status];
          set({ error: error ?? "failed" });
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
        error: null,
        login: async (token) => {
          set({ token });
          await get().load();
        },
        logout: () =>
          set({ token: "", weddings: null, replies: null, error: null }),
        load: async () => {
          const weddings = await call<Wedding[]>("/weddings");
          if (weddings) set({ weddings });
        },
        save: async (input, id) => {
          const saved = id
            ? await call(`/weddings/${id}`, "PUT", input)
            : await call("/weddings", "POST", input);
          if (!saved) return false;
          await get().load();
          return true;
        },
        remove: async (id) => {
          if (!(await call(`/weddings/${id}`, "DELETE"))) return false;
          set({ weddings: get().weddings?.filter((w) => w.id !== id) ?? null });
          return true;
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
