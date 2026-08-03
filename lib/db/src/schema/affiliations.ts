import { pgTable, serial, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { maquisTable } from "./maquis";

export const affiliationsTable = pgTable("affiliations", {
  id: serial("id").primaryKey(),
  patronParrainId: integer("patron_parrain_id").notNull().references(() => maquisTable.id),
  patronFilleulId: integer("patron_filleul_id").notNull().references(() => maquisTable.id),
  dateCreation: timestamp("date_creation", { withTimezone: true }).notNull().defaultNow(),
  tauxCommission: numeric("taux_commission", { precision: 5, scale: 2 }).notNull().default("20.00"),
  dateFinCommission: timestamp("date_fin_commission", { withTimezone: true }).notNull(),
});

export type Affiliation = typeof affiliationsTable.$inferSelect;
