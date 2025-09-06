import { Database } from 'sqlite3';
import { promises as fs } from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { promisify } from 'util';
import { Contact, AudioFile, TranscriptionResult } from './types.js';

export class AudioManager {
  private dbPath: string;
  private mediaPath: string;
  private localwhisperPath: string;
  private db: Database | null = null;

  constructor() {
    const homeDir = process.env.HOME || '';
    this.dbPath = path.join(
      homeDir,
      'Library/Group Containers/group.net.whatsapp.WhatsApp.shared/ChatStorage.sqlite'
    );
    this.mediaPath = path.join(
      homeDir,
      'Library/Group Containers/group.net.whatsapp.WhatsApp.shared/Message/Media'
    );
    this.localwhisperPath = path.join(homeDir, 'projects/localwhisper/index.js');
  }

  async initialize(): Promise<void> {
    console.error('Initializing AudioManager...');
    
    // Check if WhatsApp data exists
    try {
      await fs.access(this.dbPath);
      await fs.access(this.mediaPath);
      console.error('WhatsApp data found');
    } catch (error) {
      console.error('Error: WhatsApp data not found', error);
      throw new Error('WhatsApp data not accessible');
    }

    // Initialize database connection
    await this.connectDatabase();
  }

  private async connectDatabase(): Promise<void> {
    const sqlite3 = await import('sqlite3');
    const { Database } = sqlite3.default || sqlite3;
    
    return new Promise((resolve, reject) => {
      this.db = new Database(this.dbPath, (err) => {
        if (err) {
          console.error('Database connection error:', err);
          reject(err);
        } else {
          console.error('Database connected');
          resolve();
        }
      });
    });
  }

  async getContacts(searchTerm?: string): Promise<Contact[]> {
    if (!this.db) throw new Error('Database not initialized');

    let query = `
      SELECT DISTINCT 
        ZCONTACTJID as jid,
        ZPARTNERNAME as name,
        ZLASTMESSAGEDATE as lastMessageDate
      FROM ZWACHATSESSION
      WHERE ZPARTNERNAME IS NOT NULL
      AND ZCONTACTJID NOT LIKE '%@g.us'
      AND ZCONTACTJID NOT LIKE '%@newsletter'
      AND ZCONTACTJID NOT LIKE '%@status'
      AND ZPARTNERNAME NOT LIKE '+%'
    `;

    if (searchTerm) {
      query += ` AND (ZPARTNERNAME LIKE '%${searchTerm}%' OR ZCONTACTJID LIKE '%${searchTerm}%')`;
    }

    query += ' ORDER BY ZLASTMESSAGEDATE DESC LIMIT 100';

    return new Promise((resolve, reject) => {
      this.db!.all(query, [], (err, rows: any[]) => {
        if (err) {
          console.error('Query error:', err);
          reject(err);
        } else {
          const contacts = rows.map(row => ({
            jid: row.jid,
            name: row.name,
            lastMessageDate: row.lastMessageDate ? 
              new Date((row.lastMessageDate + 978307200) * 1000).toISOString() : 
              undefined
          }));
          resolve(contacts);
        }
      });
    });
  }

  async getAudioFiles(contactJid: string, limit: number = 10): Promise<AudioFile[]> {
    const contactFolder = path.join(this.mediaPath, contactJid);
    
    try {
      await fs.access(contactFolder);
    } catch {
      console.error(`No media folder for contact: ${contactJid}`);
      return [];
    }

    const audioExtensions = ['.opus', '.m4a', '.mp3', '.aac', '.wav'];
    const audioFiles: AudioFile[] = [];

    async function scanDirectory(dir: string): Promise<void> {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory()) {
          await scanDirectory(fullPath);
        } else if (audioExtensions.some(ext => entry.name.toLowerCase().endsWith(ext))) {
          const stats = await fs.stat(fullPath);
          audioFiles.push({
            path: fullPath,
            filename: entry.name,
            sizeMB: stats.size / (1024 * 1024),
            modifiedDate: stats.mtime.toISOString(),
            contactJid
          });
        }
      }
    }

    await scanDirectory(contactFolder);
    
    // Sort by modification date (newest first) and limit
    audioFiles.sort((a, b) => b.modifiedDate.localeCompare(a.modifiedDate));
    
    return audioFiles.slice(0, limit);
  }

  async findContactByName(name: string): Promise<Contact | null> {
    const contacts = await this.getContacts(name);
    
    // Try exact match first
    let contact = contacts.find(c => 
      c.name.toLowerCase() === name.toLowerCase()
    );
    
    // If no exact match, try partial match
    if (!contact && contacts.length > 0) {
      contact = contacts[0];
    }
    
    return contact || null;
  }

  async transcribeAudio(audioPath: string): Promise<TranscriptionResult> {
    // Check if localwhisper exists
    try {
      await fs.access(this.localwhisperPath);
    } catch {
      return {
        audioPath,
        text: '',
        timestamp: new Date().toISOString(),
        error: 'localwhisper not found'
      };
    }

    return new Promise((resolve) => {
      const process = spawn('node', [this.localwhisperPath, audioPath]);
      let output = '';
      let error = '';

      process.stdout.on('data', (data) => {
        output += data.toString();
      });

      process.stderr.on('data', (data) => {
        error += data.toString();
      });

      process.on('close', (code) => {
        if (code === 0) {
          // Parse the output to extract transcription
          const lines = output.split('\n');
          const transcriptionLine = lines.find(line => 
            !line.startsWith('[') && line.trim().length > 0
          );
          
          resolve({
            audioPath,
            text: transcriptionLine || output.trim(),
            timestamp: new Date().toISOString()
          });
        } else {
          resolve({
            audioPath,
            text: '',
            timestamp: new Date().toISOString(),
            error: error || 'Transcription failed'
          });
        }
      });
    });
  }

  async close(): Promise<void> {
    if (this.db) {
      return new Promise((resolve) => {
        this.db!.close(() => {
          console.error('Database closed');
          resolve();
        });
      });
    }
  }
}