#!/bin/bash

echo "🛑 Stopping Remix MCP Server..."

# Stop the PM2 process
pm2 stop remix-mcp-server

echo "✅ Server stopped!"
echo "📊 Check status: pm2 status"