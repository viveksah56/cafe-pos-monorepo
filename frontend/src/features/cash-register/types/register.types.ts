
export type Drawer = {
  slug: string; registerSlug: string; status: "open" | "review" | "closed"; version: number;
  openingFloatPaisa: number; expectedPaisa: number; countedPaisa: number | null;
  variancePaisa: number | null; closeReason: string | null; businessDate: string;
};

export type Register = { slug: string; name: string; drawer: Drawer | null };
