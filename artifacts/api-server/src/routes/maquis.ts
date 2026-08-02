import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, maquisTable } from "@workspace/db";
import {
  CreateMaquisBody,
  CreateMaquisResponse,
  GetMaquisParams,
  GetMaquisResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// Generate a random 6-digit unique code
function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function uniqueCode(): Promise<string> {
  let code = generateCode();
  let existing = await db.select().from(maquisTable).where(eq(maquisTable.codeUnique, code));
  while (existing.length > 0) {
    code = generateCode();
    existing = await db.select().from(maquisTable).where(eq(maquisTable.codeUnique, code));
  }
  return code;
}

router.post("/maquis", async (req, res): Promise<void> => {
  const parsed = CreateMaquisBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const codeUnique = await uniqueCode();
  const [maquis] = await db
    .insert(maquisTable)
    .values({ nom: parsed.data.nom, nombreEmployes: parsed.data.nombreEmployes, codeUnique })
    .returning();

  res.status(201).json(CreateMaquisResponse.parse(maquis));
});

router.get("/maquis/:maquiId", async (req, res): Promise<void> => {
  const params = GetMaquisParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [maquis] = await db
    .select()
    .from(maquisTable)
    .where(eq(maquisTable.id, params.data.maquiId));

  if (!maquis) {
    res.status(404).json({ error: "Maquis non trouvé" });
    return;
  }

  res.json(GetMaquisResponse.parse(maquis));
});

export default router;
