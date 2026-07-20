import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { config } from "./config.js";
import { foodAnalyzeController } from "./modules/food-analyze/food-analyze.controller.js";

const app = new Hono();

app.use("/*", cors());

app.get("/", (c) => {
  return c.text("Food AI Backend is running!");
});

// Обриваємо потік, щойно тіло перевищує ліміт, — до буферизації в пам'ять.
// Запас у 64 КБ покриває решту multipart-полів (userInfo, correctionPrompt).
app.on(
  ["POST", "PUT", "PATCH"],
  ["/api/analyze", "/api/analyze/*"],
  bodyLimit({
    maxSize: config.MAX_IMAGE_BYTES + 64 * 1024,
    onError: (c) =>
      c.json(
        {
          error: `Зображення завелике (максимум ${Math.floor(config.MAX_IMAGE_BYTES / 1024 / 1024)} МБ).`,
        },
        413,
      ),
  }),
);

app.route("/api/analyze", foodAnalyzeController);

serve(
  {
    fetch: app.fetch,
    port: config.PORT,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
    console.log(
      `Models: primary=${config.MODEL_PRIMARY}, fallback=${config.MODEL_FALLBACK}`,
    );
  },
);
