module.exports = {
  apps: [
    {
      name: 'nexsolia',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3010',
      cwd: '/home/lunvia/nexsolia',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        PORT: 3010,
        DATABASE_URL: 'postgresql://postgres:nexsolia_db_pass_2026@127.0.0.1:5434/nexsolia_db',
        ADMIN_PASSWORD: 'Nexsolia@Admin2026!',
        ADMIN_SESSION_SECRET: 'nexsolia_super_secure_session_secret_2026_key',
      },
    },
  ],
};
