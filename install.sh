#!/bin/bash

echo "🚀 Installing Remix MCP Server..."

# Get the directory of this script
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build the TypeScript code
echo "🔨 Building TypeScript..."
npm run build

# Install PM2 globally if not installed
if ! command -v pm2 &> /dev/null; then
    echo "📦 Installing PM2 globally..."
    npm install -g pm2
fi

# Create logs directory if it doesn't exist
mkdir -p logs

# Stop any existing instance
echo "🛑 Stopping any existing server..."
pm2 stop remix-mcp-server 2>/dev/null || true
pm2 delete remix-mcp-server 2>/dev/null || true

# Start the server with PM2
echo "🚀 Starting server with PM2..."
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Setup startup script (optional - requires sudo on some systems)
echo ""
echo "💡 To make the server start on system boot, run:"
echo "   pm2 startup"
echo "   Then follow the instructions"

echo ""
echo "✅ Installation complete!"
echo ""
echo "📝 To add to Claude Code, add this to your Claude configuration:"
echo ""
echo '  "mcpServers": {'
echo '    "remix-context": {'
echo '      "command": "node",'
echo "      \"args\": [\"$DIR/dist/server.js\"],"
echo '      "env": {'
echo "        \"PROJECT_PATH\": \"$(dirname "$DIR")\""
echo '      }'
echo '    }'
echo '  }'
echo ""
echo "📊 Check server status with: pm2 status"
echo "📜 View logs with: pm2 logs remix-mcp-server"