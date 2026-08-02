import { pgTable, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { maquisTable } from "./maquis";
import { produitsTable } from "./produits";
import { employesTable } from "./employes";

export const ventesTable = pgTable("ventes", {
  id: serial("id").primaryKey(),
  maquiId: integer("maqui_id").notNull().references(() => maquisTable.id, { onDelete: "cascade" }),
  produitId: integer("produit_id").notNull().references(() => produitsTable.id),
  employeId: integer("employe_id").references(() => employesTable.id),
  montant: real("montant").notNull(),
  dateHeure: timestamp("date_heure", { withTimezone: true }).notNull().defaultNow(),
  synchronise: boolean("synchronise").notNull().default(true),
});

export const insertVenteSchema = createInsertSchema(ventesTable).omit({ id: true });
export type InsertVente = z.infer<typeof insertVenteSchema>;
export type Vente = typeof ventesTable.$inferSelect;
