import { Router, type IRouter } from "express";
import healthRouter from "./health";
import physicsRouter from "./physics";
import presetsRouter from "./presets";
import anthropicRouter from "./anthropic";

const router: IRouter = Router();

router.use(healthRouter);
router.use(physicsRouter);
router.use(presetsRouter);
router.use(anthropicRouter);

export default router;
