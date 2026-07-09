import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { foodAnalyzeController } from "./modules/food-analyze/food-analyze.controller.js";

const app = new Hono();

app.use("/*", cors());

app.get("/", (c) => {
  return c.text("Food AI Backend is running!");
});

app.route("/api/analyze", foodAnalyzeController);

serve(
  {
    fetch: app.fetch,
    port: process.env.PORT ? parseInt(process.env.PORT) : 3000,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);
