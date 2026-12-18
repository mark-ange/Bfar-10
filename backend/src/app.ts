import cors from "cors";
import express from "express";
import { applicationsRouter } from "./routes/applications.js";
import { healthRouter } from "./routes/health.js";
import { speciesRouter } from "./routes/species.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

export const app = express();

app.use(cors({ origin: ["http://localhost:5173", "http://127.0.0.1:5173"] }));
app.use(express.json({ limit: "1mb" }));

app.use("/api/health", healthRouter);
app.use("/api/applications", applicationsRouter);
app.use("/api/species", speciesRouter);

app.use(notFound);
app.use(errorHandler);

