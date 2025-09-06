module.exports = {
  apps: [
    {
      name: 'remix-mcp-server',
      script: './dist/server.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '100M',
      env: {
        NODE_ENV: 'production',
        PROJECT_PATH: '/Users/germanburgardt/projects',
        DEBUG: 'false'
      },
      env_development: {
        NODE_ENV: 'development',
        PROJECT_PATH: '/Users/germanburgardt/projects',
        DEBUG: 'true'
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    }
  ]
};