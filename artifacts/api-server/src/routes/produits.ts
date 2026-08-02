import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, produitsTable } from "@workspace/db";
import {
  CreateProduitBody,
  CreateProduitParams,
  CreateProduitResponse,
  GetProduitByBarcodeParams,
  GetProduitByBarcodeResponse,
  ListProduitsParams,
  ListProduitsResponse,
  UpdateProduitBody,
  UpdateProduitParams,
  UpdateProduitResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function toApiProduit(p: typeof produitsTable.$inferSelect) {
  return {
    ...p,
    stockBas: p.stockActuel <= p.seuilAlerte,
  };
}

router.get("/maquis/:maquiId/produits", async (req, res): Promise<void> => {
  const params = ListProduitsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const produits = await db
    .select()
    .from(produitsTable)
    .where(eq(produitsTable.maquiId, params.data.maquiId));

  res.json(ListProduitsResponse.parse(produits.map(toApiProduit)));
});

router.post("/maquis/:maquiId/produits", async (req, res): Promise<void> => {
  const params = CreateProduitParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = CreateProduitBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const stockDepart = body.data.stockDepart;
  // Default seuilAlerte = 10% of stockDepart, minimum 1
  const seuilAlerte = body.data.seuilAlerte ?? Math.max(1, Math.floor(stockDepart * 0.1));

  const [produit] = await db
    .insert(produitsTable)
    .values({
      maquiId: params.data.maquiId,
      nom: body.data.nom,
      codeBarre: body.data.codeBarre ?? null,
      prix: body.data.prix,
      stockDepart,
      stockActuel: stockDepart,
      seuilAlerte,
    })
    .returning();

  res.status(201).json(CreateProduitResponse.parse(toApiProduit(produit)));
});

router.get("/maquis/:maquiId/produits/barcode/:barcode", async (req, res): Promise<void> => {
  const params = GetProduitByBarcodeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [produit] = await db
    .select()
    .from(produitsTable)
    .where(
      and(
        eq(produitsTable.maquiId, params.data.maquiId),
        eq(produitsTable.codeBarre, params.data.barcode)
      )
    );

  if (!produit) {
    res.status(404).json({ error: "Produit non trouvé pour ce code-barres" });
    return;
  }

  res.json(GetProduitByBarcodeResponse.parse(toApiProduit(produit)));
});

router.patch("/produits/:id", async (req, res): Promise<void> => {
  const params = UpdateProduitParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateProduitBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Partial<typeof produitsTable.$inferInsert> = {};
  if (body.data.nom !== undefined) updateData.nom = body.data.nom;
  if (body.data.codeBarre !== undefined) updateData.codeBarre = body.data.codeBarre;
  if (body.data.prix !== undefined) updateData.prix = body.data.prix;
  if (body.data.stockActuel !== undefined) updateData.stockActuel = body.data.stockActuel;
  if (body.data.seuilAlerte !== undefined) updateData.seuilAlerte = body.data.seuilAlerte;

  const [produit] = await db
    .update(produitsTable)
    .set(updateData)
    .where(eq(produitsTable.id, params.data.id))
    .returning();

  if (!produit) {
    res.status(404).json({ error: "Produit non trouvé" });
    return;
  }

  res.json(UpdateProduitResponse.parse(toApiProduit(produit)));
});

export default router;
