import { Router, type IRouter } from "express";
import { eq, and, gte, lt } from "drizzle-orm";
import { db, clotureCaisseTable, ventesTable } from "@workspace/db";
import {
  CreateClotureBody,
  CreateClotureParams,
  CreateClotureResponse,
  ListCloturesParams,
  ListCloturesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/maquis/:maquiId/cloture", async (req, res): Promise<void> => {
  const params = ListCloturesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const clotures = await db
    .select()
    .from(clotureCaisseTable)
    .where(eq(clotureCaisseTable.maquiId, params.data.maquiId));

  res.json(ListCloturesResponse.parse(clotures));
});

router.post("/maquis/:maquiId/cloture", async (req, res): Promise<void> => {
  const params = CreateClotureParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = CreateClotureBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  // Calculate expected amount: sum of ventes for that date
  const targetDate = new Date(body.data.date);
  const startOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  const ventes = await db
    .select()
    .from(ventesTable)
    .where(
      and(
        eq(ventesTable.maquiId, params.data.maquiId),
        gte(ventesTable.dateHeure, startOfDay),
        lt(ventesTable.dateHeure, endOfDay)
      )
    );

  const montantAttendu = ventes.reduce((sum, v) => sum + v.montant, 0);
  const ecart = body.data.montantCompte - montantAttendu;

  // body.data.date may be coerced to Date by Orval — normalize to YYYY-MM-DD string
  const rawDate = body.data.date as unknown;
  const dateString =
    rawDate instanceof Date
      ? rawDate.toISOString().split("T")[0]
      : String(rawDate);

  const [cloture] = await db
    .insert(clotureCaisseTable)
    .values({
      maquiId: params.data.maquiId,
      date: dateString,
      montantAttendu,
      montantCompte: body.data.montantCompte,
      ecart,
      employeId: body.data.employeId ?? null,
    })
    .returning();

  res.status(201).json(CreateClotureResponse.parse(cloture));
});

export default router;
