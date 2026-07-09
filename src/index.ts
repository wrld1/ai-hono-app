import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { analyzeFood } from "./services/ai.js";
import { userInfoSchema } from "./dtos/user-info.dto.js";
import type { UserInfo } from "./types/user.js";

const app = new Hono();

app.use("/*", cors());

app.get("/", (c) => {
  return c.text("Food AI Backend is running!");
});

app.post("/api/analyze", async (c) => {
  try {
    const body = await c.req.parseBody();

    const image = body["image"];
    if (!image || typeof image === "string") {
      return c.json({ error: "No valid image file uploaded." }, 400);
    }

    const userInfoRaw = body["userInfo"] as string;
    let userInfo: UserInfo = {};
    if (userInfoRaw) {
      try {
        const parsed = JSON.parse(userInfoRaw);
        userInfo = userInfoSchema.parse(parsed);
      } catch (e) {
        console.warn(
          "Could not parse/validate userInfo JSON, using empty profile.",
        );
        userInfo = {};
      }
    }

    const correctionPrompt = body["correctionPrompt"] as string | undefined;

    console.log("=== Received Request Data ===");
    console.log("UserInfo:", userInfo);
    console.log("CorrectionPrompt:", correctionPrompt || "None");
    console.log("Image Details:", {
      name: image.name,
      type: image.type,
      size: image.size,
    });
    console.log("=============================");
    const arrayBuffer = await image.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = image.type || "image/jpeg";

    const analysisResult = await analyzeFood(
      buffer,
      mimeType,
      userInfo,
      correctionPrompt,
    );

    return c.json(analysisResult);
  } catch (error: unknown) {
    console.error("Analysis route error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Internal server error";
    return c.json({ error: errorMessage }, 500);
  }
});

serve(
  {
    fetch: app.fetch,
    port: process.env.PORT ? parseInt(process.env.PORT) : 3000,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);
