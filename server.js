import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
app.use(express.json());

// =====================================================
//  PARA PODER USAR __dirname EN ES MODULES
// =====================================================
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// =====================================================
//  SERVIR TU PWA DESDE LA CARPETA PUBLIC
// =====================================================
app.use(express.static(path.join(__dirname, "public")));

// =====================================================
//  RUTA TEST BACKEND (PARA VER SI FUNCIONA)
// =====================================================
app.get("/api/test", (req, res) => {
  res.json({ ok: true, msg: "Backend Clima Pro funcionando ✅" });
});

// =====================================================
//  IMPORTANTE: SI RECARGAS, DEVOLVER index.html
// =====================================================
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// =====================================================
//  INICIAR SERVIDOR
// =====================================================
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en: http://localhost:${PORT}`);
});
