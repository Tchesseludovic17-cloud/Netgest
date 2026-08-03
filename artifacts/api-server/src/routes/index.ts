import { Router, type IRouter } from "express";
import healthRouter from "./health";
import maquisRouter from "./maquis";
import employesRouter from "./employes";
import produitsRouter from "./produits";
import ventesRouter from "./ventes";
import ardoisesRouter from "./ardoises";
import clotureRouter from "./cloture";
import dashboardRouter from "./dashboard";
import affiliationsRouter from "./affiliations";

const router: IRouter = Router();

router.use(healthRouter);
router.use(maquisRouter);
router.use(employesRouter);
router.use(produitsRouter);
router.use(ventesRouter);
router.use(ardoisesRouter);
router.use(clotureRouter);
router.use(dashboardRouter);
router.use(affiliationsRouter);

export default router;
