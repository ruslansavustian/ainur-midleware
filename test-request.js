const axios = require('axios');

// Функция для генерации UUID
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Тестовый запрос на продажу
const testRequest = {
  "custom_id": generateUUID(),
  "cashier_name": "Свiтлана",
  "goods": [
    {
      "code": "00544",
      "name": "Хек малюк с/м",
      "barcode": "215",
      "price": 17450,
      "tax": [],
      "uktzed": "",
      "excise_barcodes": null,
      "quantity": 934,
      "is_return": false,
      "discounts": []
    },
    {
      "code": "00398",
      "name": "Пакет одноразовий",
      "barcode": "115",
      "price": 20,
      "tax": [],
      "excise_barcodes": null,
      "quantity": 4000,
      "is_return": false,
      "discounts": []
    },
    {
      "code": "00638",
      "name": "Матіас с/с",
      "barcode": "333",
      "price": 18401,
      "tax": [],
      "excise_barcodes": null,
      "quantity": 374,
      "is_return": false,
      "discounts": []
    },
    {
      "code": "00399",
      "name": "Пакет майка маленький",
      "barcode": "114",
      "price": 50,
      "tax": [],
      "excise_barcodes": null,
      "quantity": 1000,
      "is_return": false,
      "discounts": []
    },
    {
      "code": "00710",
      "name": "Масло Богодухівське 72,5%ж.",
      "barcode": "226",
      "price": 35500,
      "tax": [],
      "uktzed": "",
      "excise_barcodes": null,
      "quantity": 286,
      "is_return": false,
      "discounts": []
    },
    {
      "code": "00737",
      "name": "Сир кисло-молочний 18%ж. \"Фабрика Сиру\"",
      "barcode": "221",
      "price": 7801,
      "tax": [],
      "excise_barcodes": null,
      "quantity": 742,
      "is_return": false,
      "discounts": []
    }
  ],
  "discounts": [],
  "payments": [
    {
      "type": "CASHLESS",
      "value": 39251
    }
  ]
};

async function sendTestRequest() {
  try {
    console.log('🚀 Отправляем тестовый запрос на продажу...');
    console.log('🆔 Custom ID:', testRequest.custom_id);
    console.log('📦 Товары:', testRequest.goods.length, 'позиций');
    console.log('💰 Сумма:', testRequest.payments[0].value / 100, 'грн');
    console.log('💳 Способ оплаты:', testRequest.payments[0].type);
    console.log('');
    
    const response = await axios.post('http://127.0.0.1:9200/api/v1/receipt/sell', testRequest, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      timeout: 30000 // 30 секунд таймаут
    });

    console.log('✅ УСПЕШНЫЙ ОТВЕТ:');
    console.log('📄 ID чека:', response.data.id);
    console.log('🏷️ Фискальный код:', response.data.fiscal_code);
    console.log('📅 Дата:', response.data.fiscal_date);
    console.log('💵 Общая сумма:', response.data.total_sum / 100, 'грн');
    console.log('🔄 Онлайн статус:', response.data.is_online);
    console.log('');
    console.log('📋 Полный ответ:');
    console.log(JSON.stringify(response.data, null, 2));

  } catch (error) {
    console.log('❌ ОШИБКА:');
    if (error.response) {
      console.log('📊 Статус:', error.response.status);
      console.log('📄 Данные:', error.response.data);
    } else if (error.request) {
      console.log('🌐 Сетевая ошибка:', error.message);
    } else {
      console.log('💥 Ошибка:', error.message);
    }
  }
}

// Запускаем тест
sendTestRequest();
