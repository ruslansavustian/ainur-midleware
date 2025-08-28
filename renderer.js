const { ipcRenderer } = require("electron");

// Элементы UI
const serverStatus = document.getElementById("serverStatus");
const serverStatusText = document.getElementById("serverStatusText");
const serverPort = document.getElementById("serverPort");
const lastUpdate = document.getElementById("lastUpdate");
const logsContainer = document.getElementById("logsContainer");
const apiIndicator = document.getElementById("apiIndicator");
const apiStatusText = document.getElementById("apiStatusText");

// Кнопки переключения касс
const officialBtn = document.getElementById("officialBtn");
const testBtn = document.getElementById("testBtn");

// Параметры подключений
const officialParam = document.getElementById("officialParam");
const testParam = document.getElementById("testParam");

// Элементы статуса подключения
const connectionStatus = document.getElementById("connectionStatus");
const statusIndicator = document.getElementById("statusIndicator");
const currentStatusText = document.getElementById("currentStatusText");

// Статистика
const totalRequests = document.getElementById("totalRequests");
const successfulRequests = document.getElementById("successfulRequests");
const failedRequests = document.getElementById("failedRequests");
const successRate = document.getElementById("successRate");
const lastRequestTime = document.getElementById("lastRequestTime");

// Массив для хранения логов
let logs = [];

// Инициализация при загрузке страницы
document.addEventListener("DOMContentLoaded", () => {
  checkServerStatus();
  updateServerStatusUI("running");
  loadStats();
  loadCurrentConfig();

  // Проверяем статус каждые 2 минуты
  setInterval(checkServerStatus, 2 * 60 * 1000);

  // Обновляем статистику каждые 5 минут
  setInterval(loadStats, 5 * 60 * 1000);

  // Обработчики кнопок переключения касс
  officialBtn.addEventListener("click", () => switchCashRegister("official"));
  testBtn.addEventListener("click", () => switchCashRegister("test"));

  // Слушаем события от главного процесса
  ipcRenderer.on("receipt-processed", handleReceiptProcessed);
  ipcRenderer.on("sales-log", handleSalesLog);
});

// Проверка статуса сервера
async function checkServerStatus() {
  try {
    const status = await ipcRenderer.invoke("get-server-status");
    updateServerStatusUI(status.status);
    updateServerInfo(status);

    // Проверяем здоровье API
    await checkApiHealth();
  } catch (error) {
    console.error("Error checking server status:", error);
    updateServerStatusUI("stopped");
    updateApiStatus("disconnected", "Помилка підключення");
  }
}

// Проверка здоровья API
async function checkApiHealth() {
  try {
    const response = await fetch("http://127.0.0.1:9300/health");
    const data = await response.json();

    if (data.status === "healthy") {
      updateApiStatus("connected", "Middleware працює");
    } else {
      updateApiStatus("disconnected", "Middleware недоступний");
    }
  } catch (error) {
    updateApiStatus("disconnected", "Помилка підключення до Middleware");
  }
}

// Обновление статуса API
function updateApiStatus(status, text) {
  apiIndicator.className = `api-indicator ${status}`;
  apiStatusText.textContent = text;
}

// Обновление UI статуса сервера
function updateServerStatusUI(status) {
  serverStatus.textContent =
    status === "running" ? "🟢 Працює" : "🔴 Зупинено";
  serverStatus.className = `status ${status}`;
}

// Обновление информации о сервере
function updateServerInfo(status) {
  serverStatusText.textContent =
    status.status === "running" ? "Працює" : "Зупинено";
  serverPort.textContent = status.port || "9300";
  lastUpdate.textContent = new Date(status.timestamp).toLocaleString("uk-UA");
}

// Загрузка статистики
async function loadStats() {
  try {
    const stats = await ipcRenderer.invoke("get-stats");
    updateStatsUI(stats);
  } catch (error) {
    console.error("Error loading stats:", error);
  }
}

