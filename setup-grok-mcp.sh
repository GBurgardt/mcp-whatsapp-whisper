#!/bin/bash

# Script para configurar MCP de WhatsApp en cualquier proyecto con grok-cli

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Crear directorio .grok si no existe
if [ ! -d ".grok" ]; then
    mkdir -p .grok
    echo -e "${GREEN}✓${NC} Creado directorio .grok"
fi

# Verificar si ya existe settings.json
if [ -f ".grok/settings.json" ]; then
    # Backup del archivo existente
    cp .grok/settings.json .grok/settings.json.backup
    echo -e "${YELLOW}⚠${NC}  Backup creado: .grok/settings.json.backup"
    
    # Leer el modelo actual si existe
    CURRENT_MODEL=$(cat .grok/settings.json | grep -o '"model"[[:space:]]*:[[:space:]]*"[^"]*"' | cut -d'"' -f4)
    if [ -z "$CURRENT_MODEL" ]; then
        CURRENT_MODEL="grok-3-fast"
    fi
else
    CURRENT_MODEL="grok-3-fast"
fi

# Crear o actualizar settings.json con MCP de WhatsApp
cat > .grok/settings.json << EOF
{
  "model": "$CURRENT_MODEL",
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

echo -e "${GREEN}✓${NC} Configuración MCP de WhatsApp agregada a .grok/settings.json"

# Verificar la configuración
echo -e "\n${GREEN}Verificando configuración...${NC}"
grok mcp list

echo -e "\n${GREEN}✨ Listo!${NC} Ahora puedes usar comandos como:"
echo "  grok"
echo "  grok --prompt \"transcribe el último audio de mamá\""
echo "  grok --prompt \"busca audios de hoy\""