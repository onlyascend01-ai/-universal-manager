Write-Host "Universal Manager Dev Launcher"
Write-Host "1. Start Core API (Backend)"
Write-Host "2. Start Web Frontend (Vite)"
Write-Host "3. Start Desktop App (Electron Wrapper)"
Write-Host "4. Start TUI (Terminal Interface)"
Write-Host "5. START ALL (Desktop Full Stack)"
Write-Host "-----------------------------"

$choice = Read-Host "Select component to start (1-5)"

switch ($choice) {
    "1" { Set-Location core; node server.js }
    "2" { Set-Location web; npm run dev }
    "3" { Set-Location desktop; npm start }
    "4" { Set-Location tui; npm start }
    "5" { 
        Write-Host "Starting Core API..."
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd core; node server.js"
        
        Write-Host "Starting Web Server..."
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd web; npm run dev"
        
        Start-Sleep -Seconds 5
        
        Write-Host "Starting Desktop App..."
        Set-Location desktop; npm start 
    }
    Default { Write-Host "Invalid selection" }
}
