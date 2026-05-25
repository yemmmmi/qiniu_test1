@echo off
chcp 65001 >nul
echo ========================================
echo   语音输入法 - 一键启动
echo ========================================
echo.

:: 尝试激活 conda 环境（如果存在）
if exist "%USERPROFILE%\anaconda3\Scripts\activate.bat" (
    call "%USERPROFILE%\anaconda3\Scripts\activate.bat"
)
if exist "%USERPROFILE%\miniconda3\Scripts\activate.bat" (
    call "%USERPROFILE%\miniconda3\Scripts\activate.bat"
)

:: 检查 Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js
    pause
    exit /b 1
)

:: 检查 Python
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Python
    pause
    exit /b 1
)

:: 安装前端依赖
if not exist "frontend\node_modules" (
    echo [前端] 首次运行, 正在安装依赖...
    cd frontend
    call npm install
    cd ..
    echo [前端] 依赖安装完成
    echo.
)

:: 安装后端依赖
echo [后端] 检查依赖...
cd backend
python -m pip install -r requirements.txt -q 2>nul
cd ..

:: 检查后端 .env 文件
if not exist "backend\.env" (
    echo [提示] 未检测到 .env 文件, 已从 .env.example 复制
    copy backend\.env.example backend\.env >nul
    echo.
)

:: 启动后端（新窗口，带 conda 激活）
echo [Whisper] 启动 FastAPI 服务...
if exist "%USERPROFILE%\anaconda3\Scripts\activate.bat" (
    start "Whisper-Proxy" cmd /k "call %USERPROFILE%\anaconda3\Scripts\activate.bat && cd backend && python -m uvicorn app.main:app --reload"
) else (
    start "Whisper-Proxy" cmd /k "cd backend && python -m uvicorn app.main:app --reload"
)

:: 等待后端启动
timeout /t 2 /nobreak >nul

:: 启动 Go 用户服务
where go >nul 2>nul
if %errorlevel% equ 0 (
    echo [用户服务] 启动 Go 用户服务...
    start "User-Service" cmd /k "cd backend\user-service && go run ."
    timeout /t 2 /nobreak >nul
) else (
    echo [提示] 未检测到 Go, 跳过用户服务启动
)

:: 启动前端
echo [前端] 启动 Vite 开发服务器...
start "Voice-Input-Frontend" cmd /k "cd frontend && npm run dev"

:: 等待前端启动
timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo   启动完成!
echo   前端 - http://localhost:5173
echo   Whisper代理 - http://localhost:8000
echo   用户服务 - http://localhost:8080
echo   API文档 - http://localhost:8000/docs
echo ========================================
echo.
echo 按任意键打开浏览器...
pause >nul

start http://localhost:5173
