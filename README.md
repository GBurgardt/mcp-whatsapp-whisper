# mcp-whatsapp-whisper

MCP server that transcribes WhatsApp audio messages using local Whisper.

## Requirements

- macOS with WhatsApp Desktop
- [localwhisper](https://github.com/yourusername/localwhisper) installed at `~/projects/localwhisper`
- ffmpeg (`brew install ffmpeg`)

## Install

```bash
npm install
npm run build
```

## Claude Config

Add to your Claude settings:

```json
{
  "mcpServers": {
    "whatsapp": {
      "command": "node",
      "args": ["/path/to/mcp-whatsapp-whisper/dist/server.js"]
    }
  }
}
```

## Tools

- **getRecentAudio**: Get recent audio files from a contact
- **searchAudios**: Search audio files by contact name or date
- **transcribeAudio**: Transcribe audio using localwhisper

## Usage

```
// Get last audio from mom
getRecentAudio(contactName: "mom")

// Search audios from yesterday
searchAudios(query: "john", date: "yesterday")

// Transcribe specific audio
transcribeAudio(audioPath: "/path/to/audio.opus")
```

## License

MIT