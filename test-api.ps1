# PowerShell скрипт для тестирования API на 127.0.0.1:9200

$API_BASE_URL = "http://127.0.0.1:9200"

# Функция для тестирования эндпоинта
function Test-Endpoint {
    param(
        [string]$Method,
        [string]$Endpoint,
        [object]$Body = $null
    )
    
    Write-Host "`n🧪 Тестируем $Method $Endpoint" -ForegroundColor Yellow
    
    try {
        $headers = @{
            'Content-Type' = 'application/json'
            'X-Client-Name' = 'Ainur-Middleware'
            'X-Client-Version' = '1.0.0'
        }
        
        $uri = "$API_BASE_URL$Endpoint"
        
        if ($Body) {
            $jsonBody = $Body | ConvertTo-Json -Depth 10
            $response = Invoke-RestMethod -Uri $uri -Method $Method -Headers $headers -Body $jsonBody
        } else {
            $response = Invoke-RestMethod -Uri $uri -Method $Method -Headers $headers
        }
        
        Write-Host "✅ Успешно!" -ForegroundColor Green
        Write-Host "📄 Ответ:" -ForegroundColor Cyan
        $response | ConvertTo-Json -Depth 10 | Write-Host
        
        return $response
    }
    catch {
        Write-Host "❌ Ошибка!" -ForegroundColor Red
        Write-Host "📄 Ошибка: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $statusCode = $_.Exception.Response.StatusCode
            Write-Host "Статус: $statusCode" -ForegroundColor Red
        }
        return $null
    }
}

# Тестовые данные для чека продажи
$testReceiptData = @{
    custom_id = "test-$(Get-Date -Format 'yyyyMMddHHmmss')"
    goods = @(
        @{
            code = "TEST001"
            name = "Тестовый товар 1"
            price = 10000  # 100 грн в копейках
            quantity = 1000  # 10 штук в граммах
            taxes = @(5)  # 5% налог
        },
        @{
            code = "TEST002"
            name = "Тестовый товар 2"
            price = 25000  # 250 грн в копейках
            quantity = 500  # 5 штук в граммах
            taxes = @(20)  # 20% налог
        }
    )
    payments = @(
        @{
            type = "CASH"
            value = 35000  # 350 грн в копейках
            label = "Готівка"
        }
    )
    print = $true
}

Write-Host "🚀 Тестирование API на 127.0.0.1:9200" -ForegroundColor Magenta
Write-Host ("=" * 50) -ForegroundColor Magenta

# Тест 1: Проверка здоровья API
Test-Endpoint -Method "GET" -Endpoint "/api/v1/health"

# Тест 2: Проверка статуса API
Test-Endpoint -Method "GET" -Endpoint "/api/v1/status"

# Тест 3: Обработка чека продажи
Test-Endpoint -Method "POST" -Endpoint "/api/v1/receipt/sell" -Body $testReceiptData

# Тест 4: Обработка чека возврата
$returnData = $testReceiptData.Clone()
$returnData.custom_id = "return-$(Get-Date -Format 'yyyyMMddHHmmss')"
$returnData.original_receipt_id = $testReceiptData.custom_id
Test-Endpoint -Method "POST" -Endpoint "/api/v1/receipt/return" -Body $returnData

Write-Host "`n🎉 Тестирование завершено!" -ForegroundColor Green

