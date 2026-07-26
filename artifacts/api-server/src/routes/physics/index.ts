import { Router, type IRouter } from "express";
import { calculateGR } from "../../lib/gr-physics";
import { CalculatePhysicsBody } from "@workspace/api-zod";
import { db, presetsTable } from "@workspace/db";
import { desc, avg, count, sql } from "drizzle-orm";

const router: IRouter = Router();

router.post("/physics/calculate", async (req, res): Promise<void> => {
  const parsed = CalculatePhysicsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { mass, spin, observerRadius, metricType } = parsed.data;

  if (mass <= 0) {
    res.status(400).json({ error: "Mass must be positive" });
    return;
  }
  if (spin < 0 || spin >= 1) {
    res.status(400).json({ error: "Spin must be in range [0, 1)" });
    return;
  }
  if (observerRadius <= 0) {
    res.status(400).json({ error: "Observer radius must be positive" });
    return;
  }
  if (metricType !== "schwarzschild" && metricType !== "kerr") {
    res.status(400).json({ error: "metricType must be 'schwarzschild' or 'kerr'" });
    return;
  }

  try {
    const result = calculateGR({
      mass,
      spin,
      observerRadius,
      metricType: metricType as "schwarzschild" | "kerr",
    });

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Physics calculation error");
    res.status(500).json({ error: "Physics calculation failed" });
  }
});

router.get("/physics/summary", async (req, res): Promise<void> => {
  try {
    const presets = await db.select().from(presetsTable).orderBy(desc(presetsTable.createdAt));

    const total = presets.length;
    const schwarzschildCount = presets.filter((p) => p.metricType === "schwarzschild").length;
    const kerrCount = presets.filter((p) => p.metricType === "kerr").length;
    const extremalCount = presets.filter((p) => p.spin > 0.9).length;
    const averageSpin = total > 0 ? presets.reduce((s, p) => s + p.spin, 0) / total : 0;
    const averageMass = total > 0 ? presets.reduce((s, p) => s + p.mass, 0) / total : 0;
    const recentPresets = presets.slice(0, 5).map((p) => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
    }));

    res.json({
      totalPresets: total,
      schwarzschildCount,
      kerrCount,
      extremalCount,
      averageSpin,
      averageMass,
      recentPresets,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get physics summary");
    res.status(500).json({ error: "Failed to get summary" });
  }
});

export default router;
