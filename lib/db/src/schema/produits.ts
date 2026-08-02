import { pgTable, text, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { maquisTable } from "./maquis";

export const produitsTable = pgTable("produits", {
  id: serial("id").primaryKey(),
  maquiId: integer("maqui_id").notNull().references(() => maquisTable.id, { onDelete: "cascade" }),
  nom: text("nom").notNull(),
  codeBarre: text("code_barre"),
  prix: real("prix").notNull().default(0),
  stockActuel: integer("stock_actuel").notNull().default(0),
  stockDepart: integer("stock_depart").notNull().default(0),
  seuilAlerte: integer("seuil_alerte").notNull().default(2),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProduitSchema = createInsertSchema(produitsTable).omit({ id: true, createdAt: true });
export type InsertProduit = z.infer<typeof insertProduitSchema>;
export type Produit = typeof produitsTable.$inferSelect;
