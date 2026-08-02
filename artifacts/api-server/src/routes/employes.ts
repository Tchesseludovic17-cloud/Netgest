import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, employesTable, maquisTable } from "@workspace/db";
import {
  CreateEmployeBody,
  CreateEmployeParams,
  CreateEmployeResponse,
  ListEmployesParams,
  ListEmployesResponse,
  LoginEmployeBody,
  LoginEmployeResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/maquis/:maquiId/employes", async (req, res): Promise<void> => {
  const params = ListEmployesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const employes = await db
    .select()
    .from(employesTable)
    .where(eq(employesTable.maquiId, params.data.maquiId));

  res.json(ListEmployesResponse.parse(employes));
});

router.post("/maquis/:maquiId/employes", async (req, res): Promise<void> => {
  const params = CreateEmployeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = CreateEmployeBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [employe] = await db
    .insert(employesTable)
    .values({ maquiId: params.data.maquiId, prenom: body.data.prenom })
    .returning();

  res.status(201).json(CreateEmployeResponse.parse(employe));
});

router.post("/employes/login", async (req, res): Promise<void> => {
  const body = LoginEmployeBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [maquis] = await db
    .select()
    .from(maquisTable)
    .where(eq(maquisTable.codeUnique, body.data.codeUnique));

  if (!maquis) {
    res.status(401).json({ error: "Code invalide" });
    return;
  }

  // Find employee by prenom (case-insensitive) in this maquis
  const prenomLower = body.data.prenom.trim().toLowerCase();
  const allEmployes = await db
    .select()
    .from(employesTable)
    .where(eq(employesTable.maquiId, maquis.id));

  const employe = allEmployes.find(
    (e) => e.prenom.trim().toLowerCase() === prenomLower
  );

  if (!employe) {
    res.status(401).json({ error: "Employé non trouvé dans ce maquis" });
    return;
  }

  res.json(LoginEmployeResponse.parse({ employe, maquis }));
});

export default router;
