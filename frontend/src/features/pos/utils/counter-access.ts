import { counterSalePermissions } from "@/lib/permissions";
import type { Session } from "@/features/auth/types/session.types";

export const canSell = (session: Session) => counterSalePermissions
  .every((permission) => session.permissions.includes(permission));
