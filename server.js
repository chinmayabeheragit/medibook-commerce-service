import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./config/mongodb.js";
import connectCloudinary from "./config/cloudinary.js";
import medchineRouter from "./routes/medchineRoute.js";
import { metricsMiddleware, register } from "./middleware/metrics.middleware.js";
import {correlationIdMiddleware} from "./middleware/correlationId.middleware.js";
import logger from "./utils/logger.js";

// app config
const app = express();
const port = process.env.PORT 

connectDB();
connectCloudinary();

// middlewares
app.use(correlationIdMiddleware);
app.use(express.json());
app.use(cors());
app.use(metricsMiddleware);



app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info({
      correlationId: req.correlationId,
      method: req.method,
      route: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - start,
      userAgent: req.headers['user-agent'],
    }, 'HTTP Request');
  });
  next();
});


app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});
// api endpoints — this service ONLY owns medicine/commerce concerns
app.use("/api/medicines", medchineRouter);

app.get("/", (req, res) => {
  res.send("MediBook Commerce Service is running");
});

app.listen(port, () =>
  logger.info(`Commerce Service started on PORT: ${port}`)
);