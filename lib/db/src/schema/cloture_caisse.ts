import { pgTable, serial, integer, real, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { maquisTable } from "./maquis";
import { employesTable } from "./employes";

export const clotureCaisseTable = pgTable("cloture_caisse", {
  id: serial("id").primaryKey(),
  maquiId: integer("maqui_id").notNull().references(() => maquisTable.id, { onDelete: "cascade" }),
  date: date("date", { mode: "string" }).notNull(),
  montantAttendu: real("montant_attendu").notNull(),
  montantCompte: real("montant_compte").notNull(),
  ecart: real("ecart").notNull(),
  employeId: integer("employe_id").references(() => employesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertClotureCaisseSchema = createInsertSchema(clotureCaisseTable).omit({ id: true, createdAt: true });
export type InsertClotureCaisse = z.infer<typeof insertClotureCaisseSchema>;
export type ClotureCaisse = typeof clotureCaisseTable.$inferSelect;
