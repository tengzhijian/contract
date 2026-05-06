import mssql from 'mssql';
// 数据库配置
const dbConfig = {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'aaar8001',
    server: process.env.DB_SERVER || '192.168.1.21',
    options: {
        encrypt: true,
        trustServerCertificate: true,
        enableArithAbort: true,
    },
};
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
let aaarPool = null;
let aaarTestPool = null;
export async function getAaarPool() {
    if (!aaarPool) {
        aaarPool = await new mssql.ConnectionPool(aaarConfig).connect();
        console.log('SQL Server aaar connected');
    }
    return aaarPool;
}
export async function getAaarTestPool() {
    if (!aaarTestPool) {
        aaarTestPool = await new mssql.ConnectionPool(aaarTestConfig).connect();
        console.log('SQL Server aaarTest connected');
    }
    return aaarTestPool;
}
export { mssql };
// 关闭连接
export async function closeConnections() {
    if (aaarPool) {
        await aaarPool.close();
        aaarPool = null;
    }
    if (aaarTestPool) {
        await aaarTestPool.close();
        aaarTestPool = null;
    }
}
//# sourceMappingURL=db.js.map