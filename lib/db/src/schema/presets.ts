import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const presetsTable = pgTable("presets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  metricType: text("metric_type").notNull().default("schwarzschild"),
  mass: real("mass").notNull().default(1.0),
  spin: real("spin").notNull().default(0.0),
  observerRadius: real("observer_radius").notNull().default(10.0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPresetSchema = createInsertSchema(presetsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertPreset = z.infer<typeof insertPresetSchema>;
export type Preset = typeof presetsTable.$inferSelect;
