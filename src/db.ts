import mssql from 'mssql';

// 从环境变量读取数据库配置
const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  options: {
    encrypt: true,
    trustServerCertificate: true,
    enableArithAbort: true,
  },
};

// 验证配置
function validateConfig() {
  if (!dbConfig.server) {
    throw new Error('缺少环境变量 DB_SERVER，请设置数据库服务器地址');
  }
  if (!dbConfig.user) {
    throw new Error('缺少环境变量 DB_USER，请设置数据库用户名');
  }
  if (!dbConfig.password) {
    throw new Error('缺少环境变量 DB_PASSWORD，请设置数据库密码');
  }
}

// aaar 数据库（工艺数据）
const aaarConfig = {
  ...dbConfig,
  database: 'aaar',
};

// aaarTest 数据库（采购/外协数据）
const aaarTestConfig = {
  ...dbConfig,
  database: 'aaarTest',
};

// 连接池
let aaarPool: mssql.ConnectionPool | null = null;
let aaarTestPool: mssql.ConnectionPool | null = null;

export async function getAaarPool(): Promise<mssql.ConnectionPool> {
  if (!aaarPool) {
    validateConfig();
    aaarPool = await new mssql.ConnectionPool(aaarConfig).connect();
    console.log('SQL Server aaar connected');
  }
  return aaarPool;
}

export async function getAaarTestPool(): Promise<mssql.ConnectionPool> {
  if (!aaarTestPool) {
    validateConfig();
    aaarTestPool = await new mssql.ConnectionPool(aaarTestConfig).connect();
    console.log('SQL Server aaarTest connected');
  }
  return aaarTestPool;
}

export { mssql };

// 关闭连接
export async function closeConnections(): Promise<void> {
  if (aaarPool) {
    await aaarPool.close();
    aaarPool = null;
  }
  if (aaarTestPool) {
    await aaarTestPool.close();
    aaarTestPool = null;
  }
}
