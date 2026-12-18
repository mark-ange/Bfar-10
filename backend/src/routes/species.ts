import { Router } from "express";
import { prisma } from "../prisma.js";

export const speciesRouter = Router();

speciesRouter.get("/", async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const species = await prisma.species.findMany({
      where: search
        ? {
            OR: [
              { commonName: { contains: search, mode: "insensitive" } },
              { scientificName: { contains: search, mode: "insensitive" } }
            ]
          }
        : undefined,
      orderBy: { commonName: "asc" }
    });
    res.set("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      message: "Species catalog retrieved successfully",
      data: species
    });
  } catch (error) {
    next(error);
  }
});

