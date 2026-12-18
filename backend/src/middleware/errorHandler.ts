import { ErrorRequestHandler, RequestHandler } from "express";
import { Prisma } from "@prisma/client";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: "Requested resource was not found",
    error: { code: "NOT_FOUND" }
  });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    res.status(error.status).json({
      success: false,
      message: error.message,
      error: {
        code:
          error.status === 400
            ? "VALIDATION_ERROR"
            : error.status === 409
              ? "DUPLICATE_REQUEST"
              : error.status === 503
                ? "SERVICE_UNAVAILABLE"
                : "REQUEST_ERROR"
      }
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      res.status(409).json({
        success: false,
        message: "An application with this clientRequestId already exists",
        error: { code: "DUPLICATE_REQUEST" }
      });
      return;
    }
  }

  console.error("Unexpected server error");
  res.status(500).json({
    success: false,
    message: "An unexpected server error occurred",
    error: { code: "INTERNAL_SERVER_ERROR" }
  });
};