// Обновление UI статистики
function updateStatsUI(stats) {
  totalRequests.textContent = stats.totalRequests || 0;
  successfulRequests.textContent = stats.successfulRequests || 0;
  failedRequests.textContent = stats.failedRequests || 0;

  const total = stats.totalRequests || 0;
  const successful = stats.successfulRequests || 0;
  const rate = total > 0 ? Math.round((successful / total) * 100) : 0;
  successRate.textContent = `${rate}%`;

  // Обновляем время последнего запроса
  if (stats.lastRequestTime) {
    const lastTime = new Date(stats.lastRequestTime);
    const now = new Date();
    const diffMs = now - lastTime;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) {
      lastRequestTime.textContent = "Щойно";
    } else if (diffMins < 60) {
      lastRequestTime.textContent = `${diffMins} хв тому`;
    } else {
      const diffHours = Math.floor(diffMins / 60);
      lastRequestTime.textContent = `${diffHours} год тому`;
    }
  } else {
    lastRequestTime.textContent = "-";
  }
}

// Сброс статистики
async function resetStats() {
  try {
    await ipcRenderer.invoke("reset-stats");
    await loadStats();
    showNotification("Статистику скинуто!", "success");
  } catch (error) {
    showNotification("Помилка скидання статистики!", "error");
  }
}

// Обработка обработанного чека
function handleReceiptProcessed(event, data) {
  const { timestamp, request, response, error, status, type } = data;

  if (status === "success") {
    addLog(
      "success",
      `Чек ${type} оброблено успішно (ID: ${request.custom_id})`,
      {
        request: request,
        response: response,
        type: type,
      }
    );
  } else {
    addLog("error", `Помилка обробки чека ${type}: ${error}`, {
      request: request,
      error: error,
      type: type,
    });
  }

  // Обновляем статистику после обработки
  loadStats();
}

// Обработчик логов продаж
function handleSalesLog(event, data) {
  const logType = data.status === "SUCCESS" ? "success" : "error";
  let logMessage = "";
  
  if (data.type === "SALE") {
    logMessage = `💰 Продаж: ${data.register}`;
    if (data.response && data.response.total_sum) {
      logMessage += ` (${(data.response.total_sum / 100).toFixed(2)} грн)`;
    }
    if (data.response && data.response.fiscal_code) {
      logMessage += ` [${data.response.fiscal_code}]`;
    }
  } else if (data.type === "SALE_ERROR") {
    logMessage = `❌ Помилка продажі: ${data.register}`;
    if (data.error) {
      logMessage += ` - ${data.error}`;
    }
  }
  
  addLog(logType, logMessage, {
    timestamp: data.timestamp,
    method: data.method,
    url: data.url,
    register: data.register,
    request: data.request,
    response: data.response,
    error: data.error,
    errorStatus: data.errorStatus,
    errorData: data.errorData
  });
}

// Добавление лога
function addLog(type, message, data = null) {
  const timestamp = new Date().toLocaleString("uk-UA");
  const logEntry = {
    type,
    timestamp,
    message,
    data,
  };

  logs.unshift(logEntry);

  // Ограничиваем количество логов
  if (logs.length > 100) {
    logs = logs.slice(0, 100);
  }

  renderLogs();
}

// Отрисовка логов
function renderLogs() {
  logsContainer.innerHTML = "";

  logs.forEach((log) => {
    const logElement = document.createElement("div");
    logElement.className = `log-entry ${log.type}`;

    const timestampElement = document.createElement("div");
    timestampElement.className = "log-timestamp";
    timestampElement.textContent = log.timestamp;

    const messageElement = document.createElement("div");
    messageElement.textContent = log.message;

    logElement.appendChild(timestampElement);
    logElement.appendChild(messageElement);

    if (log.data) {
      const dataElement = document.createElement("div");
      dataElement.className = "log-data";
      dataElement.textContent = JSON.stringify(log.data, null, 2);
      logElement.appendChild(dataElement);
    }

    logsContainer.appendChild(logElement);
  });
}

