#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ListToolsRequestSchema,
  CallToolRequestSchema,
  ErrorCode,
  McpError
} from '@modelcontextprotocol/sdk/types.js';
import { AudioManager } from './audioManager.js';
import { Contact, AudioFile } from './types.js';

class WhatsAppAudioMCP {
  private server: Server;
  private audioManager: AudioManager;

  constructor() {
    this.server = new Server(
      {
        name: 'whatsapp-audio-mcp',
        version: '1.0.0',
      },
      {
        capabilities: {
          resources: {},
          tools: {},
        },
      }
    );

    this.audioManager = new AudioManager();
    this.setupHandlers();
  }

  private setupHandlers() {
    // Resources handlers
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      console.error('Listing resources');
      return {
        resources: [
          {
            uri: 'whatsapp://contacts',
            name: 'WhatsApp Contacts',
            description: 'List of WhatsApp contacts with audio messages',
            mimeType: 'application/json',
          },
          {
            uri: 'whatsapp://recent/all',
            name: 'Recent Audios',
            description: 'Recent audio messages from all contacts',
            mimeType: 'application/json',
          },
        ],
      };
    });

    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      console.error(`Reading resource: ${request.params.uri}`);
      const uri = request.params.uri;

      if (uri === 'whatsapp://contacts') {
        const contacts = await this.audioManager.getContacts();
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(contacts, null, 2),
            },
          ],
        };
      }

      if (uri === 'whatsapp://recent/all') {
        const contacts = await this.audioManager.getContacts();
        const recentAudios: AudioFile[] = [];
        
        // Get recent audio from top 5 contacts
        for (const contact of contacts.slice(0, 5)) {
          const audios = await this.audioManager.getAudioFiles(contact.jid, 2);
          audios.forEach(audio => {
            audio.contactName = contact.name;
          });
          recentAudios.push(...audios);
        }
        
        // Sort by date
        recentAudios.sort((a, b) => b.modifiedDate.localeCompare(a.modifiedDate));
        
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(recentAudios.slice(0, 10), null, 2),
            },
          ],
        };
      }

      throw new McpError(ErrorCode.InvalidRequest, `Unknown resource: ${uri}`);
    });

    // Tools handlers
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      console.error('Listing tools');
      return {
        tools: [
          {
            name: 'getRecentAudio',
            description: 'Get recent audio files from a contact',
            inputSchema: {
              type: 'object',
              properties: {
                contactName: {
                  type: 'string',
                  description: 'Name of the contact',
                },
                count: {
                  type: 'number',
                  description: 'Number of audio files to retrieve',
                  default: 1,
                },
              },
              required: ['contactName'],
            },
          },
          {
            name: 'searchAudios',
            description: 'Search for audio files by contact name or date',
            inputSchema: {
              type: 'object',
              properties: {
                query: {
                  type: 'string',
                  description: 'Search query (contact name)',
                },
                date: {
                  type: 'string',
                  description: 'Optional date filter (ISO format or relative like "today", "yesterday")',
                },
              },
              required: ['query'],
            },
          },
          {
            name: 'transcribeAudio',
            description: 'Transcribe an audio file using OpenAI Whisper API',
            inputSchema: {
              type: 'object',
              properties: {
                audioPath: {
                  type: 'string',
                  description: 'Path to the audio file',
                },
              },
              required: ['audioPath'],
            },
          },
        ],
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      console.error(`Calling tool: ${request.params.name}`);
      const { name, arguments: args } = request.params;

      switch (name) {
        case 'getRecentAudio': {
          const contactName = args?.contactName as string;
          const count = (args?.count as number) || 1;
          
          console.error(`Getting ${count} recent audio(s) from ${contactName}`);
          
          const contact = await this.audioManager.findContactByName(contactName);
          if (!contact) {
            return {
              content: [
                {
                  type: 'text',
                  text: `Contact "${contactName}" not found`,
                },
              ],
            };
          }
          
          const audios = await this.audioManager.getAudioFiles(contact.jid, count);
          
          if (audios.length === 0) {
            return {
              content: [
                {
                  type: 'text',
                  text: `No audio files found for ${contact.name}`,
                },
              ],
            };
          }
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  contact: contact.name,
                  audios: audios.map(a => ({
                    path: a.path,
                    filename: a.filename,
                    sizeMB: a.sizeMB.toFixed(2),
                    date: a.modifiedDate,
                  })),
                }, null, 2),
              },
            ],
          };
        }

        case 'searchAudios': {
          const query = args?.query as string;
          const dateFilter = args?.date as string;
          
          console.error(`Searching audios: query="${query}", date="${dateFilter}"`);
          
          const contact = await this.audioManager.findContactByName(query);
          if (!contact) {
            return {
              content: [
                {
                  type: 'text',
                  text: `No contact found matching "${query}"`,
                },
              ],
            };
          }
          
          let audios = await this.audioManager.getAudioFiles(contact.jid, 50);
          
          // Apply date filter if provided
          if (dateFilter) {
            const now = new Date();
            let filterDate: Date;
            
            if (dateFilter.toLowerCase() === 'today') {
              filterDate = new Date(now.setHours(0, 0, 0, 0));
            } else if (dateFilter.toLowerCase() === 'yesterday') {
              filterDate = new Date(now.setDate(now.getDate() - 1));
              filterDate.setHours(0, 0, 0, 0);
            } else {
              filterDate = new Date(dateFilter);
            }
            
            audios = audios.filter(a => 
              new Date(a.modifiedDate) >= filterDate
            );
          }
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  contact: contact.name,
                  totalFound: audios.length,
                  audios: audios.slice(0, 10).map(a => ({
                    path: a.path,
                    filename: a.filename,
                    sizeMB: a.sizeMB.toFixed(2),
                    date: a.modifiedDate,
                  })),
                }, null, 2),
              },
            ],
          };
        }

        case 'transcribeAudio': {
          const audioPath = args?.audioPath as string;
          
          console.error(`Transcribing audio: ${audioPath}`);
          
          // Inform that transcription is starting
          console.error('Starting transcription process...');
          console.error('Note: This may take a moment as we convert and process the audio');
          
          const result = await this.audioManager.transcribeAudio(audioPath);
          
          if (result.error) {
            return {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({
                    status: 'error',
                    audioPath: result.audioPath,
                  error: result.error,
                  timestamp: result.timestamp,
                  suggestion: result.error.includes('ffmpeg') ? 
                      'Please install ffmpeg: brew install ffmpeg' : 
                      result.error.includes('OPENAI_API_KEY') ?
                        'Set the OPENAI_API_KEY environment variable with a valid OpenAI key' :
                        'Check that the audio file exists and the OpenAI Whisper API is reachable'
                }, null, 2),
              },
            ],
          };
        }
          
          // Success response with the transcription
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  status: 'success',
                  audioPath: result.audioPath,
                  transcription: result.text,
                  timestamp: result.timestamp,
                  transcriptionLength: result.text.length,
                  message: result.text ? 
                    'Transcription completed successfully' : 
                    'Audio processed but no speech detected'
                }, null, 2),
              },
            ],
          };
        }

        default:
          throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
      }
    });
  }

  async run() {
    console.error('Starting WhatsApp Audio MCP Server...');
    console.error('Node version:', process.version);
    console.error('Working directory:', process.cwd());
    console.error('Script path:', import.meta.url);
    
    try {
      console.error('Initializing AudioManager...');
      await this.audioManager.initialize();
      console.error('AudioManager initialized');
      
      console.error('Creating StdioServerTransport...');
      const transport = new StdioServerTransport();
      
      console.error('Connecting server to transport...');
      await this.server.connect(transport);
      console.error('Server connected and running');
      
      // Keep alive message every 30 seconds
      setInterval(() => {
        console.error('Server is alive at', new Date().toISOString());
      }, 30000);
    } catch (error) {
      console.error('Failed to start server:', error);
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack');
      process.exit(1);
    }
  }
}

// Start the server
console.error('Creating WhatsAppAudioMCP instance...');
const server = new WhatsAppAudioMCP();

console.error('Starting server.run()...');
server.run().catch((error) => {
  console.error('Server error:', error);
  console.error('Error type:', typeof error);
  console.error('Error details:', JSON.stringify(error, null, 2));
  process.exit(1);
});
