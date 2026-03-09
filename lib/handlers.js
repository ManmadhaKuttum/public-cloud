import Busboy from "busboy";
import sql, { initDB } from "./db.js";
import { uploadToGCS, logEvent } from "./gcp.js";

const ALLOWED = ["image/png", "image/jpeg", "image/gif", "image/webp"];

function parseForm(req) {
  return new Promise((resolve, reject) => {
    const bb = Busboy({ headers: req.headers });
    const fields = {};
    let file = null;
    bb.on("field", (k, v) => { fields[k] = v.trim(); });
    bb.on("file", (k, stream, info) => {
      const chunks = [];
      stream.on("data", d => chunks.push(d));
      stream.on("end", () => { if (info.filename) file = { buffer: Buffer.concat(chunks), ...info }; });
    });
    bb.on("finish", () => resolve({ fields, file }));
    bb.on("error", reject);
    req.pipe(bb);
  });
}

export async function handleProducts(req, res) {
  await initDB();

  if (req.method === "GET") {
    const rows = await sql`SELECT * FROM products ORDER BY created_at DESC`;
    await logEvent("INFO", "Products listed", { count: rows.length });
    return res.status(200).json(rows);
  }

  if (req.method === "POST") {
    const { fields, file } = await parseForm(req);
    const { name = "", description = "", price = "", category = "" } = fields;
    const errors = {};

    if (!name)                                 errors.name        = "Name is required.";
    else if (name.length > 100)                errors.name        = "Max 100 characters.";
    if (!description)                          errors.description = "Description is required.";
    if (!price || isNaN(+price) || +price < 0) errors.price      = "Valid positive price required.";
    if (!category)                             errors.category    = "Category is required.";
    if (file && !ALLOWED.includes(file.mimeType)) errors.image    = "PNG, JPG, GIF or WEBP only.";

    if (Object.keys(errors).length)
      return res.status(400).json({ success: false, errors });

    const image_url = file ? await uploadToGCS(file.buffer, file.filename, file.mimeType) : null;
    const [product] = await sql`
      INSERT INTO products (name, description, price, category, image_url)
      VALUES (${name}, ${description}, ${+price}, ${category}, ${image_url})
      RETURNING *`;

    await logEvent("INFO", "Product added", { name });
    return res.status(201).json({ success: true, product });
  }

  res.status(405).end();
}

export async function handleDeleteProduct(req, res) {
  if (req.method !== "DELETE") return res.status(405).end();
  const id = req.query.id || req.params?.id;
  const result = await sql`DELETE FROM products WHERE id = ${id} RETURNING id`;
  if (!result.length) return res.status(404).json({ error: "Not found" });
  await logEvent("INFO", "Product deleted", { id });
  return res.status(200).json({ success: true });
}
