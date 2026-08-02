import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const maquisTable = pgTable("maquis", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  codeUnique: text("code_unique").notNull().unique(),
  nombreEmployes: integer("nombre_employes").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMaquisSchema = createInsertSchema(maquisTable).omit({ id: true, createdAt: true });
export type InsertMaquis = z.infer<typeof insertMaquisSchema>;
export type Maquis = typeof maquisTable.$inferSelect;
