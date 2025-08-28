// Детальный расчет сумм из запроса
const goods = [
  {
    "code": "00544",
    "name": "Хек малюк с/м",
    "barcode": "215",
    "price": 17450, // 174.50 грн
    "quantity": 934, // 0.934 кг
    "is_return": false,
  },
  {
    "code": "00398",
    "name": "Пакет одноразовий",
    "barcode": "115",
    "price": 20, // 0.20 грн
    "quantity": 4000, // 4 шт
    "is_return": false,
  },
  {
    "code": "00638",
    "name": "Матіас с/с",
    "barcode": "333",
    "price": 18401, // 184.01 грн
    "quantity": 374, // 0.374 кг
    "is_return": false,
  },
  {
    "code": "00399",
    "name": "Пакет майка маленький",
    "barcode": "114",
    "price": 50, // 0.50 грн
    "quantity": 1000, // 1 шт
    "is_return": false,
  },
  {
    "code": "00710",
    "name": "Масло Богодухівське 72,5%ж.",
    "barcode": "226",
    "price": 35500, // 355.00 грн
    "quantity": 286, // 0.286 кг
    "is_return": false,
  },
  {
    "code": "00737",
    "name": "Сир кисло-молочний 18%ж. \"Фабрика Сиру\"",
    "barcode": "221",
    "price": 7801, // 78.01 грн
    "quantity": 742, // 0.742 кг
    "is_return": false,
  }
];

console.log('🧮 ДЕТАЛЬНЫЙ РАСЧЕТ СУММ:');
console.log('=' * 50);

let totalSum = 0;

goods.forEach((item, index) => {
  const priceInGrn = item.price / 100;
  const quantity = item.quantity / 1000; // конвертируем в кг/шт
  const itemSum = (item.price * item.quantity) / 100000; // сумма в грн
  
  console.log(`${index + 1}. ${item.name}`);
  console.log(`   Цена: ${priceInGrn.toFixed(2)} грн`);
  console.log(`   Количество: ${quantity.toFixed(3)} ${quantity >= 1 ? 'шт' : 'кг'}`);
  console.log(`   Сумма: ${itemSum.toFixed(2)} грн`);
  console.log(`   (${item.price} × ${item.quantity} ÷ 100000 = ${itemSum.toFixed(2)})`);
  console.log('');
  
  totalSum += itemSum;
});

console.log('=' * 50);
console.log(`💰 ОБЩАЯ СУММА ТОВАРОВ: ${totalSum.toFixed(2)} грн`);
console.log(`💳 СУММА ОПЛАТЫ В ЗАПРОСЕ: 392.51 грн`);
console.log(`📊 РАЗНИЦА: ${Math.abs(totalSum - 392.51).toFixed(2)} грн`);

// Проверим правильность расчета
const expectedSum = 392.52;
console.log(`🎯 ОЖИДАЕМАЯ СУММА (от налоговой): ${expectedSum} грн`);
console.log(`✅ НАША РАССЧИТАННАЯ СУММА: ${totalSum.toFixed(2)} грн`);

if (Math.abs(totalSum - expectedSum) < 0.01) {
  console.log('✅ РАСЧЕТ ПРАВИЛЬНЫЙ!');
} else {
  console.log('❌ РАСЧЕТ НЕПРАВИЛЬНЫЙ!');
}

// Покажем все суммы в копейках
console.log('\n🔢 СУММЫ В КОПЕЙКАХ:');
goods.forEach((item, index) => {
  const itemSumKop = Math.round((item.price * item.quantity) / 1000);
  console.log(`${index + 1}. ${item.name}: ${itemSumKop} коп`);
});

const totalSumKop = Math.round(totalSum * 100);
console.log(`💰 ОБЩАЯ СУММА: ${totalSumKop} коп (${totalSum.toFixed(2)} грн)`);
