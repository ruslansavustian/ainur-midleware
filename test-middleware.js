const axios = require("axios");

const BASE_URL = "http://localhost:3000";

// Тестовые данные
const testReceipt = {
  custom_id: `test-${Date.now()}`,
  goods: [
    {
      code: "TEST001",
      name: "Тестовый товар 1",
      price: 10000, // 100 грн в копейках
      quantity: 1000, // 10 штук в граммах
      taxes: [5], // 5% налог
    },
    {
      code: "TEST002",
      name: "Тестовый товар 2",
      price: 25000, // 250 грн в копейках
      quantity: 500, // 5 штук в граммах
      taxes: [20], // 20% налог
    },
  ],
  payments: [
    {
      type: "CASH",
      value: 35000, // 350 грн в копейках
      label: "Готівка",
    },
  ],
  print: true,
};

const testReturn = {
  custom_id: `return-${Date.now()}`,
  original_receipt_id: testReceipt.custom_id,
  goods: [
    {
      code: "TEST001",
      name: "Тестовый товар 1",
      price: 10000,
      quantity: 1000,
      taxes: [5],
    },
  ],
  payments: [
    {
      type: "CASH",
      value: 10000,
      label: "Готівка",
    },
  ],
};

// Функция для тестирования эндпоинта
async function testEndpoint(method, endpoint, data = null) {
  try {
    console.log(`\n🧪 Тестируем ${method} ${endpoint}`);

    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: {
        "Content-Type": "application/json",
      },
    };

    if (data) {
      config.data = data;
    }

    const response = await axios(config);
    console.log(`✅ Успешно! Статус: ${response.status}`);
    console.log("📄 Ответ:", JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.log(`❌ Ошибка! Статус: ${error.response?.status || "Нет ответа"}`);
    console.log("📄 Ошибка:", error.response?.data || error.message);
    return null;
  }
}

// Основная функция тестирования
async function runTests() {
  console.log("🚀 Запуск тестов Ainur Middleware");
  console.log("=" * 50);

  // Тест 1: Проверка статуса сервера
  await testEndpoint("GET", "/status");

  // Тест 2: Проверка здоровья API
  await testEndpoint("GET", "/health");

  // Тест 3: Получение статистики
  await testEndpoint("GET", "/stats");

  // Тест 4: Обработка чека продажи
  await testEndpoint("POST", "/receipt/sell", testReceipt);

  // Тест 5: Обработка чека возврата
  await testEndpoint("POST", "/receipt/return", testReturn);

  // Тест 6: Повторная проверка статистики
  await testEndpoint("GET", "/stats");

  console.log("\n🎉 Тестирование завершено!");
}

// Запуск тестов
runTests().catch(console.error);
