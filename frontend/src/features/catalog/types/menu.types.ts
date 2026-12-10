
export type Option = { slug: string; name: string; pricePaisa: number };

export type Product = {
  slug: string; name: string; category: string; stationSlug: string; basePricePaisa: number;
  available: boolean; variants: Option[]; modifiers: Option[];
};
