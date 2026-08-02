import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, ardoisesTable } from "@workspace/db";
import {
  CreateArdoiseBody,
  CreateArdoiseParams,
  CreateArdoiseResponse,
  ListArdoisesParams,
  ListArdoisesResponse,
  UpdateArdoiseBody,
  UpdateArdoiseParams,
  UpdateArdoiseResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/maquis/:maquiId/ardoises", async (req, res): Promise<void> => {
  const params = ListArdoisesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const ardoises = await db
    .select()
    .from(ardoisesTable)
    .where(eq(ardoisesTable.maquiId, params.data.maquiId));

  // Sort oldest first
  ardoises.sort((a, b) => new Date(a.dateCreation).getTime() - new Date(b.dateCreation).getTime());

  res.json(ListArdoisesResponse.parse(ardoises));
});

router.post("/maquis/:maquiId/ardoises", async (req, res): Promise<void> => {
  const params = CreateArdoiseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = CreateArdoiseBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [ardoise] = await db
    .insert(ardoisesTable)
    .values({
      maquiId: params.data.maquiId,
      nomClient: body.data.nomClient,
      montant: body.data.montant,
      employeIdCreation: body.data.employeIdCreation ?? null,
      statut: "en_cours",
    })
    .returning();

  res.status(201).json(CreateArdoiseResponse.parse(ardoise));
});

router.patch("/ardoises/:id", async (req, res): Promise<void> => {
  const params = UpdateArdoiseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateArdoiseBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Partial<typeof ardoisesTable.$inferInsert> = {};
  if (body.data.statut !== undefined) {
    updateData.statut = body.data.statut;
    if (body.data.statut === "regle") {
      updateData.dateRemboursement = new Date();
    }
  }
  if (body.data.montant !== undefined) updateData.montant = body.data.montant;

  const [ardoise] = await db
    .update(ardoisesTable)
    .set(updateData)
    .where(eq(ardoisesTable.id, params.data.id))
    .returning();

  if (!ardoise) {
    res.status(404).json({ error: "Ardoise non trouvée" });
    return;
  }

  res.json(UpdateArdoiseResponse.parse(ardoise));
});

export default router;
