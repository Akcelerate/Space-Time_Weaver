import { Router, type IRouter } from "express";
import { db, presetsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreatePresetBody,
  GetPresetParams,
  DeletePresetParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/presets", async (_req, res): Promise<void> => {
  const rows = await db.select().from(presetsTable).orderBy(desc(presetsTable.createdAt));
  const result = rows.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
  }));
  res.json(result);
});

router.post("/presets", async (req, res): Promise<void> => {
  const parsed = CreatePresetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, description, metricType, mass, spin, observerRadius } = parsed.data;

  if (!name || name.trim().length === 0) {
    res.status(400).json({ error: "Name is required" });
    return;
  }

  const [preset] = await db
    .insert(presetsTable)
    .values({
      name: name.trim(),
      description: description ?? null,
      metricType: metricType ?? "schwarzschild",
      mass: mass ?? 1.0,
      spin: spin ?? 0.0,
      observerRadius: observerRadius ?? 10.0,
    })
    .returning();

  res.status(201).json({
    ...preset,
    createdAt: preset.createdAt.toISOString(),
  });
});

router.get("/presets/:id", async (req, res): Promise<void> => {
  const params = GetPresetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [preset] = await db
    .select()
    .from(presetsTable)
    .where(eq(presetsTable.id, params.data.id));

  if (!preset) {
    res.status(404).json({ error: "Preset not found" });
    return;
  }

  res.json({ ...preset, createdAt: preset.createdAt.toISOString() });
});

router.delete("/presets/:id", async (req, res): Promise<void> => {
  const params = DeletePresetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [deleted] = await db
    .delete(presetsTable)
    .where(eq(presetsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Preset not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
