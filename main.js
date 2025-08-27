const { app, BrowserWindow, ipcMain } = require("electron");
const express = require("express");
const axios = require("axios");
const { v4: uuidv4 } = require("uuid");
const path = require("path");

let mainWindow;
let server;

// Настройки API
const API_CONFIG = {
  baseURL: "http://127.0.0.1:9200/api/v1",
  clientName: "Ainur-Middleware",
  clientVersion: "1.0.0",
  timeout: 30000, // 30 секунд таймаут
};

// Статистика обработки
const STATS = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  lastRequestTime: null,
};

// Создание главного окна
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
    icon: path.join(__dirname, "icon.ico"),
  });

  mainWindow.loadFile("index.html");

  // Открыть DevTools в режиме разработки
  if (process.argv.includes("--dev")) {
    mainWindow.webContents.openDevTools();
  }
}

// HTTP сервер для приема данных от кассы
function startServer() {
  const expressApp = express();
  expressApp.use(express.json({ limit: "10mb" }));
  expressApp.use(express.urlencoded({ extended: true }));

  // Middleware для логирования
  expressApp.use((req, res, next) => {
    console.log(
      `${new Date().toISOString()} - ${req.method} ${req.path} - IP: ${req.ip}`
    );
    next();
  });

  // CORS middleware
  expressApp.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, OPTIONS"
    );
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

  // Обработка чеков продажи
  expressApp.post("/receipt/sell", async (req, res) => {
    await processReceipt(req, res, "sell");
  });

  // Обработка чеков возврата
  expressApp.post("/receipt/return", async (req, res) => {
    await processReceipt(req, res, "return");
  });

  // Обработка чеков (общий метод)
  async function processReceipt(req, res, type) {
    STATS.totalRequests++;
    STATS.lastRequestTime = new Date().toISOString();

    try {
      console.log(
        `Received ${type} receipt data:`,
        JSON.stringify(req.body, null, 2)
      );

      // Валидация данных
      if (!req.body || Object.keys(req.body).length === 0) {
        throw new Error("Пустые данные чека");
      }

      // Генерируем UUID если его нет
      const receiptData = {
        ...req.body,
        custom_id: req.body.custom_id || uuidv4(),
        receipt_type: type,
        timestamp: new Date().toISOString(),
      };

      // Отправляем данные в API
      const apiResponse = await axios.post(
        `${API_CONFIG.baseURL}/receipt/${type}`,
        receiptData,
        {
          headers: {
            accept: "application/json",
            "X-Client-Name": API_CONFIG.clientName,
            "X-Client-Version": API_CONFIG.clientVersion,
            "Content-Type": "application/json",
          },
          timeout: API_CONFIG.timeout,
        }
      );

      console.log("API Response:", apiResponse.data);

      STATS.successfulRequests++;

      // Отправляем ответ кассе
      res.json({
        success: true,
        data: apiResponse.data,
        custom_id: receiptData.custom_id,
        timestamp: new Date().toISOString(),
      });

      // Отправляем данные в UI для отображения
      if (mainWindow) {
        mainWindow.webContents.send("receipt-processed", {
          timestamp: new Date().toISOString(),
          request: receiptData,
          response: apiResponse.data,
          status: "success",
          type: type,
        });
      }
    } catch (error) {
      console.error(`Error processing ${type} receipt:`, error.message);

      STATS.failedRequests++;

      const errorResponse = {
        success: false,
        error: error.message,
        error_code: error.response?.status || 500,
        custom_id: req.body?.custom_id || uuidv4(),
        timestamp: new Date().toISOString(),
      };

      res.status(error.response?.status || 500).json(errorResponse);

      // Отправляем ошибку в UI
      if (mainWindow) {
        mainWindow.webContents.send("receipt-processed", {
          timestamp: new Date().toISOString(),
          request: req.body,
          error: error.message,
          status: "error",
          type: type,
        });
      }
    }
  }

  // Проверка статуса кассы
  expressApp.get("/status", (req, res) => {
    res.json({
      status: "running",
      timestamp: new Date().toISOString(),
      port: 3000,
      stats: STATS,
      api_config: {
        baseURL: API_CONFIG.baseURL,
        clientName: API_CONFIG.clientName,
        clientVersion: API_CONFIG.clientVersion,
      },
    });
  });

  // Проверка здоровья API
  expressApp.get("/health", async (req, res) => {
    try {
      const response = await axios.get(`${API_CONFIG.baseURL}/health`, {
        timeout: 5000,
      });
      res.json({
        status: "healthy",
        api_status: "connected",
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(503).json({
        status: "unhealthy",
        api_status: "disconnected",
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Получение статистики
  expressApp.get("/stats", (req, res) => {
    res.json({
      ...STATS,
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: new Date().toISOString(),
    });
  });

  // Сброс статистики
  expressApp.post("/stats/reset", (req, res) => {
    Object.assign(STATS, {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      lastRequestTime: null,
    });
    res.json({ success: true, message: "Статистика сброшена" });
  });

  // Запускаем сервер
  server = expressApp.listen(3000, () => {
    console.log("🚀 Middleware server running on http://localhost:3000");
    console.log("📊 Available endpoints:");
    console.log("  POST /receipt/sell - Обработка чеков продажи");
    console.log("  POST /receipt/return - Обработка чеков возврата");
    console.log("  GET  /status - Статус сервера");
    console.log("  GET  /health - Проверка здоровья API");
    console.log("  GET  /stats - Статистика обработки");
    console.log("  POST /stats/reset - Сброс статистики");
  });
}

// Обработчики IPC
ipcMain.handle("get-server-status", () => {
  return {
    status: server ? "running" : "stopped",
    port: 3000,
    timestamp: new Date().toISOString(),
    stats: STATS,
  };
});

ipcMain.handle("update-api-config", (event, config) => {
  Object.assign(API_CONFIG, config);
  return { success: true, config: API_CONFIG };
});

ipcMain.handle("get-stats", () => {
  return STATS;
});

ipcMain.handle("reset-stats", () => {
  Object.assign(STATS, {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    lastRequestTime: null,
  });
  return { success: true };
});

// События приложения
app.whenReady().then(() => {
  createWindow();
  startServer();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  if (server) {
    server.close();
  }
});
