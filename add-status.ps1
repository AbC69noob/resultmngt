$filePath = "frontend\src\pages\AdminDashboard.jsx"
$content = Get-Content $filePath -Raw
$content = $content -replace "dob: ''`r`n", "dob: '', status: 'active'`r`n"
Set-Content -Path $filePath -Value $content -NoNewline
Write-Host "Status field added to userForm state"
