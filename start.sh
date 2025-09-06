#!/bin/bash

echo "🚀 Starting Remix MCP Server..."

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

# Check if PM2 is installed
if ! command -v pm2 &> /dev/null; then
    echo "❌ PM2 is not installed. Please run ./install.sh first"
    exit 1
fi

# Check if built
if [ ! -d "dist" ]; then
    echo "📦 Building project first..."
    npm run build
fi

# Start or restart the server
pm2 stop remix-mcp-server 2>/dev/null || true
pm2 start ecosystem.config.js --env production

echo "✅ Server started!"
echo "📊 Check status: pm2 status"
echo "📜 View logs: pm2 logs remix-mcp-server"