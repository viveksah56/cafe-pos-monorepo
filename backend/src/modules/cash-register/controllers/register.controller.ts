import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { prisma } from "@/infrastructure/database/client";
import { Problem } from "@/error/index";
import { parseInput } from "@/shared/validation/input";
import { isPrismaError } from "@/error/prisma.error";
import { closeDrawer, drawerData, openDrawer, scopedDrawer } from "@/modules/cash-register/services/drawer.service";
import { closeInput, openInput } from "@/modules/cash-register/schema/register.schemas";
import { outletParam as slug, outletRead as read, outletWrite as write } from "@/modules/outlets/services/outlet-policy";

class RegisterController {
  async listRegisters(req: Request, res: Response) {
    const { outletSlug } = await read(req, "drawer.view");
    const registers = await prisma.registers.findMany({
      where: { outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
      select: { slug: true, name: true, drawers: { where: { status: { not: "closed" } }, take: 1 } },
      orderBy: [{ name: "asc" }, { slug: "asc" }],
    });
    respond.success(res, {
      data: await Promise.all(registers.map(async ({ slug: regSlug, name, drawers: [active] }) => ({
        slug: regSlug,
        name,
        drawer: active ? await drawerData(prisma, active) : null,
      }))),
    });
  }

  async openRegisterDrawer(req: Request, res: Response) {
    const registerSlug = slug(req, "registerSlug");
    const input = parseInput(openInput, req.body, "Invalid opening cash");
    try {
      const data = await write(req, "drawer.open", "counter.drawer.open", { registerSlug, input }, (tx, actor, outlet) =>
        openDrawer(tx, actor, outlet, registerSlug, input.openingFloatPaisa),
      );
      respond.created(res, { data });
    } catch (error) {
      if (!isPrismaError(error, "P2002")) throw error;
      throw new Problem(409, "DRAWER_ALREADY_ACTIVE", "This register already has an active drawer");
    }
  }

  async closeDrawer(req: Request, res: Response) {
    const drawerSlug = slug(req, "drawerSlug");
    const input = parseInput(closeInput, req.body, "Invalid closing cash");
    const data = await write(req, "drawer.close", "counter.drawer.close", { drawerSlug, input }, async (tx, actor, outlet) =>
      closeDrawer(tx, actor, await scopedDrawer(tx, outlet, drawerSlug), input),
    );
    respond.success(res, { data });
  }
}

export default new RegisterController();
