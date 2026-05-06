#!/usr/bin/env node
import { runCli } from './cli.js';
import { runMcpServer } from './mcp-server.js';
const argv = process.argv.slice(2);
// 判断是否以 MCP Server 模式运行
if (argv.includes('--mcp')) {
    await runMcpServer();
}
else {
    await runCli(argv);
}
//# sourceMappingURL=index.js.map