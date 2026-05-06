import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import * as z from 'zod/v4';
import { queryContractList, queryPurchaseList, queryUnfinishedWork, queryCappmList, } from './contract-service.js';
import { closeConnections } from './db.js';
const VERSION = '1.0.0';
export async function createMcpServer() {
    const server = new McpServer({
        name: 'contract-delivery-mcp',
        version: VERSION,
    });
    // 工具1: 查询合同列表
    server.registerTool('queryContractList', {
        description: '查询合同预计发货日期列表。可以按生产编号搜索，返回合同的预计发货日期、交货日期、采购/外协到货情况、工时完成率等信息。',
        inputSchema: {
            produceNo: z.string().optional().describe('生产编号，支持模糊查询，如："2024-001"'),
        },
    }, async ({ produceNo }) => {
        try {
            const data = await queryContractList(produceNo);
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({ success: true, count: data.length, data }, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: error instanceof Error ? error.message : '查询失败',
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
    });
    // 工具2: 查询采购/外协未到货清单
    server.registerTool('queryPurchaseList', {
        description: '查询指定生产编号的采购/外协未到货清单。返回标准件和外协件的未到货明细，包括名称、型号、规格、预计到厂日期、采购人等信息。',
        inputSchema: {
            produceNo: z.string().min(1).describe('生产编号，如："2024-001-001"'),
        },
    }, async ({ produceNo }) => {
        try {
            const data = await queryPurchaseList(produceNo);
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({ success: true, count: data.length, data }, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: error instanceof Error ? error.message : '查询失败',
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
    });
    // 工具3: 查询未完成工序
    server.registerTool('queryUnfinishedWork', {
        description: '查询指定生产编号的最迟完工未完成工序。返回该生产编号下优先级最高的未完成工序列表，包括工序名称、工种、操作工、排产时间、优先级分数等信息。',
        inputSchema: {
            produceNo: z.string().min(1).describe('生产编号，如："2024-001-001"'),
        },
    }, async ({ produceNo }) => {
        try {
            const { data, billNumber } = await queryUnfinishedWork(produceNo);
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: true,
                            billNumber,
                            count: data.length,
                            data,
                        }, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: error instanceof Error ? error.message : '查询失败',
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
    });
    // 工具4: 查询随工卡排产情况
    server.registerTool('queryCappmList', {
        description: '查询指定生产编号的所有随工卡排产情况。返回该生产编号下各随工卡的排产开始日期、排产结束日期、落实部门等信息。',
        inputSchema: {
            produceNo: z.string().min(1).describe('生产编号，如："2024-001-001"'),
        },
    }, async ({ produceNo }) => {
        try {
            const data = await queryCappmList(produceNo);
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({ success: true, count: data.length, data }, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: error instanceof Error ? error.message : '查询失败',
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
    });
    return server;
}
export async function runMcpServer() {
    const server = await createMcpServer();
    const transport = new StdioServerTransport();
    // 优雅关闭
    process.on('SIGINT', async () => {
        await closeConnections();
        process.exit(0);
    });
    process.on('SIGTERM', async () => {
        await closeConnections();
        process.exit(0);
    });
    await server.connect(transport);
    console.error('Contract Delivery MCP Server running on stdio');
}
//# sourceMappingURL=mcp-server.js.map