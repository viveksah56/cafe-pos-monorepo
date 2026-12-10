import { create } from "zustand";
import { COOKIE_KEYS,getCookie,removeCookie,setCookie } from "@/lib/cookies";

type PosStoreState = {
  selectedOutletSlug: string | null;
  channel: "counter" | "takeaway" | "dine_in" | "delivery";
  setSelectedOutletSlug: (slug: string | null) => void;
  setChannel: (channel: PosStoreState["channel"]) => void;
};

export const usePosStore = create<PosStoreState>((set) => ({
  selectedOutletSlug: getCookie(COOKIE_KEYS.ACTIVE_OUTLET),
  channel: "counter",
  setSelectedOutletSlug: (selectedOutletSlug) => {
    if (selectedOutletSlug) {
      setCookie(COOKIE_KEYS.ACTIVE_OUTLET, selectedOutletSlug, { maxAgeSeconds: 60 * 60 * 24 * 30 });
    } else {
      removeCookie(COOKIE_KEYS.ACTIVE_OUTLET);
    }
    set({ selectedOutletSlug });
  },
  setChannel: (channel) => set({ channel }),
}));
