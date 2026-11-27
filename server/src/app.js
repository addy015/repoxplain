import express from "express";
import cors from "cors";
import analyzeRoutes from "./routes/analyze.routes.js";

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (origin.includes("localhost") || origin.includes("127.0.0.1") || origin.endsWith(".vercel.app")) {
        return callback(null, true);
      }
      if (process.env.CLIENT_ORIGIN && origin === process.env.CLIENT_ORIGIN) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
  })
);

app.use(express.json({ limit: "64kb" }));

app.get("/", (_req, res) => res.status(200).json({ status: "ok" }));
app.use("/api", analyzeRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found." });
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  const message = err.message || "Internal server error.";
  res.status(status).json({ message });
});

export default app;
