# Remix MCP Server

An MCP (Model Context Protocol) server that provides Remix.js framework documentation and context to Claude Code and other MCP-compatible AI assistants.

## Features

- 🚀 **Automatic Context Detection**: Detects when you're working on a Remix project
- 📚 **Comprehensive Documentation**: Provides detailed Remix.js reference documentation
- 🔍 **Smart Keyword Detection**: Recognizes Remix-related terms in your messages
- 🏃 **Persistent Process**: Runs continuously with PM2 process manager
- 📝 **Extensive Logging**: Debug and monitor server activity

## Architecture

The server uses the MCP protocol to communicate with AI assistants via stdio (standard input/output):

```
Claude Code <--[JSON-RPC 2.0 via stdio]--> MCP Server <--[File System]--> Remix Docs
```

### Components

1. **Server Core** (`server.ts`): Main MCP server implementation
2. **Context Detector** (`detector.ts`): Detects Remix projects and keywords
3. **Resource Manager** (`resources.ts`): Manages documentation resources
4. **Logger** (`logger.ts`): Handles logging and debugging

## Installation

### Quick Install

```bash
cd mcp-remix-server
./install.sh
```

This will:
- Install dependencies
- Build TypeScript code
- Install PM2 (if needed)
- Start the server
- Configure it to run persistently

### Manual Installation

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Install PM2 globally
npm install -g pm2

# Start with PM2
pm2 start ecosystem.config.js --env production
```

## Configuration

### Claude Code Integration

Add this to your Claude Code configuration file:

```json
{
  "mcpServers": {
    "remix-context": {
      "command": "node",
      "args": ["/path/to/mcp-remix-server/dist/server.js"],
      "env": {
        "PROJECT_PATH": "/path/to/your/remix/project",
        "DEBUG": "false"
      }
    }
  }
}
```

Or use the Claude CLI:

```bash
claude mcp add remix-context -- node /path/to/mcp-remix-server/dist/server.js
```

### Environment Variables

- `PROJECT_PATH`: Path to your Remix project (default: current working directory)
- `DEBUG`: Enable debug logging (default: false)

## Usage

### Starting the Server

```bash
./start.sh
```

### Stopping the Server

```bash
./stop.sh
```

### Checking Status

```bash
./status.sh
# or
pm2 status remix-mcp-server
```

### Viewing Logs

```bash
pm2 logs remix-mcp-server
# or
tail -f logs/server.log
```

## How It Works

1. **Detection Phase**: The server checks if the current project is a Remix project by:
   - Looking for `@remix-run` packages in package.json
   - Checking for `app/routes` directory structure
   - Looking for `remix.config.js/ts` files

2. **Context Analysis**: When Claude Code sends a message, the server:
   - Analyzes the message for Remix-related keywords
   - Checks if you're editing Remix route files
   - Determines if documentation should be provided

3. **Resource Provision**: If context is relevant, the server:
   - Exposes the Remix documentation as a resource
   - Claude Code can then access this documentation
   - The documentation is injected into the AI's context

## Development

### Running in Development Mode

```bash
npm run dev
```

### Building

```bash
npm run build
```

### Project Structure

```
mcp-remix-server/
├── src/
│   ├── server.ts         # Main MCP server
│   ├── detector.ts       # Remix context detection
│   ├── resources.ts      # Resource management
│   ├── logger.ts         # Logging system
│   └── types.ts          # TypeScript types
├── docs/
│   └── remix-reference.md # Remix documentation
├── dist/                  # Compiled JavaScript
├── logs/                  # Server logs
├── ecosystem.config.js    # PM2 configuration
├── package.json
├── tsconfig.json
└── *.sh                   # Management scripts
```

## Troubleshooting

### Server Not Starting

1. Check if PM2 is installed:
   ```bash
   pm2 --version
   ```

2. Check logs for errors:
   ```bash
   pm2 logs remix-mcp-server --lines 50
   ```

3. Ensure TypeScript is built:
   ```bash
   npm run build
   ```

### Claude Code Not Detecting Server

1. Verify server is running:
   ```bash
   pm2 status
   ```

2. Check Claude Code configuration
3. Restart Claude Code after configuration changes

### Documentation Not Appearing

1. Verify you're in a Remix project
2. Check if Remix keywords are being used
3. Enable debug mode to see detection logic:
   ```bash
   pm2 stop remix-mcp-server
   pm2 start ecosystem.config.js --env development
   ```

## Keywords Detected

The server recognizes these Remix-related terms:
- remix, loader, action
- useFetcher, useLoaderData, useActionData
- useNavigation, useSubmit, Form
- meta function, ErrorBoundary
- routes, @remix-run
- LoaderFunctionArgs, ActionFunctionArgs
- MetaFunction, HeadersFunction
- defer, Outlet

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## Support

For issues or questions, please check the logs first:
```bash
pm2 logs remix-mcp-server --lines 100
```

Enable debug mode for more detailed logging:
```bash
pm2 restart remix-mcp-server --env development
```