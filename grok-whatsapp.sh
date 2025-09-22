#!/bin/bash

# Wrapper para usar grok con WhatsApp MCP desde cualquier lugar

# Guardar el directorio actual
ORIGINAL_DIR=$(pwd)

# Crear directorio temporal si no existe configuración local
if [ ! -f ".grok/settings.json" ]; then
    # Crear configuración temporal
    mkdir -p .grok
    cat > .grok/settings.json << 'EOF'
{
  "model": "grok-3-fast",
  "mcpServers": {
    "whatsapp-audio": {
      "name": "whatsapp-audio",
      "transport": {
        "type": "stdio",
        "command": "node",
        "args": [
          "/Users/germanburgardt/projects/mcp-whatsapp-whisper/dist/server.js"
        ],
        "env": {}
      }
    }
  }
}
EOF
    TEMP_CONFIG=true
fi

# Ejecutar grok con todos los argumentos pasados
grok "$@"

# Limpiar configuración temporal si la creamos
if [ "$TEMP_CONFIG" = true ]; then
    rm -rf .grok
fi