// Очистка логов
function clearLogs() {
  logs = [];
  renderLogs();
  showNotification("Логи очищено!", "success");
}

// Показ уведомлений
function showNotification(message, type = "info") {
  // Создаем простое уведомление
  const notification = document.createElement("div");
  notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 6px;
        color: white;
        font-weight: bold;
        z-index: 1000;
        background: ${
          type === "success"
            ? "#27ae60"
            : type === "error"
            ? "#e74c3c"
            : "#3498db"
        };
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        animation: slideIn 0.3s ease-out;
    `;
  notification.textContent = message;

  // Добавляем CSS анимацию
  const style = document.createElement("style");
  style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
    `;
  document.head.appendChild(style);

  document.body.appendChild(notification);

  // Удаляем уведомление через 3 секунды
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
    if (style.parentNode) {
      style.parentNode.removeChild(style);
    }
  }, 3000);
}

// Загрузка текущих настроек API
async function loadCurrentConfig() {
  try {
    const config = await ipcRenderer.invoke("get-api-config");
    if (config) {
      // Обновляем параметры подключений
      if (config.cashRegisters) {
        if (config.cashRegisters.official) {
          officialParam.textContent = config.cashRegisters.official.baseURL || "http://127.0.0.1:9200/api/v1";
        }
        if (config.cashRegisters.test) {
          testParam.textContent = config.cashRegisters.test.baseURL || "http://127.0.0.1:9201/api/v1";
        }
      }
      
      // Устанавливаем активную кассу
      if (config.selectedCashRegister) {
        switchCashRegister(config.selectedCashRegister, false);
      } else {
        // По умолчанию устанавливаем официальную кассу
        switchCashRegister('official', false);
      }
    }
  } catch (error) {
    console.log("Використовуємо налаштування за замовчуванням");
  }
}

// Переключение кассы
async function switchCashRegister(registerType, saveConfig = true) {
  try {
    // Обновляем UI кнопок
    document.querySelectorAll('.connection-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-register="${registerType}"]`).classList.add('active');
    
    // Обновляем статус подключения
    updateConnectionStatus(registerType);
    
    // Сохраняем настройки если нужно
    if (saveConfig) {
      const config = {
        selectedCashRegister: registerType
      };
      
      await ipcRenderer.invoke("update-api-config", config);
      
      const registerName = registerType === 'official' ? 'офіційну' : 'тестову';
      showNotification(`Переключено на ${registerName} касу!`, "success");
      
      // Добавляем лог о переключении
      addLog("success", `Переключено на ${registerName} касу`, {
        registerType: registerType,
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    if (saveConfig) {
      showNotification("Помилка переключення каси!", "error");
    }
  }
}

// Обновление статуса подключения
function updateConnectionStatus(registerType) {
  if (registerType === 'official') {
    connectionStatus.classList.add('active');
    statusIndicator.classList.remove('inactive');
    statusIndicator.classList.add('active');
    currentStatusText.textContent = '🟢 Активна: Офіційна каса (зв\'язок з податковою)';
  } else {
    connectionStatus.classList.remove('active');
    statusIndicator.classList.remove('active');
    statusIndicator.classList.add('inactive');
    currentStatusText.textContent = '🔴 Активна: Тестова каса (без зв\'язку з податковою)';
  }
}

// Глобальные функции для HTML
window.checkServerStatus = checkServerStatus;
window.clearLogs = clearLogs;
window.resetStats = resetStats;

// Добавляем первый лог при запуске
addLog("success", "Прокси-сервер запущено", {
  version: "1.0.0",
  timestamp: new Date().toISOString(),
  features: [
    "Прокси для всіх API запитів",
    "Логування запитів від каси",
    "Пересилання на кінцеву програму",
    "Моніторинг статистики",
  ],
});
