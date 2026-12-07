const express = require("express");
const router = express.Router();

const GATEWAY_URL = process.env.GATEWAY_URL || "http://127.0.0.1:8000/chat";
const GATEWAY_SECRET = process.env.GATEWAY_SECRET;

// WanderLust listing _id -> gateway listing id (demo data lives in the gateway)
const GATEWAY_IDS = {
  "6b16541387185e5046741c48": "villa1",
};

router.post("/listings/:id/chat", async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: "Please log in to use chat." });
  }
  const gatewayId = GATEWAY_IDS[req.params.id];
  if (!gatewayId) {
    console.log("unmapped listing id:", req.params.id);
    return res.status(404).json({ error: "Chat is not available for this listing." });
  }
  const question = String(req.body.question || "").trim().slice(0, 300);
  if (!question) {
    return res.status(400).json({ error: "Please type a question." });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const r = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-gateway-secret": GATEWAY_SECRET },
      body: JSON.stringify({ listing_id: gatewayId, question }),
      signal: controller.signal,
    });
    if (!r.ok) throw new Error("gateway " + r.status);
    res.json(await r.json());
  } catch (e) {
    console.error("chat route failed:", e.message);
    res.status(503).json({ error: "The assistant is busy right now. Please try again in a moment." });
  } finally {
    clearTimeout(timer);
  }
});

module.exports = router;