import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const maquisTable = pgTable("maquis", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  codeUnique: text("code_unique").notNull().unique(),
  codeParrainage: text("code_parrainage").notNull().unique(),
  modeSolo: boolean("mode_solo").notNull().default(false),
  nombreEmployes: integer("nombre_employes").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMaquisSchema = createInsertSchema(maquisTable).omit({ id: true, createdAt: true });
export type InsertMaquis = z.infer<typeof insertMaquisSchema>;
export type Maquis = typeof maquisTable.$inferSelect;
