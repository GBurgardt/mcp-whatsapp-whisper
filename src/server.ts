#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  CallToolRequestSchema,
  ErrorCode,
  McpError
} from '@modelcontextprotocol/sdk/types.js';

import { Logger } from './logger.js';
import { RemixDetector } from './detector.js';
import { ResourceManager } from './resources.js';
import { ServerConfig } from './types.js';

class RemixMcpServer {
  private server: Server;
  private logger: Logger;
  private detector: RemixDetector;
  private resourceManager: ResourceManager;
  private config: ServerConfig;

  constructor() {
    // Parse configuration from environment
    this.config = {
      projectPath: process.env.PROJECT_PATH || process.cwd(),
      debug: process.env.DEBUG === 'true'
    };

    // Initialize components
    this.logger = new Logger(this.config.debug);
    this.detector = new RemixDetector(this.config.projectPath, this.logger);
    this.resourceManager = new ResourceManager(this.logger);

    // Initialize MCP server
    this.server = new Server(
      {
        name: 'remix-context-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          resources: {},
          tools: {},
        },
      }
    );

    this.setupHandlers();
    this.logger.info('Remix MCP Server initialized', this.config);
  }

  private setupHandlers() {
    // Handle resource list requests
    this.server.setRequestHandler(ListResourcesRequestSchema, async (request) => {
      this.logger.debug('Handling resources/list request', request);
      
      try {
        // Check if we should provide resources based on context
        const shouldProvide = this.detector.isRemixProject();
        return this.resourceManager.listResources(shouldProvide);
      } catch (error) {
        this.logger.error('Error listing resources', error);
        throw new McpError(
          ErrorCode.InternalError,
          `Failed to list resources: ${error}`
        );
      }
    });

    // Handle resource read requests
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      this.logger.debug('Handling resources/read request', request);
      
      try {
        return this.resourceManager.readResource(request.params.uri);
      } catch (error) {
        this.logger.error('Error reading resource', error);
        throw new McpError(
          ErrorCode.InvalidRequest,
          `Failed to read resource: ${error}`
        );
      }
    });

    // Handle tool calls (for context detection)
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      this.logger.debug('Handling tools/call request', request);
      
      if (request.params.name === 'check_context') {
        const message = request.params.arguments?.message as string;
        const activeFile = request.params.arguments?.activeFile as string;
        
        const context = this.detector.analyzeContext(message, activeFile);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(context, null, 2)
            }
          ]
        };
      }
      
      throw new McpError(
        ErrorCode.MethodNotFound,
        `Unknown tool: ${request.params.name}`
      );
    });

    // Log any errors
    this.server.onerror = (error) => {
      this.logger.error('Server error', error);
    };
  }

  async start() {
    try {
      const transport = new StdioServerTransport();
      await this.server.connect(transport);
      
      this.logger.info('Remix MCP Server started successfully');
      
      // Keep the process alive
      process.on('SIGINT', () => {
        this.logger.info('Shutting down server...');
        process.exit(0);
      });
      
      process.on('SIGTERM', () => {
        this.logger.info('Shutting down server...');
        process.exit(0);
      });
      
    } catch (error) {
      this.logger.error('Failed to start server', error);
      process.exit(1);
    }
  }
}

// Start the server
const server = new RemixMcpServer();
server.start().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});