import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { handleProducts, handleDeleteProduct } from "./lib/handlers.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.static(path.join(__dirname, "public")));
app.all("/api/products", handleProducts);
app.all("/api/products/:id", (req, res) => {
  req.query.id = req.params.id;
  handleDeleteProduct(req, res);
});

app.listen(3000, () => console.log("Running at http://localhost:3000"));
