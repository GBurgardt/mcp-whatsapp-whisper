# Configuración del MCP WhatsApp Audio en Cursor

## ✅ Estado Actual

El servidor MCP de WhatsApp Audio ya está:
1. **Configurado en Cursor** - Archivo `~/.cursor/mcp.json` actualizado
2. **Corriendo en PM2** - Proceso `whatsapp-whisper-mcp` activo

## 📋 Verificación en Cursor

### Pasos para activar:

1. **Reiniciar Cursor** completamente (cerrar y volver a abrir)

2. **Ir a configuración MCP:**
   - Settings → Cursor Settings → MCP
   - O buscar "MCP" en la configuración

3. **Buscar el servidor:**
   - Debería aparecer "whatsapp-audio" en la lista
   - Activar el switch si no está activo
   - Debe mostrar un punto verde cuando conecte

## 🧪 Probar el servidor

Una vez activado en Cursor, puedes usar comandos como:
- "Transcribe el último audio de [nombre del contacto]"
- "Busca audios de hoy"
- "Muestra los últimos audios de [contacto]"

## 🔧 Solución de problemas

Si no funciona:

1. **Verificar que el servidor esté corriendo:**
   ```bash
   pm2 status whatsapp-whisper-mcp
   ```

2. **Ver logs del servidor:**
   ```bash
   pm2 logs whatsapp-whisper-mcp
   ```

3. **Reiniciar el servidor si es necesario:**
   ```bash
   pm2 restart whatsapp-whisper-mcp
   ```

4. **Verificar la configuración:**
   ```bash
   cat ~/.cursor/mcp.json | jq '.mcpServers["whatsapp-audio"]'
   ```

## 📝 Configuración actual

```json
{
  "whatsapp-audio": {
    "command": "node",
    "args": ["/Users/germanburgardt/projects/mcp-whatsapp-whisper/dist/server.js"]
  }
}
```

## ⚠️ Nota importante

- Cursor tiene un límite de 40 herramientas MCP activas simultáneamente
- Si tienes muchos servidores MCP, puede que necesites desactivar algunos