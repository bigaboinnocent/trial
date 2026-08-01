import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import { connectDB } from "./config/db.js";
import Admin from "./models/Admin.js";

import authRoutes from "./routes/authRoutes.js";
import aboutRoutes from "./routes/aboutRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import experienceRoutes from "./routes/experienceRoutes.js";
import educationRoutes from "./routes/educationRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const requiredEnv = [
  "MONGODB_URI",
  "JWT_SECRET",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
];

const missing = requiredEnv.filter((key) => !process.env[key]);

if (missing.length) {
  console.error(
    `\n[FATAL] Missing required .env values: ${missing.join(", ")}`
  );
  process.exit(1);
}

const app = express();


app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json());
app.use(morgan("dev"));


app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "API is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/about", aboutRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/experience", experienceRoutes);
app.use("/api/education", educationRoutes);
app.use("/api/contact", contactRoutes);


const frontendDist = path.join(__dirname, "..", "frontend", "dist");
const indexHtml = path.join(frontendDist, "index.html");

if (fs.existsSync(indexHtml)) {
  console.log(`[Frontend] Serving React app from ${frontendDist}`);

  app.use(express.static(frontendDist));

  // React Router fallback
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(indexHtml);
  });
} else {
  console.warn("[Frontend] frontend/dist/index.html not found");

  app.get("/", (req, res) => {
    res.status(503).send(
      "Frontend build not found. Please build the frontend first."
    );
  });
}


app.use(notFound);
app.use(errorHandler);

// =========================
// CREATE ADMIN
// =========================

const ensureAdminExists = async () => {
  const existing = await Admin.findOne({
    email: process.env.ADMIN_EMAIL.toLowerCase(),
  });

  if (existing) return;

  await Admin.create({
    email: process.env.ADMIN_EMAIL.toLowerCase(),
    password: process.env.ADMIN_PASSWORD,
    name: "Admin",
  });

  console.log(
    `[Admin] Created admin account for ${process.env.ADMIN_EMAIL}`
  );
};


const start = async () => {
  try {
    await connectDB();
    await ensureAdminExists();

    const port = process.env.PORT || 5000;

    app.listen(port, "0.0.0.0", () => {
      console.log(`[Server] Running on port ${port}`);
    });
  } catch (error) {
    console.error("[Server] Failed to start:", error);
    process.exit(1);
  }
};

start();
