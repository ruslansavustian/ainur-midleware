const { ipcRenderer } = require("electron");

// Элементы UI
const serverStatus = document.getElementById("serverStatus");
const serverStatusText = document.getElementById("serverStatusText");
const serverPort = document.getElementById("serverPort");
const lastUpdate = document.getElementById("lastUpdate");
const logsContainer = document.getElementById("logsContainer");
const apiConfigForm = document.getElementById("apiConfigForm");
const apiIndicator = document.getElementById("apiIndicator");
const apiStatusText = document.getElementById("apiStatusText");

// Статистика
const totalRequests = document.getElementById("totalRequests");
const successfulRequests = document.getElementById("successfulRequests");
const failedRequests = document.getElementById("failedRequests");
const successRate = document.getElementById("successRate");

// Массив для хранения логов
let logs = [];

// Инициализация при загрузке страницы
document.addEventListener("DOMContentLoaded", () => {
  checkServerStatus();
  updateServerStatusUI("running");
  loadStats();

  // Проверяем статус каждые 5 секунд
  setInterval(checkServerStatus, 5000);

  // Обновляем статистику каждые 10 секунд
  setInterval(loadStats, 10000);

  // Обработчик формы настроек
  apiConfigForm.addEventListener("submit", handleConfigSubmit);

  // Слушаем события от главного процесса
  ipcRenderer.on("receipt-processed", handleReceiptProcessed);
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
    updateApiStatus("disconnected", "Ошибка подключения");
  }
}

// Проверка здоровья API
async function checkApiHealth() {
  try {
    const response = await fetch("http://localhost:3000/health");
    const data = await response.json();

    if (data.status === "healthy") {
      updateApiStatus("connected", "API подключен");
    } else {
      updateApiStatus("disconnected", "API недоступен");
    }
  } catch (error) {
    updateApiStatus("disconnected", "Ошибка подключения к API");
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
    status === "running" ? "🟢 Работает" : "🔴 Остановлен";
  serverStatus.className = `status ${status}`;
}

// Обновление информации о сервере
function updateServerInfo(status) {
  serverStatusText.textContent =
    status.status === "running" ? "Работает" : "Остановлен";
  serverPort.textContent = status.port || "3000";
  lastUpdate.textContent = new Date(status.timestamp).toLocaleString("ru-RU");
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
}

// Сброс статистики
async function resetStats() {
  try {
    await ipcRenderer.invoke("reset-stats");
    await loadStats();
    showNotification("Статистика сброшена!", "success");
  } catch (error) {
    showNotification("Ошибка сброса статистики!", "error");
  }
}

// Обработка отправки формы настроек
async function handleConfigSubmit(event) {
  event.preventDefault();

  const config = {
    baseURL: document.getElementById("baseURL").value,
    clientName: document.getElementById("clientName").value,
    clientVersion: document.getElementById("clientVersion").value,
    timeout: parseInt(document.getElementById("timeout").value) || 30000,
  };

  try {
    const result = await ipcRenderer.invoke("update-api-config", config);
    if (result.success) {
      addLog("success", "Настройки API обновлены", config);
      showNotification("Настройки сохранены!", "success");
    }
  } catch (error) {
    addLog("error", "Ошибка обновления настроек", error.message);
    showNotification("Ошибка сохранения настроек!", "error");
  }
}

// Обработка обработанного чека
function handleReceiptProcessed(event, data) {
  const { timestamp, request, response, error, status, type } = data;

  if (status === "success") {
    addLog(
      "success",
      `Чек ${type} обработан успешно (ID: ${request.custom_id})`,
      {
        request: request,
        response: response,
        type: type,
      }
    );
  } else {
    addLog("error", `Ошибка обработки чека ${type}: ${error}`, {
      request: request,
      error: error,
      type: type,
    });
  }

  // Обновляем статистику после обработки
  loadStats();
}

// Добавление лога
function addLog(type, message, data = null) {
  const timestamp = new Date().toLocaleString("ru-RU");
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
  showNotification("Логи очищены!", "success");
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
        border-radius: 4px;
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

// Глобальные функции для HTML
window.checkServerStatus = checkServerStatus;
window.clearLogs = clearLogs;
window.resetStats = resetStats;

// Добавляем первый лог при запуске
addLog("success", "Приложение запущено", {
  version: "1.0.0",
  timestamp: new Date().toISOString(),
  features: [
    "Обработка чеков продажи",
    "Обработка чеков возврата",
    "Мониторинг статистики",
    "Проверка здоровья API",
  ],
});
