
export type SaleItem = { productSlug: string; quantity: number; variantSlug?: string; modifierOptionSlugs: string[]; notes?: string };

export type Sale = {
  drawerSlug: string;
  heldOrderSlug?: string;
  channel?: "counter" | "takeaway";
  expectedTotalPaisa: number;
  tenderedPaisa: number;
  items: SaleItem[];
};
