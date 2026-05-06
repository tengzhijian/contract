import { Command } from 'commander';
import {
  queryContractList,
  queryPurchaseList,
  queryUnfinishedWork,
  queryCappmList,
} from './contract-service.js';
import { closeConnections } from './db.js';

const VERSION = '1.0.0';

export function createProgram() {
  const program = new Command();

  program.name('contract-mcp').description('合同预计发货日期查询 MCP 工具').version(VERSION);

  // 命令1: 查询合同列表
  program
    .command('list [produceNo]')
    .description('查询合同预计发货日期列表')
    .action(async (produceNo: string | undefined) => {
      try {
        const data = await queryContractList(produceNo);
        console.log(JSON.stringify({ success: true, count: data.length, data }, null, 2));
      } catch (error) {
        console.error(
          JSON.stringify(
            {
              success: false,
              error: error instanceof Error ? error.message : '查询失败',
            },
            null,
            2
          )
        );
        process.exitCode = 1;
      } finally {
        await closeConnections();
      }
    });

  // 命令2: 查询采购/外协未到货清单
  program
    .command('purchase <produceNo>')
    .description('查询采购/外协未到货清单')
    .action(async (produceNo: string) => {
      try {
        const data = await queryPurchaseList(produceNo);
        console.log(JSON.stringify({ success: true, count: data.length, data }, null, 2));
      } catch (error) {
        console.error(
          JSON.stringify(
            {
              success: false,
              error: error instanceof Error ? error.message : '查询失败',
            },
            null,
            2
          )
        );
        process.exitCode = 1;
      } finally {
        await closeConnections();
      }
    });

  // 命令3: 查询未完成工序
  program
    .command('unfinished <produceNo>')
    .description('查询最迟完工未完成工序')
    .action(async (produceNo: string) => {
      try {
        const { data, billNumber } = await queryUnfinishedWork(produceNo);
        console.log(JSON.stringify({ success: true, billNumber, count: data.length, data }, null, 2));
      } catch (error) {
        console.error(
          JSON.stringify(
            {
              success: false,
              error: error instanceof Error ? error.message : '查询失败',
            },
            null,
            2
          )
        );
        process.exitCode = 1;
      } finally {
        await closeConnections();
      }
    });

  // 命令4: 查询随工卡排产
  program
    .command('cappm <produceNo>')
    .description('查询随工卡排产情况')
    .action(async (produceNo: string) => {
      try {
        const data = await queryCappmList(produceNo);
        console.log(JSON.stringify({ success: true, count: data.length, data }, null, 2));
      } catch (error) {
        console.error(
          JSON.stringify(
            {
              success: false,
              error: error instanceof Error ? error.message : '查询失败',
            },
            null,
            2
          )
        );
        process.exitCode = 1;
      } finally {
        await closeConnections();
      }
    });

  return program;
}

export async function runCli(argv: string[]) {
  const program = createProgram();
  await program.parseAsync(argv, { from: 'user' });
}
