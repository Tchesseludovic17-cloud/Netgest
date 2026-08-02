import { Router, type IRouter } from "express";
import { eq, and, gte, lt, desc } from "drizzle-orm";
import { db, ventesTable, ardoisesTable, produitsTable, employesTable, clotureCaisseTable } from "@workspace/db";
import {
  GetDashboardParams,
  GetDashboardResponse,
  GetStockBasParams,
  GetStockBasResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function toApiProduit(p: typeof produitsTable.$inferSelect) {
  return {
    ...p,
    stockBas: p.stockActuel <= p.seuilAlerte,
  };
}

router.get("/maquis/:maquiId/dashboard", async (req, res): Promise<void> => {
  const params = GetDashboardParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const maquiId = params.data.maquiId;
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  // Today's sales
  const ventes = await db
    .select()
    .from(ventesTable)
    .where(
      and(
        eq(ventesTable.maquiId, maquiId),
        gte(ventesTable.dateHeure, startOfDay),
        lt(ventesTable.dateHeure, endOfDay)
      )
    );

  const caJour = ventes.reduce((sum, v) => sum + v.montant, 0);
  const nombreVentesJour = ventes.length;

  // Ardoises en cours
  const ardoises = await db
    .select()
    .from(ardoisesTable)
    .where(and(eq(ardoisesTable.maquiId, maquiId), eq(ardoisesTable.statut, "en_cours")));

  const totalArdoisesEnCours = ardoises.reduce((sum, a) => sum + a.montant, 0);
  const nombreArdoisesEnCours = ardoises.length;

  // Low stock
  const produits = await db.select().from(produitsTable).where(eq(produitsTable.maquiId, maquiId));
  const produitsStockBas = produits.filter((p) => p.stockActuel <= p.seuilAlerte).length;

  // Last closing
  const [derniereCloture = null] = await db
    .select()
    .from(clotureCaisseTable)
    .where(eq(clotureCaisseTable.maquiId, maquiId))
    .orderBy(desc(clotureCaisseTable.createdAt))
    .limit(1);

  // Per-employee stats
  const employes = await db.select().from(employesTable).where(eq(employesTable.maquiId, maquiId));

  const statsByEmploye: { employeId: number | null; prenom: string; ca: number; nombreVentes: number }[] = [];

  // Patron (no employee)
  const patronVentes = ventes.filter((v) => !v.employeId);
  if (patronVentes.length > 0) {
    statsByEmploye.push({
      employeId: null,
      prenom: "Patron",
      ca: patronVentes.reduce((s, v) => s + v.montant, 0),
      nombreVentes: patronVentes.length,
    });
  }

  for (const emp of employes) {
    const empVentes = ventes.filter((v) => v.employeId === emp.id);
    if (empVentes.length > 0) {
      statsByEmploye.push({
        employeId: emp.id,
        prenom: emp.prenom,
        ca: empVentes.reduce((s, v) => s + v.montant, 0),
        nombreVentes: empVentes.length,
      });
    }
  }

  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  res.json(
    GetDashboardResponse.parse({
      date: today,
      caJour,
      nombreVentesJour,
      totalArdoisesEnCours,
      nombreArdoisesEnCours,
      produitsStockBas,
      derniereCloture,
      statsByEmploye,
    })
  );
});

router.get("/maquis/:maquiId/stock-bas", async (req, res): Promise<void> => {
  const params = GetStockBasParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const produits = await db
    .select()
    .from(produitsTable)
    .where(eq(produitsTable.maquiId, params.data.maquiId));

  const stockBas = produits.filter((p) => p.stockActuel <= p.seuilAlerte);
  res.json(GetStockBasResponse.parse(stockBas.map(toApiProduit)));
});

export default router;
