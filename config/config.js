require('dotenv').config();

const hasConnectionUrl = Boolean(process.env.POSTGRES_URL || process.env.DATABASE_URL);
const urlEnvVar = process.env.POSTGRES_URL ? 'POSTGRES_URL' : 'DATABASE_URL';

const development = hasConnectionUrl
  ? {
      use_env_variable: urlEnvVar,
      dialect: 'postgres',
      logging: false,
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false
        }
      }
    }
  : {
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASS || process.env.DB_PASSWORD || '',
      database: process.env.DB_DATABASE || process.env.DB_NAME || 'stokku_db',
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      dialect: process.env.DB_DIALECT || 'postgres',
      logging: false
    };

const production = {
  use_env_variable: urlEnvVar,
  dialect: 'postgres',
  logging: false,
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false
    }
  }
};

module.exports = {
  development,
  production
};
