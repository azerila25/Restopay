import express from "express";
import path from "path";
import cors from "cors";
import { createServer as createViteServer } from "vite";
// @ts-ignore
import midtransClient from "midtrans-client";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cors());

  // Midtrans Setup
  const snap = new midtransClient.Snap({
    isProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
    serverKey: process.env.MIDTRANS_SERVER_KEY || "SB-Mid-server-YOUR_SERVER_KEY",
    clientKey: process.env.MIDTRANS_CLIENT_KEY || "SB-Mid-client-YOUR_CLIENT_KEY",
  });

  // API Routes
  app.post("/api/create-transaction", async (req, res) => {
    try {
      const { items, totalAmount, orderId } = req.body;

      const parameter = {
        transaction_details: {
          order_id: orderId || `order-id-${Date.now()}`,
          gross_amount: totalAmount,
        },
        item_details: items,
        credit_card: {
          secure: true,
        },
      };

      const transaction = await snap.createTransaction(parameter);
      res.json({ token: transaction.token, redirect_url: transaction.redirect_url });
    } catch (error: any) {
      console.error("Midtrans Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
