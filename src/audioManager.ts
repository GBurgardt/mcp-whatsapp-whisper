import { Database } from 'sqlite3';
import { promises as fs } from 'fs';
import path from 'path';
import { spawn, execSync } from 'child_process';
import { promisify } from 'util';
import os from 'os';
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
    // Normalize the search term (remove accents)
    const normalizeString = (str: string) => {
      return str.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    };
    
    const normalizedSearch = normalizeString(name);
    const contacts = await this.getContacts();
    
    // Try exact match first (with normalization)
    let contact = contacts.find(c => 
      normalizeString(c.name) === normalizedSearch
    );
    
    // If no exact match, try partial match
    if (!contact) {
      contact = contacts.find(c => 
        normalizeString(c.name).includes(normalizedSearch)
      );
    }
    
    // If still no match, try the original search with accents
    if (!contact) {
      const contactsWithSearch = await this.getContacts(name);
      if (contactsWithSearch.length > 0) {
        contact = contactsWithSearch[0];
      }
    }
    
    return contact || null;
  }

  private async convertOpusToMp3(inputPath: string): Promise<string | null> {
    try {
      // Check if ffmpeg is available
      execSync('which ffmpeg', { stdio: 'ignore' });
    } catch {
      console.error('ffmpeg not found. Please install ffmpeg to transcribe opus files.');
      return null;
    }

    const tempDir = os.tmpdir();
    const outputPath = path.join(tempDir, `whatsapp_audio_${Date.now()}.mp3`);
    
    return new Promise((resolve) => {
      const ffmpeg = spawn('ffmpeg', [
        '-i', inputPath,
        '-acodec', 'mp3',
        '-b:a', '128k',
        '-y', // Overwrite output file if exists
        outputPath
      ]);

      let error = '';
      
      ffmpeg.stderr.on('data', (data) => {
        error += data.toString();
      });

      ffmpeg.on('close', (code) => {
        if (code === 0) {
          console.error(`Audio converted successfully: ${outputPath}`);
          resolve(outputPath);
        } else {
          console.error(`FFmpeg conversion failed: ${error}`);
          resolve(null);
        }
      });

      ffmpeg.on('error', (err) => {
        console.error(`FFmpeg error: ${err.message}`);
        resolve(null);
      });
    });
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
        error: 'localwhisper not found at ' + this.localwhisperPath
      };
    }

    let pathToTranscribe = audioPath;
    let tempFile: string | null = null;

    // If the file is opus, convert it to mp3 first
    if (audioPath.toLowerCase().endsWith('.opus')) {
      console.error('Converting opus to mp3 for transcription...');
      tempFile = await this.convertOpusToMp3(audioPath);
      
      if (!tempFile) {
        return {
          audioPath,
          text: '',
          timestamp: new Date().toISOString(),
          error: 'Failed to convert opus file to mp3. Make sure ffmpeg is installed.'
        };
      }
      
      pathToTranscribe = tempFile;
    }

    return new Promise((resolve) => {
      console.error(`Starting transcription of: ${pathToTranscribe}`);
      const process = spawn('node', [this.localwhisperPath, pathToTranscribe]);
      let output = '';
      let error = '';

      process.stdout.on('data', (data) => {
        output += data.toString();
      });

      process.stderr.on('data', (data) => {
        const line = data.toString();
        error += line;
        // Log progress to stderr for monitoring
        if (line.includes('Transcribiendo') || line.includes('✅')) {
          console.error(line.trim());
        }
      });

      process.on('close', async (code) => {
        // Clean up temp file if it was created
        if (tempFile) {
          try {
            await fs.unlink(tempFile);
            console.error('Temp file cleaned up');
          } catch (e) {
            console.error('Failed to clean up temp file:', e);
          }
        }

        if (code === 0) {
          // Parse the output to extract transcription
          let transcriptionText = '';
          
          // Look for the transcription between the markers
          if (output.includes('TRANSCRIPCIÓN COMPLETA:')) {
            // Extract text between the "TRANSCRIPCIÓN COMPLETA:" section
            const startMarker = 'TRANSCRIPCIÓN COMPLETA:\n============================================================\n';
            const endMarker = '\n============================================================';
            
            const startIndex = output.indexOf(startMarker);
            if (startIndex !== -1) {
              const contentStart = startIndex + startMarker.length;
              const endIndex = output.indexOf(endMarker, contentStart);
              
              if (endIndex !== -1) {
                transcriptionText = output.substring(contentStart, endIndex).trim();
                console.error(`Extracted transcription: ${transcriptionText.substring(0, 100)}...`);
              }
            }
          }
          
          // Fallback: if no transcription found in expected format, try other patterns
          if (!transcriptionText) {
            // Check for transcription in stderr (some versions might output there)
            if (error.includes('TRANSCRIPCIÓN COMPLETA:')) {
              const startMarker = 'TRANSCRIPCIÓN COMPLETA:\n============================================================\n';
              const endMarker = '\n============================================================';
              
              const startIndex = error.indexOf(startMarker);
              if (startIndex !== -1) {
                const contentStart = startIndex + startMarker.length;
                const endIndex = error.indexOf(endMarker, contentStart);
                
                if (endIndex !== -1) {
                  transcriptionText = error.substring(contentStart, endIndex).trim();
                }
              }
            }
          }
          
          // Another fallback: look for lines that are not status messages
          if (!transcriptionText) {
            const lines = output.split('\n');
            for (const line of lines) {
              // Skip known status message patterns
              if (!line.startsWith('[') && 
                  !line.startsWith('📂') && 
                  !line.startsWith('🔍') && 
                  !line.startsWith('⏱️') && 
                  !line.startsWith('✅') && 
                  !line.startsWith('🎤') &&
                  !line.startsWith('📁') &&
                  !line.startsWith('📝') &&
                  !line.startsWith('📊') &&
                  !line.startsWith('✓') &&
                  !line.includes('Transcribiendo') &&
                  !line.includes('============') &&
                  !line.includes('TRANSCRIPCIÓN') &&
                  line.trim().length > 20) { // Likely to be actual transcription if > 20 chars
                transcriptionText = line.trim();
                break;
              }
            }
          }
          
          resolve({
            audioPath,
            text: transcriptionText || 'No transcription text found',
            timestamp: new Date().toISOString()
          });
        } else {
          // Extract meaningful error from stderr
          let errorMessage = 'Transcription failed';
          
          if (error.includes('Error al transcribir')) {
            errorMessage = error.split('Error al transcribir:')[1]?.split('\n')[0]?.trim() || errorMessage;
          } else if (error.includes('BadRequestError')) {
            errorMessage = 'Audio format not supported or API error';
          }
          
          resolve({
            audioPath,
            text: '',
            timestamp: new Date().toISOString(),
            error: errorMessage
          });
        }
      });

      process.on('error', (err) => {
        resolve({
          audioPath,
          text: '',
          timestamp: new Date().toISOString(),
          error: `Failed to start transcription process: ${err.message}`
        });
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