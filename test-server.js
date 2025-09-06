#!/usr/bin/env node

// Simple test to verify the server can initialize
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🧪 Testing Remix MCP Server...\n');

const serverPath = path.join(__dirname, 'dist', 'server.js');
const server = spawn('node', [serverPath], {
  env: {
    ...process.env,
    PROJECT_PATH: path.dirname(__dirname),
    DEBUG: 'true'
  }
});

// Send initialization request
const initRequest = JSON.stringify({
  jsonrpc: '2.0',
  method: 'initialize',
  params: {
    protocolVersion: '0.1.0',
    capabilities: {},
    clientInfo: {
      name: 'test-client',
      version: '1.0.0'
    }
  },
  id: 1
}) + '\n';

setTimeout(() => {
  console.log('📤 Sending initialization request...');
  server.stdin.write(initRequest);
}, 1000);

// Listen for responses
server.stdout.on('data', (data) => {
  console.log('📥 Response:', data.toString());
  
  // After init, request resources
  if (data.toString().includes('remix-context-server')) {
    setTimeout(() => {
      const listRequest = JSON.stringify({
        jsonrpc: '2.0',
        method: 'resources/list',
        id: 2
      }) + '\n';
      
      console.log('📤 Requesting resource list...');
      server.stdin.write(listRequest);
    }, 500);
  }
  
  // After resources list, exit
  if (data.toString().includes('remix://docs/main')) {
    console.log('\n✅ Server is working correctly!');
    console.log('📚 Remix documentation resource is available');
    server.kill();
    process.exit(0);
  }
});

server.stderr.on('data', (data) => {
  console.error('⚠️ Error:', data.toString());
});

// Timeout after 5 seconds
setTimeout(() => {
  console.log('\n⏱️ Test timeout - server might not be responding correctly');
  server.kill();
  process.exit(1);
}, 5000);