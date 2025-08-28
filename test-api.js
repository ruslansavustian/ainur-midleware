const axios = require("axios");

const API_BASE_URL = "http://127.0.0.1:9200";

// Тестовые данные для чека продажи
const testReceiptData = {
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
    }
  ],
  payments: [
    {
      type: "CASH",
      value: 35000, // 350 грн в копейках
      label: "Готівка"
    }
  ],
  print: true
};

// Функция для тестирования эндпоинта
async function testEndpoint(method, endpoint, data = null) {
  try {
    console.log(`\n🧪 Тестируем ${method} ${endpoint}`);
    
    const config = {
      method,
      url: `${API_BASE_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Name': 'Ainur-Middleware',
        'X-Client-Version': '1.0.0'
      }
    };

    if (data) {
      config.data = data;
    }

    const response = await axios(config);
    console.log(`✅ Успешно! Статус: ${response.status}`);
    console.log('📄 Ответ:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.log(`❌ Ошибка! Статус: ${error.response?.status || 'Нет ответа'}`);
    console.log('📄 Ошибка:', error.response?.data || error.message);
    return null;
  }
}

// Основная функция тестирования
async function runTests() {
  console.log('🚀 Тестирование API на 127.0.0.1:9200');
  console.log('='.repeat(50));

  // Тест 1: Проверка здоровья API
  await testEndpoint('GET', '/api/v1/health');

  // Тест 2: Проверка статуса API
  await testEndpoint('GET', '/api/v1/status');

  // Тест 3: Обработка чека продажи
  await testEndpoint('POST', '/api/v1/receipt/sell', testReceiptData);

  // Тест 4: Обработка чека возврата
  const returnData = {
    ...testReceiptData,
    custom_id: `return-${Date.now()}`,
    original_receipt_id: testReceiptData.custom_id
  };
  await testEndpoint('POST', '/api/v1/receipt/return', returnData);

  console.log('\n🎉 Тестирование завершено!');
}

// Запуск тестов
runTests().catch(console.error);

