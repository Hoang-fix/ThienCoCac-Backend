const express = require("express");
const cors = require("cors");
const libraryRouter = require("./app/routes/library.route");
const ApiError = require("./app/api-error");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ message: "Welcome to Quan Ly Muon Sach API." });
});

app.use("/api", libraryRouter);

app.use((_req, _res, next) => {
  return next(new ApiError(404, "Resource not found"));
});

app.use((err, _req, res, _next) => {
  return res.status(err.statusCode || 500).json({
    message: err.message || "Internal Server Error",
  });
});

module.exports = app;