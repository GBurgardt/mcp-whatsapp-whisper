# Configuración Global de WhatsApp MCP para grok-cli

## ⚠️ Limitación de grok-cli

**grok-cli solo soporta configuraciones MCP a nivel de proyecto** (en `.grok/settings.json`), no de forma global en `~/.grok/user-settings.json`.

## ✅ Solución: Alias Global

He creado una solución con un script wrapper y alias global:

### 1. Script Wrapper (`grok-whatsapp.sh`)
- Crea automáticamente la configuración MCP cuando la necesitas
- Funciona desde cualquier directorio
- Limpia la configuración temporal después de usar

### 2. Alias Global Configurado
```bash
alias grok-wa='/Users/germanburgardt/projects/mcp-whatsapp-whisper/grok-whatsapp.sh'
```

## 📱 Cómo Usar

Desde **cualquier directorio** en tu terminal:

```bash
# Abrir una nueva terminal o recargar configuración
source ~/.zshrc

# Usar grok con WhatsApp MCP
grok-wa

# O con comandos directos
grok-wa --prompt "transcribe el último audio de mamá"
grok-wa --prompt "busca audios de Marianna de hoy"
```

## 🔧 Script de Configuración Local

Si prefieres configurar MCP en un proyecto específico:

```bash
# Ir al proyecto
cd /tu/proyecto

# Ejecutar el script de configuración
/Users/germanburgardt/projects/mcp-whatsapp-whisper/setup-grok-mcp.sh

# Ahora puedes usar grok normalmente en ese proyecto
grok
```

## 📝 Resumen

- **Alias global**: `grok-wa` - Funciona desde cualquier lugar
- **Script setup**: Para proyectos que necesitan configuración permanente
- **Servidor MCP**: Corre en PM2 como `whatsapp-whisper-mcp`

## 🚀 Ejemplos de Uso

```bash
# Transcribir último audio
grok-wa --prompt "dame la transcripción del último audio de mi mamá"

# Buscar audios
grok-wa --prompt "busca los audios de hoy"

# Modo interactivo
grok-wa
```

El servidor MCP de WhatsApp ya está corriendo en PM2 y listo para usar!