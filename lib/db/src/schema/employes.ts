import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { maquisTable } from "./maquis";

export const employesTable = pgTable("employes", {
  id: serial("id").primaryKey(),
  maquiId: integer("maqui_id").notNull().references(() => maquisTable.id, { onDelete: "cascade" }),
  prenom: text("prenom").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertEmployeSchema = createInsertSchema(employesTable).omit({ id: true, createdAt: true });
export type InsertEmploye = z.infer<typeof insertEmployeSchema>;
export type Employe = typeof employesTable.$inferSelect;
