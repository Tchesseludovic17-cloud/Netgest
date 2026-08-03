import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, maquisTable, affiliationsTable } from "@workspace/db";
import {
  CreateMaquisBody,
  CreateMaquisResponse,
  GetMaquisParams,
  GetMaquisResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// ── Code generators ───────────────────────────────────────────────────────────

function generateUniqueCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function uniqueCode(): Promise<string> {
  let code = generateUniqueCode();
  let existing = await db.select().from(maquisTable).where(eq(maquisTable.codeUnique, code));
  while (existing.length > 0) {
    code = generateUniqueCode();
    existing = await db.select().from(maquisTable).where(eq(maquisTable.codeUnique, code));
  }
  return code;
}

const PARRAINAGE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous 0/O/1/I

function generateParrainageCode(): string {
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += PARRAINAGE_CHARS[Math.floor(Math.random() * PARRAINAGE_CHARS.length)];
  }
  return code;
}

async function uniqueParrainageCode(): Promise<string> {
  let code = generateParrainageCode();
  let existing = await db.select().from(maquisTable).where(eq(maquisTable.codeParrainage, code));
  while (existing.length > 0) {
    code = generateParrainageCode();
    existing = await db.select().from(maquisTable).where(eq(maquisTable.codeParrainage, code));
  }
  return code;
}

// ── POST /maquis ──────────────────────────────────────────────────────────────

router.post("/maquis", async (req, res): Promise<void> => {
  const parsed = CreateMaquisBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { nom, nombreEmployes, modeSolo, codeParrain } = parsed.data;

  const [codeUnique, codeParrainage] = await Promise.all([
    uniqueCode(),
    uniqueParrainageCode(),
  ]);

  const [maquis] = await db
    .insert(maquisTable)
    .values({
      nom,
      nombreEmployes: nombreEmployes ?? 0,
      modeSolo: modeSolo ?? false,
      codeUnique,
      codeParrainage,
    })
    .returning();

  // Handle affiliation if a referral code was provided
  if (codeParrain) {
    const [parrain] = await db
      .select()
      .from(maquisTable)
      .where(eq(maquisTable.codeParrainage, codeParrain.toUpperCase()));

    if (parrain) {
      const dateFinCommission = new Date();
      dateFinCommission.setFullYear(dateFinCommission.getFullYear() + 1);

      await db.insert(affiliationsTable).values({
        patronParrainId: parrain.id,
        patronFilleulId: maquis.id,
        tauxCommission: "20.00",
        dateFinCommission,
      });
    }
    // If code not found — silently ignore (don't fail the maquis creation)
  }

  res.status(201).json(CreateMaquisResponse.parse(maquis));
});

// ── GET /maquis/:maquiId ──────────────────────────────────────────────────────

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
