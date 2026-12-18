import { Router } from "express";
import { prisma } from "../prisma.js";
import { ApiError } from "../middleware/errorHandler.js";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.set("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      message: "BFAR LTP API is running",
      database: "connected"
    });
  } catch {
    next(new ApiError(503, "Database or required service unavailable"));
  }
});

