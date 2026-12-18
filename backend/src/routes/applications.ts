import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../prisma.js";
import { ApiError } from "../middleware/errorHandler.js";

export const applicationsRouter = Router();

applicationsRouter.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit ?? "10"), 10) || 10));
    const [applications, total] = await Promise.all([
      prisma.application.findMany({
        include: { commodities: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.application.count()
    ]);
    res.set("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      message: "Applications retrieved successfully",
      data: applications,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
});

applicationsRouter.get("/:id", async (req, res, next) => {
  try {
    const application = await prisma.application.findUnique({
      where: { id: req.params.id },
      include: { commodities: true }
    });
    if (!application) {
      throw new ApiError(404, "Application not found");
    }
    res.set("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      message: "Application retrieved successfully",
      data: application
    });
  } catch (error) {
    next(error);
  }
});

function requiredText(body: Record<string, unknown>, field: string): string {
  const value = body[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw new ApiError(400, `Missing or invalid required field: ${field}`);
  }
  return value.trim();
}

applicationsRouter.post("/", async (req, res, next) => {
  try {
    const body = req.body as Record<string, unknown>;
    const clientRequestId = requiredText(body, "clientRequestId");
    const applicantName = requiredText(body, "applicantName");
    const applicantEmail = requiredText(body, "applicantEmail");
    const shipperName = requiredText(body, "shipperName");
    const consigneeName = requiredText(body, "consigneeName");
    const origin = requiredText(body, "origin");
    const destination = requiredText(body, "destination");
    const transportMode = requiredText(body, "transportMode");
    const transportId = requiredText(body, "transportId");
    const departureDateText = requiredText(body, "departureDate");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applicantEmail)) {
      throw new ApiError(400, "Invalid applicant email format");
    }
    const departureDate = new Date(`${departureDateText}T00:00:00.000Z`);
    if (Number.isNaN(departureDate.getTime())) {
      throw new ApiError(400, "Invalid departureDate");
    }
    if (!Array.isArray(body.commodities) || body.commodities.length === 0) {
      throw new ApiError(400, "At least one commodity is required");
    }

    const commodities = body.commodities.map((raw, index) => {
      if (!raw || typeof raw !== "object") {
        throw new ApiError(400, `Invalid commodity at index ${index}`);
      }
      const item = raw as Record<string, unknown>;
      const commonName = requiredText(item, "commonName");
      const scientificName = requiredText(item, "scientificName");
      const quantity = typeof item.quantity === "number" ? item.quantity : Number(item.quantity);
      const unit = requiredText(item, "unit");
      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new ApiError(400, `Commodity quantity must be greater than zero at index ${index}`);
      }
      return { commonName, scientificName, quantity: new Prisma.Decimal(quantity), unit };
    });

    const existing = await prisma.application.findUnique({ where: { clientRequestId } });
    if (existing) {
      throw new ApiError(409, "An application with this clientRequestId already exists");
    }

    const referenceNumber = `LTP-X-${new Date().getUTCFullYear()}-${cryptoRandomSequence()}`;
    const application = await prisma.application.create({
      data: {
        referenceNumber,
        clientRequestId,
        applicantName,
        applicantEmail,
        shipperName,
        consigneeName,
        origin,
        destination,
        transportMode,
        transportId,
        departureDate,
        status: "Submitted",
        commodities: { create: commodities }
      },
      include: { commodities: true }
    });

    res.set("Cache-Control", "no-store");
    res.status(201).json({
      success: true,
      message: "Application submitted successfully",
      data: application
    });
  } catch (error) {
    next(error);
  }
});

function cryptoRandomSequence(): string {
  const random = Math.floor(Math.random() * 1_000_000);
  return String(Date.now()).slice(-6) + String(random).padStart(6, "0");
}

