import { Router, type IRouter } from "express";
import { eq, and, gte, lt, sql } from "drizzle-orm";
import { db, ventesTable, produitsTable, employesTable } from "@workspace/db";
import {
  CreateVenteBody,
  CreateVenteResponse,
  ListVentesParams,
  ListVentesResponse,
  SyncVentesBody,
  SyncVentesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichVente(vente: typeof ventesTable.$inferSelect) {
  const [produit] = await db.select().from(produitsTable).where(eq(produitsTable.id, vente.produitId));
  let employePrenom: string | null = null;
  if (vente.employeId) {
    const [emp] = await db.select().from(employesTable).where(eq(employesTable.id, vente.employeId));
    employePrenom = emp?.prenom ?? null;
  }
  return {
    ...vente,
    produitNom: produit?.nom ?? null,
    employePrenom,
  };
}

router.post("/ventes", async (req, res): Promise<void> => {
  const body = CreateVenteBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  // Deduct 1 from stock
  await db
    .update(produitsTable)
    .set({ stockActuel: sql`${produitsTable.stockActuel} - 1` })
    .where(eq(produitsTable.id, body.data.produitId));

  const dateHeure = body.data.dateHeure ? new Date(body.data.dateHeure) : new Date();

  const [vente] = await db
    .insert(ventesTable)
    .values({
      maquiId: body.data.maquiId,
      produitId: body.data.produitId,
      employeId: body.data.employeId ?? null,
      montant: body.data.montant,
      dateHeure,
      synchronise: true,
    })
    .returning();

  const enriched = await enrichVente(vente);
  res.status(201).json(CreateVenteResponse.parse(enriched));
});

router.post("/ventes/sync", async (req, res): Promise<void> => {
  const body = SyncVentesBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  let synced = 0;
  let errors = 0;

  for (const v of body.data.ventes) {
    try {
      // Deduct stock
      await db
        .update(produitsTable)
        .set({ stockActuel: sql`${produitsTable.stockActuel} - 1` })
        .where(eq(produitsTable.id, v.produitId));

      const dateHeure = v.dateHeure ? new Date(v.dateHeure) : new Date();

      await db.insert(ventesTable).values({
        maquiId: v.maquiId,
        produitId: v.produitId,
        employeId: v.employeId ?? null,
        montant: v.montant,
        dateHeure,
        synchronise: true,
      });
      synced++;
    } catch {
      errors++;
    }
  }

  res.json(SyncVentesResponse.parse({ synced, errors }));
});

router.get("/maquis/:maquiId/ventes", async (req, res): Promise<void> => {
  const params = ListVentesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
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

  const enriched = await Promise.all(ventes.map(enrichVente));
  res.json(ListVentesResponse.parse(enriched));
});

export default router;
