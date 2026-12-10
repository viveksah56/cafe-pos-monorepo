# Frontend state

TanStack Query caches server records. Outlet operational keys include the business slug, user slug and outlet slug. Mutations invalidate related records such as bills, receipts and outlet summaries. Staff cache entries are cleared on sign-out and identity transitions.

Use Zustand for shared local interaction state such as the POS cart and sidebar. Use component state for dialog forms, especially merchant credential inputs. Keep the logged-in session in the HttpOnly cookie and keep API calls in feature services.
