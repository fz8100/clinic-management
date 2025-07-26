@echo off
echo ====================================
echo    CORS Fix Verification Script    
echo ====================================
echo.

echo 1. Setting up environment...
cd /d "C:\Project\clinic-management\backend"

echo 2. Creating development environment file...
if not exist .env (
    copy .env.development .env
    echo ✅ Created .env file with development settings
) else (
    echo ℹ️ .env file already exists
)

echo.
echo 3. Starting backend server...
echo ℹ️ Backend will start on http://localhost:4379
echo ℹ️ Look for CORS configuration logs in the output
echo ℹ️ Press Ctrl+C to stop the server
echo.

start cmd /k "npm run dev"

echo 4. Waiting for server to start...
timeout /t 5 /nobreak > nul

echo.
echo 5. Testing CORS configuration...
echo.

rem Test health endpoint
curl -H "Origin: http://localhost:3000" -v http://localhost:4379/health 2>nul || echo ⚠️ curl not found - install curl or test manually

echo.
echo ====================================
echo Instructions for manual testing:
echo ====================================
echo 1. Open browser to http://localhost:3000 (frontend)
echo 2. Open browser developer tools (F12)
echo 3. Check Network tab for any CORS errors
echo 4. Look for 'Access-Control-Allow-Origin' headers
echo.
echo If you see CORS errors:
echo • Check backend logs for detailed debugging info
echo • Verify frontend is running on port 3000
echo • Check CORS_CONFIGURATION.md for troubleshooting
echo.
echo ✅ CORS fix has been implemented!
echo 📖 See CORS_CONFIGURATION.md for full documentation
echo.
pause