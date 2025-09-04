# Decipher AI Development Startup Script
Write-Host "🚀 Starting Decipher AI Development Environment..." -ForegroundColor Green

# Start backend server in background
Write-Host "`n📡 Starting backend server on port 5001..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location 'D:\App Dev\Decipher\decipher-ai\server'; node index.js"

# Wait a moment for backend to start
Start-Sleep -Seconds 3

# Start frontend development server
Write-Host "🌐 Starting frontend development server on port 3000..." -ForegroundColor Yellow
Write-Host "`n🎉 Your Decipher AI app will be available at: http://localhost:3000" -ForegroundColor Green
Write-Host "📊 Backend API is running at: http://localhost:5001" -ForegroundColor Green
Write-Host "🤖 GPT-4 Turbo integration active!" -ForegroundColor Magenta
Write-Host "`nPress Ctrl+C to stop the servers when you're done." -ForegroundColor Cyan

# Start frontend (this will keep this window open)
npm run dev
