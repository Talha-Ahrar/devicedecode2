# Advanced IndexNow Submission for DeviceDecode.com
# Handles thousands of URLs from your dynamic sitemap

# Configuration
$hostname = "www.devicedecode.com"
$key = "6291beb245c942599334c46de94a757d"
$keyLocation = "https://www.devicedecode.com/6291beb245c942599334c46de94a757d.txt"
$sitemapUrl = "https://www.devicedecode.com/sitemap.xml"

# IndexNow has limits, so we'll batch submissions
$batchSize = 50   # Reduced to avoid errors
$maxUrls = 500    # Reduced for initial testing
$delayBetweenBatches = 10  # Increased delay

Write-Host "🚀 Advanced IndexNow Submission for DeviceDecode" -ForegroundColor Yellow
Write-Host "=====================================" -ForegroundColor Yellow

# Function to extract URLs from sitemap
function Get-SitemapUrls {
    param($sitemapUrl)
    
    try {
        Write-Host "📥 Fetching sitemap from: $sitemapUrl" -ForegroundColor Cyan
        $sitemapContent = Invoke-WebRequest -Uri $sitemapUrl -TimeoutSec 30
        
        # Parse XML to extract URLs
        [xml]$xmlContent = $sitemapContent.Content
        $urls = $xmlContent.urlset.url | ForEach-Object { $_.loc }
        
        Write-Host "✅ Found $($urls.Count) URLs in sitemap" -ForegroundColor Green
        return $urls
    }
    catch {
        Write-Host "❌ Failed to fetch sitemap: $($_.Exception.Message)" -ForegroundColor Red
        return @()
    }
}

# Function to submit URLs in batches
function Submit-UrlBatch {
    param(
        [array]$urlBatch,
        [int]$batchNumber,
        [int]$totalBatches
    )
    
    $body = @{
        host = $hostname
        key = $key
        keyLocation = $keyLocation
        urlList = $urlBatch
    } | ConvertTo-Json -Depth 3
    
    Write-Host "📤 Submitting batch $batchNumber/$totalBatches ($($urlBatch.Count) URLs)..." -ForegroundColor Cyan
    
    try {
        $response = Invoke-RestMethod -Uri "https://api.indexnow.org/IndexNow" -Method Post -Body $body -ContentType "application/json; charset=utf-8" -TimeoutSec 30
        
        Write-Host "  ✅ Batch $batchNumber submitted successfully!" -ForegroundColor Green
        return $true
    }
    catch {
        $statusCode = if($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { "Unknown" }
        $errorMessage = $_.Exception.Message
        
        Write-Host "  ❌ Batch $batchNumber failed - Status: $statusCode" -ForegroundColor Red
        Write-Host "  📄 Error: $errorMessage" -ForegroundColor Yellow
        
        # Handle specific errors
        if ($statusCode -eq 429) {
            Write-Host "  💡 Rate limited - waiting longer..." -ForegroundColor Magenta
            Start-Sleep -Seconds 30
        }
        return $false
    }
}

# Function to prioritize URLs for submission
function Get-PriorityUrls {
    param([array]$allUrls)
    
    $priorityUrls = @()
    $regularUrls = @()
    
    foreach ($url in $allUrls) {
        # High priority: homepage, main sections, recent content
        if ($url -match "(devicedecode\.com/?`$|/mobiles/?`$|/compare|/news|pixel-10|galaxy|iphone|2025|2024)") {
            $priorityUrls += $url
        }
        else {
            $regularUrls += $url
        }
    }
    
    # Combine priority first, then regular
    $sortedUrls = $priorityUrls + $regularUrls
    $maxIndex = [Math]::Min($maxUrls - 1, $sortedUrls.Count - 1)
    if ($maxIndex -ge 0) {
        return $sortedUrls[0..$maxIndex]
    }
    return @()
}

# Main execution
try {
    # Step 1: Get URLs from sitemap
    $allUrls = Get-SitemapUrls -sitemapUrl $sitemapUrl
    
    if ($allUrls.Count -eq 0) {
        Write-Host "❌ No URLs found. Exiting." -ForegroundColor Red
        exit 1
    }
    
    # Step 2: Prioritize and limit URLs
    $urlsToSubmit = Get-PriorityUrls -allUrls $allUrls
    Write-Host "📋 Selected $($urlsToSubmit.Count) URLs for submission (max: $maxUrls)" -ForegroundColor Cyan
    
    # Step 3: Submit in batches
    $totalBatches = [Math]::Ceiling($urlsToSubmit.Count / $batchSize)
    $successfulBatches = 0
    $failedBatches = 0
    
    Write-Host "`n🔄 Starting batch submissions..." -ForegroundColor Yellow
    
    for ($i = 0; $i -lt $urlsToSubmit.Count; $i += $batchSize) {
        $endIndex = [Math]::Min($i + $batchSize - 1, $urlsToSubmit.Count - 1)
        $batch = $urlsToSubmit[$i..$endIndex]
        $batchNumber = [Math]::Floor($i / $batchSize) + 1
        
        $success = Submit-UrlBatch -urlBatch $batch -batchNumber $batchNumber -totalBatches $totalBatches
        
        if ($success) { $successfulBatches++ } else { $failedBatches++ }
        
        # Delay between batches to avoid rate limiting
        if ($batchNumber -lt $totalBatches) {
            Write-Host "  ⏳ Waiting $delayBetweenBatches seconds..." -ForegroundColor Gray
            Start-Sleep -Seconds $delayBetweenBatches
        }
    }
    
    # Summary
    Write-Host "`n📊 SUBMISSION SUMMARY" -ForegroundColor Yellow
    Write-Host "=====================================" -ForegroundColor Yellow
    Write-Host "✅ Successful batches: $successfulBatches" -ForegroundColor Green
    Write-Host "❌ Failed batches: $failedBatches" -ForegroundColor Red
    Write-Host "📊 URLs submitted: $($successfulBatches * $batchSize)" -ForegroundColor Cyan
    Write-Host "🔗 Total URLs in sitemap: $($allUrls.Count)" -ForegroundColor Cyan
    
    if ($successfulBatches -gt 0) {
        Write-Host "`n🎉 IndexNow submission completed successfully!" -ForegroundColor Green
        Write-Host "🔍 Check Bing Webmaster Tools in 24-48 hours" -ForegroundColor Cyan
    }
    
} 
catch {
    Write-Host "❌ Fatal error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test single URL submission
Write-Host "`n🧪 Testing single URL submission..." -ForegroundColor Yellow
$testUrl = "https://www.devicedecode.com"
try {
    $singleUrl = "https://api.indexnow.org/IndexNow?url=" + $testUrl + "&key=" + $key + "&keyLocation=" + $keyLocation
    $response = Invoke-RestMethod -Uri $singleUrl -Method Get -TimeoutSec 15
    Write-Host "✅ Single URL test successful" -ForegroundColor Green
} catch {
    Write-Host "❌ Single URL test failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n🚀 Next steps:" -ForegroundColor Yellow
Write-Host "1. Monitor Bing Webmaster Tools for indexing progress" -ForegroundColor White
Write-Host "2. Submit sitemap to Google Search Console" -ForegroundColor White
Write-Host "3. Check search engines in 1-2 weeks for improved indexing" -ForegroundColor White