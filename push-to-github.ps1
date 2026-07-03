# ========================================
# PhishGuard AI — Push to GitHub Script
# ========================================

Write-Host "`n🚀 PhishGuard AI Deployment - GitHub Push" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Get GitHub Personal Access Token
Write-Host "📝 First, you need a GitHub Personal Access Token" -ForegroundColor Yellow
Write-Host "   1. Open: https://github.com/settings/tokens/new" -ForegroundColor Gray
Write-Host "   2. Note: phishguard-deploy" -ForegroundColor Gray
Write-Host "   3. Scopes: Check 'repo' and 'workflow'" -ForegroundColor Gray
Write-Host "   4. Click 'Generate token' and copy it`n" -ForegroundColor Gray

$token = Read-Host "Paste your GitHub Personal Access Token here"

if ([string]::IsNullOrWhiteSpace($token)) {
    Write-Host "`n❌ No token provided. Exiting..." -ForegroundColor Red
    exit 1
}

Write-Host "`n🔐 Token received!" -ForegroundColor Green

# Get GitHub username
$username = Read-Host "`nEnter your GitHub username (e.g., Prashant12977)"

if ([string]::IsNullOrWhiteSpace($username)) {
    Write-Host "`n❌ No username provided. Exiting..." -ForegroundColor Red
    exit 1
}

# Get repository name
Write-Host "`n📦 What should the repository be called?" -ForegroundColor Yellow
Write-Host "   Suggestion: phishguard-ai" -ForegroundColor Gray
$repoName = Read-Host "Repository name (press Enter for 'phishguard-ai')"

if ([string]::IsNullOrWhiteSpace($repoName)) {
    $repoName = "phishguard-ai"
}

Write-Host "`n✅ Using repository: $username/$repoName" -ForegroundColor Green

# Confirm
Write-Host "`n⚠️  This will:" -ForegroundColor Yellow
Write-Host "   • Update remote URL to: https://github.com/$username/$repoName.git" -ForegroundColor Gray
Write-Host "   • Push all your code to GitHub" -ForegroundColor Gray
$confirm = Read-Host "`nContinue? (y/n)"

if ($confirm -ne 'y' -and $confirm -ne 'Y') {
    Write-Host "`n❌ Cancelled by user." -ForegroundColor Red
    exit 0
}

# Update remote URL with token
Write-Host "`n🔧 Configuring Git remote..." -ForegroundColor Cyan
$remoteUrl = "https://$token@github.com/$username/$repoName.git"
git remote set-url origin $remoteUrl

if ($LASTEXITCODE -ne 0) {
    Write-Host "`n❌ Failed to update remote URL" -ForegroundColor Red
    exit 1
}

# Push to GitHub
Write-Host "`n📤 Pushing to GitHub..." -ForegroundColor Cyan
Write-Host "   This may take 30-60 seconds...`n" -ForegroundColor Gray

git push -u origin main 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ SUCCESS! Code pushed to GitHub!" -ForegroundColor Green
    Write-Host "`n🌐 Your repository:" -ForegroundColor Cyan
    Write-Host "   https://github.com/$username/$repoName`n" -ForegroundColor White
    
    # Clean up: remove token from remote URL for security
    Write-Host "🔒 Removing token from Git config for security..." -ForegroundColor Yellow
    git remote set-url origin "https://github.com/$username/$repoName.git"
    
    Write-Host "`n📋 Next Steps:" -ForegroundColor Cyan
    Write-Host "   1. Open DEPLOYMENT.md for full deployment guide" -ForegroundColor Gray
    Write-Host "   2. Set up MongoDB Atlas (free)" -ForegroundColor Gray
    Write-Host "   3. Deploy backend to Render (free)" -ForegroundColor Gray
    Write-Host "   4. Deploy AI service to Render (free)" -ForegroundColor Gray
    Write-Host "   5. Deploy frontend to Vercel (free)" -ForegroundColor Gray
    Write-Host "   6. Configure GitHub Secrets for auto-deployment`n" -ForegroundColor Gray
    
    Write-Host "🚀 Your app will be live in ~15 minutes!" -ForegroundColor Green
    
} else {
    Write-Host "`n❌ Push failed!" -ForegroundColor Red
    Write-Host "`nPossible reasons:" -ForegroundColor Yellow
    Write-Host "   • Repository doesn't exist yet → Create it at: https://github.com/new" -ForegroundColor Gray
    Write-Host "   • Invalid token → Generate new token at: https://github.com/settings/tokens/new" -ForegroundColor Gray
    Write-Host "   • Wrong username → Check your GitHub profile`n" -ForegroundColor Gray
    
    # Clean up token
    git remote set-url origin "https://github.com/$username/$repoName.git"
    exit 1
}
