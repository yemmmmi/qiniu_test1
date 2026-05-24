@echo off
chcp 65001 >nul
echo ========================================
echo   语音输入法 - 一键启动
echo ========================================
echo.

:: 检查 Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js
    pause
    exit /b 1
)

:: 检查 Python
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Python，请先安装 Python
    pause
    exit /b 1
)

:: 安装前端依赖（如果 node_modules 不存在）
if not exist "frontend\node_modules" (
    echo [前端] 首次运行，正在安装依赖...
    cd frontend
    call npm install
    cd ..
    echo [前端] 依赖安装完成
    echo.
)

:: 安装后端依赖
echo [后端] 检查依赖...
cd backend
pip install -r requirements.txt -q >nul 2>nul
cd ..

:: 检查后端 .env 文件
if not exist "backend\.env" (
    echo [提示] 未检测到 backend\.env 文件
    echo [提示] 已复制 .env.example，Whisper 功能需要配置 OPENAI_API_KEY
    copy backend\.env.example backend\.env >nul
    echo.
)

:: 启动后端（新窗口）
echo [后端] 启动 FastAPI 服务...
start "语音输入法-后端" cmd /k "cd backend && uvicorn app.main:app --reload"

:: 等待后端启动
timeout /t 2 /nobreak >nul

:: 启动前端（新窗口）
echo [前端] 启动 Vite 开发服务器...
start "语音输入法-前端" cmd /k "cd frontend && npm run dev"

:: 等待前端启动
timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo   启动完成！
echo   前端: http://localhost:5173
echo   后端: http://localhost:8000
echo   API 文档: http://localhost:8000/docs
echo ========================================
echo.
echo 按任意键打开浏览器...
pause >nul

:: 打开浏览器
start http://localhost:5173
