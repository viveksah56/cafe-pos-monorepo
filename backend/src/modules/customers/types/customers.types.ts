export interface CreateCustomerInput {
  name: string;
  phone?: string;
  email?: string;
  marketingOptIn?: boolean;
}

export interface CustomerRecord {
  slug: string;
  businessSlug: string;
  name: string;
  phone: string | null;
  email: string | null;
  marketingOptIn: boolean;
  active: boolean;
  createdAt: string;
}
