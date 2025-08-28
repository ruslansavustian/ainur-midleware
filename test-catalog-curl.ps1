# PowerShell скрипт для тестирования PUT запроса к кассе

Write-Host "🚀 Отправляем запрос на обновление товара в кассе через curl..." -ForegroundColor Green

$headers = @{
    "accept" = "application/json, text/plain, */*"
    "accept-encoding" = "gzip, deflate, br, zstd"
    "accept-language" = "en-US,en;q=0.9,nl;q=0.8"
    "content-type" = "application/json;charset=UTF-8"
    "origin" = "https://web.ainur.app"
    "referer" = "https://web.ainur.app/card/catalog/list/m/update/68b051a64e4ebc3d370ad13f"
    "sec-ch-ua" = '"Not)A;Brand";v="8", "Chromium";v="138", "Google Chrome";v="138"'
    "sec-ch-ua-mobile" = "?0"
    "sec-ch-ua-platform" = '"Windows"'
    "sec-fetch-dest" = "empty"
    "sec-fetch-mode" = "cors"
    "sec-fetch-site" = "same-origin"
    "user-agent" = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36"
    "cookie" = "connect.sid=s%3A_tDQXpgS-KNLIJ_fUPtvDTyfPJYdzy-d.rusoQsqZJlM8xS%2FzuY6C8Tc2EbduGd5FQVIh7iYDweE; _ga=GA1.1.2040983405.1756386310; dashly_session=mu1d9vtcxqii283n3fo652u3tnto9mvz; dashly_session_started=1; dashly_device_guid=cd8cdc37-ee2d-439c-ad5e-f6b37b20b7cd; dashly_realtime_services_transport=wss; _gcl_au=1.1.1426460399.1756386309.526111229.1756386311.1756386310; ls.auth=true; company_id=5ad416093ce7d5e84f8b47b2; dashly_uid=1169245455058469633; dashly_auth_token=user.1169245455058469633.4632-9fca0bbe9841aae8b5ce6e1d407.fb3a74dcd19e81f72fc919639564a5fdc997dd459c651ac4; _ga_L45SE74JW1=GS2.1.s1756386309`$o1`$g1`$t1756386341`$j28`$l0`$h0; _ga_8YEDP2SNKR=GS2.1.s1756384415`$o31`$g1`$t1756386341`$j27`$l0`$h0"
}

$body = @{
    "PLU_code" = ""
    "barcode" = "2021836000000"
    "categories" = @()
    "code" = "21836"
    "component" = @()
    "container" = @()
    "cost" = 0
    "created" = 1756385702
    "created_ms" = 1756385702.314
    "deleted" = $false
    "discount" = 5
    "excisable" = $false
    "free_price" = $false
    "id_group" = "0"
    "is_weighed" = $false
    "marking_type" = ""
    "min_qty" = 0
    "name" = "Бут Пива"
    "odate" = $null
    "oldStock" = @{}
    "packs" = @()
    "pic" = @()
    "price" = 0
    "purchase" = 0
    "sku" = "321"
    "stock" = @{
        "5ad4160a3ce7d5e84f8b47b4" = 0
    }
    "store_prices" = @{}
    "tax_free" = $true
    "taxes" = @()
    "type" = "inventory"
    "ua2_marking_type" = "11"
    "ua_checkbox_taxcode" = @(4)
    "ua_marking_type" = "3213"
    "unit" = "шт"
    "updated" = 1756385983
    "uuid" = "c1427f43-4db1-450a-b9c2-fee80f6306b0"
    "_app" = "WAPP"
    "_client" = "5ad416093ce7d5e84f8b47b2"
    "_id" = "68b051a64e4ebc3d370ad13f"
    "_user" = "5ad416093ce7d5e84f8b47b1"
} | ConvertTo-Json -Depth 10

$url = "https://web.ainur.app/proxy/?path=%2Fdata%2F5ad416093ce7d5e84f8b47b2%2Fcatalog%2F68b051a64e4ebc3d370ad13f&api=v3&timezone=10800"

try {
    Write-Host "📦 Товар: Бут Пива" -ForegroundColor Yellow
    Write-Host "🏷️ Код: 21836" -ForegroundColor Yellow
    Write-Host "🏷️ ua_checkbox_taxcode: [4]" -ForegroundColor Yellow
    Write-Host ""
    
    $response = Invoke-RestMethod -Uri $url -Method PUT -Headers $headers -Body $body -ContentType "application/json;charset=UTF-8"
    
    Write-Host "✅ УСПЕШНЫЙ ОТВЕТ:" -ForegroundColor Green
    Write-Host "📋 Полный ответ:" -ForegroundColor Cyan
    $response | ConvertTo-Json -Depth 10
    
} catch {
    Write-Host "❌ ОШИБКА:" -ForegroundColor Red
    Write-Host "📄 Сообщение: $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.Exception.Response) {
        Write-Host "📊 Статус: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "📄 Тело ответа: $responseBody" -ForegroundColor Red
    }
}

Write-Host "✅ Запрос завершен!" -ForegroundColor Green
