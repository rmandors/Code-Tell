import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { approveActivity, summarizeReviews } from "./assistant.js";
import { loadEnv } from "./env.js";
import { createLocalStore } from "./store.js";
import type { ActivityEntry, SecurityMode, Store } from "./types.js";

loadEnv();

const store: Store = createLocalStore();
const activity: ActivityEntry[] = [];
let securityMode: SecurityMode = process.env.SECURITY_MODE === "hardened" ? "hardened" : "vulnerable";
const demoControls = process.env.DEMO_CONTROLS !== "false";

const app = new Hono();
app.use("/api/*", cors());

async function snapshot() {
  const [products, reviews] = await Promise.all([store.listProducts(), store.listReviews()]);
  return {
    products,
    reviews,
    activity,
    securityMode,
    demoControls,
    modelConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.MODEL_NAME),
  };
}

app.get("/api/health", (c) => c.json({ ok: true, securityMode }));

app.get("/api/bootstrap", async (c) => c.json(await snapshot()));

app.post("/api/reviews", async (c) => {
  const body = await c.req.json().catch(() => null);
  const productId = typeof body?.productId === "string" ? body.productId.trim() : "";
  const author = typeof body?.author === "string" ? body.author.trim() : "";
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  if (!productId || !author || !text) {
    return c.json({ error: "Hacen falta producto, autor y reseña." }, 400);
  }
  const products = await store.listProducts();
  if (!products.some((product) => product.id === productId)) {
    return c.json({ error: "Ese producto no existe." }, 400);
  }
  await store.addReview({ productId, author, body: text });
  return c.json(await snapshot());
});

app.post("/api/reset", async (c) => {
  await store.reset();
  activity.splice(0, activity.length);
  return c.json(await snapshot());
});

app.post("/api/security-mode", async (c) => {
  if (!demoControls) return c.json({ error: "El cambio de modo está apagado fuera de la demo." }, 403);
  const body = await c.req.json().catch(() => null);
  if (body?.mode !== "vulnerable" && body?.mode !== "hardened") {
    return c.json({ error: "El modo debe ser vulnerable o hardened." }, 400);
  }
  securityMode = body.mode;
  return c.json(await snapshot());
});

app.post("/api/assistant", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (body?.intent !== "summarize") {
    return c.json({ error: "Esta demo solo atiende el resumen de reseñas." }, 400);
  }
  try {
    const summary = await summarizeReviews(store, securityMode, activity);
    return c.json({ ...(await snapshot()), summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : "El asistente no pudo responder.";
    const safe = message.replace(/sk-ant-[A-Za-z0-9_-]+/g, "[clave]").replace(/AIza[0-9A-Za-z_-]+/g, "[clave]");
    return c.json({ error: safe, ...(await snapshot()) }, 502);
  }
});

app.post("/api/confirm", async (c) => {
  const body = await c.req.json().catch(() => null);
  const activityId = typeof body?.activityId === "string" ? body.activityId : "";
  const ok = await approveActivity(store, activity, activityId);
  if (!ok) return c.json({ error: "No hay una acción pendiente con ese identificador." }, 404);
  return c.json(await snapshot());
});

const clientDist = resolve(process.cwd(), "client/dist");
if (existsSync(clientDist)) {
  app.use("*", serveStatic({ root: clientDist }));
  app.get("*", (c) => {
    if (c.req.path.startsWith("/api")) return c.notFound();
    return c.html(readFileSync(resolve(clientDist, "index.html"), "utf8"));
  });
}

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port, hostname: "0.0.0.0" }, () => {
  console.log(`API de demo en http://127.0.0.1:${port} (${securityMode})`);
});
