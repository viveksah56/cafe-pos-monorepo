
export type Session = {
  userSlug: string;
  businessSlug: string;
  displayName: string;
  roleSlug: string;
  outletSlugs: string[];
  permissions: string[];
  csrfToken: string;
  expiresAt: string;
};
