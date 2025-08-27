const express = require("express");

const app = express();
const PORT = 9200;

// Middleware
app.use(express.json({ limit: "10mb" }));

// CORS headers
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Логирование запросов
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Эндпоинт здоровья
app.get("/api/v1/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

// Обработка чеков продажи
app.post("/api/v1/receipt/sell", (req, res) => {
  console.log("📄 Получен чек продажи:", JSON.stringify(req.body, null, 2));

  // Имитируем обработку
  setTimeout(() => {
    res.json({
      success: true,
      receipt_id: `receipt_${Date.now()}`,
      fiscal_number: `FN${Math.random()
        .toString(36)
        .substr(2, 9)
        .toUpperCase()}`,
      timestamp: new Date().toISOString(),
      message: "Чек успешно обработан",
    });
  }, 100); // Небольшая задержка для имитации обработки
});

// Обработка чеков возврата
app.post("/api/v1/receipt/return", (req, res) => {
  console.log("📄 Получен чек возврата:", JSON.stringify(req.body, null, 2));

  // Имитируем обработку
  setTimeout(() => {
    res.json({
      success: true,
      return_id: `return_${Date.now()}`,
      original_receipt_id: req.body.original_receipt_id,
      fiscal_number: `FN${Math.random()
        .toString(36)
        .substr(2, 9)
        .toUpperCase()}`,
      timestamp: new Date().toISOString(),
      message: "Возврат успешно обработан",
    });
  }, 100);
});

// Статус API
app.get("/api/v1/status", (req, res) => {
  res.json({
    status: "running",
    timestamp: new Date().toISOString(),
    endpoints: [
      "POST /api/v1/receipt/sell",
      "POST /api/v1/receipt/return",
      "GET /api/v1/health",
      "GET /api/v1/status",
    ],
  });
});

// Обработка ошибок
app.use((err, req, res, next) => {
  console.error("❌ Ошибка API:", err);
  res.status(500).json({
    success: false,
    error: err.message,
    timestamp: new Date().toISOString(),
  });
});

// 404 для неизвестных маршрутов
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    error: "Endpoint not found",
    timestamp: new Date().toISOString(),
  });
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`🚀 Mock API сервер запущен на http://localhost:${PORT}`);
  console.log("📊 Доступные эндпоинты:");
  console.log("  POST /api/v1/receipt/sell - Обработка чеков продажи");
  console.log("  POST /api/v1/receipt/return - Обработка чеков возврата");
  console.log("  GET  /api/v1/health - Проверка здоровья");
  console.log("  GET  /api/v1/status - Статус API");
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n🛑 Остановка Mock API сервера...");
  process.exit(0);
});
