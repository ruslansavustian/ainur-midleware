# 📖 Руководство по использованию Ainur Middleware

## 🚀 Быстрый старт

### 1. Установка зависимостей

```bash
npm install
```

### 2. Запуск приложения

```bash
# Запуск только Electron приложения
npm run dev

# Запуск с Mock API для тестирования
npm run start-all

# Запуск только Mock API
npm run mock-api
```

### 3. Тестирование

```bash
# Запуск тестов
npm run test
```

## 📡 API для кассы

### Основные эндпоинты

#### Обработка чека продажи

```bash
POST http://localhost:3000/receipt/sell
Content-Type: application/json

{
  "custom_id": "receipt-123",
  "goods": [
    {
      "code": "PROD001",
      "name": "Товар 1",
      "price": 10000,  // 100 грн в копейках
      "quantity": 1000, // 10 штук в граммах
      "taxes": [5]     // 5% налог
    }
  ],
  "payments": [
    {
      "type": "CASH",
      "value": 10000,
      "label": "Готівка"
    }
  ],
  "print": true
}
```

#### Обработка чека возврата

```bash
POST http://localhost:3000/receipt/return
Content-Type: application/json

{
  "custom_id": "return-123",
  "original_receipt_id": "receipt-123",
  "goods": [
    {
      "code": "PROD001",
      "name": "Товар 1",
      "price": 10000,
      "quantity": 1000,
      "taxes": [5]
    }
  ],
  "payments": [
    {
      "type": "CASH",
      "value": 10000,
      "label": "Готівка"
    }
  ]
}
```

### Информационные эндпоинты

#### Статус сервера

```bash
GET http://localhost:3000/status
```

#### Проверка здоровья API

```bash
GET http://localhost:3000/health
```

#### Статистика обработки

```bash
GET http://localhost:3000/stats
```

## 🎯 Примеры интеграции

### JavaScript/Node.js

```javascript
const axios = require("axios");

async function sendReceipt(receiptData) {
  try {
    const response = await axios.post(
      "http://localhost:3000/receipt/sell",
      receiptData,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    console.log("Чек обработан:", response.data);
    return response.data;
  } catch (error) {
    console.error(
      "Ошибка обработки чека:",
      error.response?.data || error.message
    );
    throw error;
  }
}

// Пример использования
const receipt = {
  custom_id: `receipt-${Date.now()}`,
  goods: [
    {
      code: "PROD001",
      name: "Хліб",
      price: 2500, // 25 грн
      quantity: 1000, // 1 кг
      taxes: [5],
    },
  ],
  payments: [
    {
      type: "CASH",
      value: 2500,
      label: "Готівка",
    },
  ],
  print: true,
};

sendReceipt(receipt);
```

### Python

```python
import requests
import json

def send_receipt(receipt_data):
    try:
        response = requests.post(
            'http://localhost:3000/receipt/sell',
            json=receipt_data,
            headers={'Content-Type': 'application/json'}
        )
        response.raise_for_status()
        return response.json()
    except requests.exceptions.RequestException as e:
        print(f'Ошибка обработки чека: {e}')
        raise

# Пример использования
receipt = {
    "custom_id": f"receipt-{int(time.time())}",
    "goods": [{
        "code": "PROD001",
        "name": "Хліб",
        "price": 2500,
        "quantity": 1000,
        "taxes": [5]
    }],
    "payments": [{
        "type": "CASH",
        "value": 2500,
        "label": "Готівка"
    }],
    "print": True
}

result = send_receipt(receipt)
print(f'Чек обработан: {result}')
```

### cURL

```bash
# Обработка чека продажи
curl -X POST http://localhost:3000/receipt/sell \
  -H "Content-Type: application/json" \
  -d '{
    "custom_id": "receipt-123",
    "goods": [{
      "code": "PROD001",
      "name": "Хліб",
      "price": 2500,
      "quantity": 1000,
      "taxes": [5]
    }],
    "payments": [{
      "type": "CASH",
      "value": 2500,
      "label": "Готівка"
    }],
    "print": true
  }'

# Проверка статуса
curl http://localhost:3000/status

# Получение статистики
curl http://localhost:3000/stats
```

## ⚙️ Настройка

### Конфигурация API

В интерфейсе приложения можно настроить:

1. **Base URL** - адрес внешнего API
2. **Client Name** - имя клиента для заголовков
3. **Client Version** - версия клиента
4. **Timeout** - таймаут запросов в миллисекундах

### Переменные окружения

```bash
# Порт сервера (по умолчанию 3000)
PORT=3000

# Режим разработки
NODE_ENV=development
```

## 📊 Мониторинг

### Интерфейс приложения

- **Статус сервера** - показывает работает ли middleware
- **Статистика** - количество обработанных запросов
- **Логи** - детальная история всех операций
- **Статус API** - подключение к внешнему API

### API мониторинга

```bash
# Статус сервера
GET /status

# Статистика
GET /stats

# Здоровье API
GET /health
```

## 🚨 Обработка ошибок

### Типичные ошибки

1. **Сервер недоступен**

   - Проверьте, что middleware запущен
   - Убедитесь, что порт 3000 свободен

2. **API недоступен**

   - Проверьте настройки Base URL
   - Убедитесь, что внешний API работает

3. **Некорректные данные**
   - Проверьте формат JSON
   - Убедитесь в наличии обязательных полей

### Формат ответа с ошибкой

```json
{
  "success": false,
  "error": "Описание ошибки",
  "error_code": 500,
  "custom_id": "receipt-123",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

## 🔧 Разработка

### Структура проекта

```
ainur-middleware/
├── main.js              # Главный процесс Electron
├── renderer.js          # Рендерер процесс
├── index.html           # UI интерфейс
├── mock-api-server.js   # Mock API для тестирования
├── test-middleware.js   # Тесты middleware
├── start-all.js         # Скрипт запуска всего
├── package.json         # Зависимости и скрипты
├── README.md            # Документация
└── USAGE.md            # Руководство по использованию
```

### Добавление новых функций

1. **Новый эндпоинт**

   ```javascript
   // В main.js
   expressApp.post("/new-endpoint", async (req, res) => {
     // Логика обработки
   });
   ```

2. **Новый UI элемент**

   ```html
   <!-- В index.html -->
   <div class="card">
     <h2>Новая функция</h2>
     <!-- UI элементы -->
   </div>
   ```

3. **Новая логика**
   ```javascript
   // В renderer.js
   function newFunction() {
     // Логика
   }
   ```

## 📞 Поддержка

При возникновении проблем:

1. **Проверьте логи** в интерфейсе приложения
2. **Убедитесь в доступности** внешнего API
3. **Проверьте корректность** настроек
4. **Запустите тесты** для диагностики

### Полезные команды

```bash
# Проверка статуса
curl http://localhost:3000/status

# Тестирование
npm run test

# Перезапуск
npm run start-all
```

---

**Версия:** 1.0.0  
**Автор:** Ainur  
**Дата:** 2024
