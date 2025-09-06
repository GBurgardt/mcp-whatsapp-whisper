export interface Contact {
  jid: string;
  name: string;
  lastMessageDate?: string;
}

export interface AudioFile {
  path: string;
  filename: string;
  sizeMB: number;
  modifiedDate: string;
  contactJid: string;
  contactName?: string;
}

export interface TranscriptionResult {
  audioPath: string;
  text: string;
  timestamp: string;
  error?: string;
}