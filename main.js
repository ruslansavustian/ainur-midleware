const { app, BrowserWindow, ipcMain } = require("electron");
const express = require("express");
const axios = require("axios");
const { v4: uuidv4 } = require("uuid");
const path = require("path");

// Настройка кодировки для корректного отображения кириллицы в консоли
if (process.platform === 'win32') {
  try {
    require('child_process').execSync('chcp 65001', { stdio: 'ignore' });
    console.log('UTF-8 encoding set');
  } catch (error) {
    console.log('Could not set UTF-8 encoding');
  }
}

let mainWindow;
let server;

// Настройки API
const API_CONFIG = {
  baseURL: "http://127.0.0.1:9200/api/v1",
  clientName: "Ainur-Middleware",
  clientVersion: "1.0.0",
  timeout: 30000, // 30 секунд таймаут
  fiscalizeSales: true, // Фискализировать продажи
  selectedCashRegister: "official", // "official" или "test"
  cashRegisters: {
    official: {
      name: "Официальная касса",
      baseURL: "http://127.0.0.1:9200/api/v1",
      description: "Основная касса для продаж"
    },
    test: {
      name: "Тестовая касса", 
      baseURL: "http://127.0.0.1:9201/api/v1",
      description: "Тестовая касса для разработки"
    }
  }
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
  
  // Настройка body-parser с обработкой ошибок
  expressApp.use(express.json({ 
    limit: "10mb",
    strict: false, // Разрешаем нестрогий JSON
    verify: (req, res, buf) => {
      // Проверяем, не является ли тело запроса null или пустым
      if (buf && buf.length > 0) {
        try {
          JSON.parse(buf);
        } catch (e) {
          // Если JSON невалидный, устанавливаем пустое тело
          req.body = {};
        }
      } else {
        req.body = {};
      }
    }
  }));
  
  expressApp.use(express.urlencoded({ extended: true }));

  // Обработчик ошибок body-parser
  expressApp.use((error, req, res, next) => {
    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
      console.log('⚠️ Invalid JSON received, setting empty body');
      req.body = {};
      return next();
    }
    next(error);
  });

  // Middleware для логирования
  expressApp.use((req, res, next) => {
    console.log(
      `\n🔍 [${new Date().toISOString()}] ${req.method} ${req.path} - IP: ${req.ip}`
    );
    
    // Логируем заголовки запроса
    console.log('📋 Заголовки запроса:');
    Object.keys(req.headers).forEach(key => {
      console.log(`  ${key}: ${req.headers[key]}`);
    });
    
    // Логируем тело запроса для POST запросов
    if (req.method === 'POST') {
      if (req.body && Object.keys(req.body).length > 0) {
        console.log('📦 Тело запроса:');
        console.log(JSON.stringify(req.body, null, 2));
      } else {
        console.log('📦 Тело запроса: пустое или null');
      }
    }
    
    console.log('─'.repeat(50));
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

  // Информация для кассы
  expressApp.get("/api/v1/kasa/info", async (req, res) => {
    console.log("📋 Kasa requesting info...");
    
    try {
      // Пересылаем запрос на конечную программу
      const apiResponse = await axios.get("http://127.0.0.1:9200/api/v1/kasa/info", {
        headers: {
          'X-Client-Name': API_CONFIG.clientName,
          'X-Client-Version': API_CONFIG.clientVersion,
          'Content-Type': 'application/json'
        },
        timeout: API_CONFIG.timeout
      });
      
      console.log("📄 Response from external API:", JSON.stringify(apiResponse.data, null, 2));
      
      // Отправляем ответ от внешнего API кассе
      res.json(apiResponse.data);
      
    } catch (error) {
      console.error("❌ Error forwarding to external API:", error.message);
      
      // Если внешний API недоступен, отправляем локальный ответ
      res.json({
        status: "ready",
        server: "Ainur Middleware",
        version: "1.0.0",
        endpoints: {
          sell: "/receipt/sell",
          return: "/receipt/return",
          status: "/status"
        },
        timestamp: new Date().toISOString(),
        note: "External API unavailable"
      });
    }
  });

  // Простой прокси для всех API эндпоинтов кассы
  expressApp.all("/api/v1/*", async (req, res) => {
    const originalUrl = req.originalUrl;
    const selectedRegister = API_CONFIG.cashRegisters[API_CONFIG.selectedCashRegister];
    
    console.log(`🔄 PROXY: ${req.method} ${originalUrl}`);
    console.log(`📋 Selected register: ${API_CONFIG.selectedCashRegister}`);
    console.log(`📋 Register config:`, JSON.stringify(selectedRegister, null, 2));
    
    if (!selectedRegister) {
      console.error(`❌ ERROR: No register found for ${API_CONFIG.selectedCashRegister}`);
      return res.status(500).json({
        error: "No cash register configured",
        selectedRegister: API_CONFIG.selectedCashRegister
      });
    }
    
    console.log(`🔄 PROXY: ${req.method} ${originalUrl} → ${selectedRegister.name}`);
    
    // Обновляем статистику
    STATS.totalRequests++;
    STATS.lastRequestTime = new Date().toISOString();
    
    // Специальная обработка для смен
    if (originalUrl.includes('/shift') || originalUrl.includes('/session')) {
      console.log('🔄 SHIFT OPERATION DETECTED');
      
      // Если тело запроса пустое, отправляем пустой объект
      const requestData = (req.body && Object.keys(req.body).length > 0) ? req.body : {};
      
      try {
        const responseToOfficialCashier = await axios({
          method: req.method,
          url: `${API_CONFIG.cashRegisters.official.baseURL}${originalUrl.replace('/api/v1', '')}`,
          data: requestData,
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          timeout: API_CONFIG.timeout
        });
        const responseToTestCashier = await axios({
          method: req.method,
          url: `${API_CONFIG.cashRegisters.test.baseURL}${originalUrl.replace('/api/v1', '')}`,
          data: requestData,
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          timeout: API_CONFIG.timeout
        });
        
        console.log(`✅ SHIFT SUCCESS: ${originalUrl} → ${selectedRegister.name}`);
        console.log(`📄 Response:`, JSON.stringify(responseToOfficialCashier.data, null, 2));
        
        // Успешный запрос
        STATS.successfulRequests++;
        
        res.status(responseToOfficialCashier.status).json(responseToOfficialCashier.data);
        
      } catch (error) {
        console.error(`❌ SHIFT ERROR: ${originalUrl} → ${selectedRegister.name}`, error.message);
        
        // Неуспешный запрос
        STATS.failedRequests++;
        
        if (error.response) {
          console.error(`📋 Error status: ${error.response.status}`);
          console.error(`📋 Error data:`, JSON.stringify(error.response.data, null, 2));
          res.status(error.response.status).json(error.response.data);
        } else {
          res.status(500).json({
            error: "Shift operation failed",
            message: error.message
          });
        }
      }
      return;
    }
    
    // Обычная обработка для остальных запросов
    try {
      const apiResponse = await axios({
        method: req.method,
        url: `${selectedRegister.baseURL}${originalUrl.replace('/api/v1', '')}`,
        data: req.body,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: API_CONFIG.timeout
      });
      
      console.log(`✅ PROXY SUCCESS: ${originalUrl} → ${selectedRegister.name}`);
      console.log(`📄 Response:`, JSON.stringify(apiResponse.data, null, 2));
      
      // Успешный запрос
      STATS.successfulRequests++;
      
      // Отправляем лог в UI для продаж
      if (originalUrl.includes('/receipt/sell') && mainWindow) {
        mainWindow.webContents.send("sales-log", {
          timestamp: new Date().toISOString(),
          type: "SALE",
          method: req.method,
          url: originalUrl,
          register: selectedRegister.name,
          request: req.body,
          response: apiResponse.data,
          status: "SUCCESS"
        });
      }
      
      res.status(apiResponse.status).json(apiResponse.data);
      
    } catch (error) {
      console.error(`❌ PROXY ERROR: ${originalUrl} → ${selectedRegister.name}`, error.message);
      
      // Неуспешный запрос
      STATS.failedRequests++;
      
      // Отправляем лог ошибки в UI для продаж
      if (originalUrl.includes('/receipt/sell') && mainWindow) {
        mainWindow.webContents.send("sales-log", {
          timestamp: new Date().toISOString(),
          type: "SALE_ERROR",
          method: req.method,
          url: originalUrl,
          register: selectedRegister.name,
          request: req.body,
          error: error.message,
          errorStatus: error.response?.status,
          errorData: error.response?.data,
          status: "ERROR"
        });
      }
      
      if (error.response) {
        console.error(`📋 Error status: ${error.response.status}`);
        console.error(`📋 Error data:`, JSON.stringify(error.response.data, null, 2));
        res.status(error.response.status).json(error.response.data);
      } else {
        console.error(`📋 Network error:`, error.message);
        res.status(500).json({
          error: "External API unavailable",
          message: error.message
        });
      }
    }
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
      port: 9300,
      stats: STATS,
      api_config: {
        baseURL: API_CONFIG.baseURL,
        clientName: API_CONFIG.clientName,
        clientVersion: API_CONFIG.clientVersion,
      },
    });
  });

  // Проверка здоровья middleware
  expressApp.get("/health", (req, res) => {
    res.json({
      status: "healthy",
      server: "Ainur Middleware",
      port: 9300,
      external_api: "127.0.0.1:9200",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      selectedCashRegister: API_CONFIG.selectedCashRegister,
      cashRegisters: API_CONFIG.cashRegisters
    });
  });

  // Получение статистики
  expressApp.get("/stats", (req, res) => {
    res.json({
      ...STATS,
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: new Date().toISOString(),
      lastRequestTime: STATS.lastRequestTime || null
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
  server = expressApp.listen(9300, () => {
    console.log("🚀 Middleware server running on http://127.0.0.1:9300");
    console.log("📊 Available endpoints:");
    console.log("  POST /receipt/sell - Process sales receipts");
    console.log("  POST /receipt/return - Process return receipts");
    console.log("  GET  /status - Server status");
    console.log("  GET  /health - API health check");
    console.log("  GET  /stats - Processing statistics");
    console.log("  POST /stats/reset - Reset statistics");
  });
}

// Обработчики IPC
ipcMain.handle("get-server-status", () => {
  return {
    status: server ? "running" : "stopped",
    port: 9300,
    timestamp: new Date().toISOString(),
    stats: STATS,
  };
});

ipcMain.handle("update-api-config", (event, config) => {
  Object.assign(API_CONFIG, config);
  return { success: true, config: API_CONFIG };
});

ipcMain.handle("get-api-config", () => {
  return API_CONFIG;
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

// Обработчик переключения кассы
ipcMain.handle("switch-cash-register", (event, registerType) => {
  if (registerType === "official" || registerType === "test") {
    API_CONFIG.selectedCashRegister = registerType;
    console.log(`🔄 Switched to ${registerType} cash register`);
    return { success: true, selectedRegister: registerType };
  } else {
    return { success: false, error: "Invalid register type" };
  }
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
