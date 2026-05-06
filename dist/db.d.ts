import mssql from 'mssql';
export declare function getAaarPool(): Promise<mssql.ConnectionPool>;
export declare function getAaarTestPool(): Promise<mssql.ConnectionPool>;
export { mssql };
export declare function closeConnections(): Promise<void>;
//# sourceMappingURL=db.d.ts.map