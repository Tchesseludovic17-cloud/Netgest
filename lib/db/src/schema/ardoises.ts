import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { maquisTable } from "./maquis";
import { employesTable } from "./employes";

export const ardoisesTable = pgTable("ardoises", {
  id: serial("id").primaryKey(),
  maquiId: integer("maqui_id").notNull().references(() => maquisTable.id, { onDelete: "cascade" }),
  employeIdCreation: integer("employe_id_creation").references(() => employesTable.id),
  nomClient: text("nom_client").notNull(),
  montant: real("montant").notNull(),
  dateCreation: timestamp("date_creation", { withTimezone: true }).notNull().defaultNow(),
  statut: text("statut").notNull().default("en_cours"),
  dateRemboursement: timestamp("date_remboursement", { withTimezone: true }),
});

export const insertArdoiseSchema = createInsertSchema(ardoisesTable).omit({ id: true, dateCreation: true });
export type InsertArdoise = z.infer<typeof insertArdoiseSchema>;
export type Ardoise = typeof ardoisesTable.$inferSelect;
