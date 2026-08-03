import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, maquisTable, affiliationsTable } from "@workspace/db";
import { GetAffiliationsParams, GetAffiliationsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/maquis/:maquiId/affiliations", async (req, res): Promise<void> => {
  const params = GetAffiliationsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { maquiId } = params.data;

  // Get the maquis to verify it exists and retrieve codeParrainage
  const [maquis] = await db
    .select({ codeParrainage: maquisTable.codeParrainage })
    .from(maquisTable)
    .where(eq(maquisTable.id, maquiId));

  if (!maquis) {
    res.status(404).json({ error: "Maquis non trouvé" });
    return;
  }

  // Get all filleuls (patrons referred by this patron)
  // Join affiliations → filleul maquis to get the name and dates
  const filleulRows = await db
    .select({
      id: maquisTable.id,
      nom: maquisTable.nom,
      dateInscription: affiliationsTable.dateCreation,
      dateFinCommission: affiliationsTable.dateFinCommission,
    })
    .from(affiliationsTable)
    .innerJoin(maquisTable, eq(affiliationsTable.patronFilleulId, maquisTable.id))
    .where(eq(affiliationsTable.patronParrainId, maquiId));

  const response = {
    codeParrainage: maquis.codeParrainage,
    filleuls: filleulRows.map((f) => ({
      id: f.id,
      nom: f.nom,
      dateInscription: f.dateInscription.toISOString(),
      dateFinCommission: f.dateFinCommission.toISOString(),
    })),
  };

  res.json(GetAffiliationsResponse.parse(response));
});

export default router;
