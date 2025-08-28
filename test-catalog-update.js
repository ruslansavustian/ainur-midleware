const axios = require('axios');

// Тестовый запрос для обновления товара в кассе
const catalogUpdateRequest = {
  "PLU_code": "",
  "barcode": "2021836000000",
  "categories": [],
  "code": "21836",
  "component": [],
  "container": [],
  "cost": 0,
  "created": 1756385702,
  "created_ms": 1756385702.314,
  "deleted": false,
  "discount": 5,
  "excisable": false,
  "free_price": false,
  "id_group": "0",
  "is_weighed": false,
  "marking_type": "",
  "min_qty": 0,
  "name": "Бут Пива",
  "odate": null,
  "oldStock": {},
  "packs": [],
  "pic": [],
  "price": 0,
  "purchase": 0,
  "sku": "321",
  "stock": {
    "5ad4160a3ce7d5e84f8b47b4": 0
  },
  "store_prices": {},
  "tax_free": true,
  "taxes": [],
  "type": "inventory",
  "ua2_marking_type": "11",
  "ua_checkbox_taxcode": [4], // ИЗМЕНЕНО: добавлено значение 4
  "ua_marking_type": "3213",
  "unit": "шт",
  "updated": 1756385983,
  "uuid": "c1427f43-4db1-450a-b9c2-fee80f6306b0",
  "_app": "WAPP",
  "_client": "5ad416093ce7d5e84f8b47b2",
  "_id": "68b051a64e4ebc3d370ad13f",
  "_user": "5ad416093ce7d5e84f8b47b1"
};

async function sendCatalogUpdateRequest() {
  try {
    console.log('🚀 Отправляем запрос на обновление товара в кассе...');
    console.log('📦 Товар:', catalogUpdateRequest.name);
    console.log('🏷️ Код:', catalogUpdateRequest.code);
    console.log('📊 Штрихкод:', catalogUpdateRequest.barcode);
    console.log('💰 Цена:', catalogUpdateRequest.price);
    console.log('🏷️ ua_checkbox_taxcode:', catalogUpdateRequest.ua_checkbox_taxcode);
    console.log('');
    
    const response = await axios.put('https://web.ainur.app/proxy/?path=%2Fdata%2F5ad416093ce7d5e84f8b47b2%2Fcatalog%2F68b051a64e4ebc3d370ad13f&api=v3&timezone=10800', catalogUpdateRequest, {
      headers: {
        'Content-Type': 'application/json;charset=UTF-8',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9,nl;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br, zstd',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://web.ainur.app/',
        'Origin': 'https://web.ainur.app'
      },
      timeout: 30000 // 30 секунд таймаут
    });

    console.log('✅ УСПЕШНЫЙ ОТВЕТ:');
    console.log('📄 Статус:', response.status);
    console.log('📅 Дата:', response.headers.date);
    console.log('🔒 ETag:', response.headers.etag);
    console.log('');
    console.log('📋 Полный ответ:');
    console.log(JSON.stringify(response.data, null, 2));

  } catch (error) {
    console.log('❌ ОШИБКА:');
    if (error.response) {
      console.log('📊 Статус:', error.response.status);
      console.log('📄 Заголовки:', error.response.headers);
      console.log('📄 Данные:', error.response.data);
    } else if (error.request) {
      console.log('🌐 Сетевая ошибка:', error.message);
    } else {
      console.log('💥 Ошибка:', error.message);
    }
  }
}

// Запускаем тест
sendCatalogUpdateRequest();
