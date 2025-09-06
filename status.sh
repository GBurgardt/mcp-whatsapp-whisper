#!/bin/bash

echo "📊 Remix MCP Server Status"
echo "=========================="
echo ""

# Show PM2 status
pm2 status remix-mcp-server

echo ""
echo "📜 Recent logs:"
echo "=============="
pm2 logs remix-mcp-server --lines 10 --nostream

echo ""
echo "💡 Commands:"
echo "  View full logs: pm2 logs remix-mcp-server"
echo "  Monitor: pm2 monit"
echo "  Restart: ./start.sh"
echo "  Stop: ./stop.sh"