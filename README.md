# Contract Delivery MCP

合同预计发货日期查询 MCP 工具，将原有的 Web 应用转换为 MCP 工具，支持 AI 客户端直接查询。

## 功能特点

- **查询合同列表** - 获取合同的预计发货日期、交货日期、采购到货情况
- **查询采购/外协未到货清单** - 查看标准件和外协件的未到货明细
- **查询未完成工序** - 获取最迟完工的未完成工序列表
- **查询随工卡排产** - 查看各随工卡的排产时间安排

## 安装

```bash
npm install
npm run build
```

## 配置

### 数据库配置（必须）

本项目需要连接到 SQL Server 数据库，请设置以下环境变量：

**Windows CMD:**
```cmd
set DB_SERVER=192.168.1.21
set DB_USER=sa
set DB_PASSWORD=your_password
```

**Windows PowerShell:**
```powershell
$env:DB_SERVER="192.168.1.21"
$env:DB_USER="sa"
$env:DB_PASSWORD="your_password"
```

**Linux/Mac:**
```bash
export DB_SERVER=192.168.1.21
export DB_USER=sa
export DB_PASSWORD=your_password
```

### 配置文件方式

也可以创建 `.env` 文件（参考 `.env.example`）：

```bash
copy .env.example .env
# 编辑 .env 文件，填入实际的数据库配置
```

## CLI 使用

```bash
# 查询合同列表
npm run dev list
npm run dev list "2024-001"

# 查询采购/外协未到货清单
npm run dev purchase "2024-001-001"

# 查询未完成工序
npm run dev unfinished "2024-001-001"

# 查询随工卡排产
npm run dev cappm "2024-001-001"
```

## MCP Server 配置

### Claude Desktop

编辑 `settings.json`：

```json
{
  "mcpServers": {
    "contract": {
      "command": "node",
      "args": ["C:/Users/Administrator/Desktop/预计发货日期网页/contract-mcp/dist/index.js", "--mcp"]
    }
  }
}
```

### Cursor

在 Settings → MCP 中添加：

```json
{
  "mcpServers": {
    "contract": {
      "command": "node",
      "args": ["C:/Users/Administrator/Desktop/预计发货日期网页/contract-mcp/dist/index.js", "--mcp"]
    }
  }
}
```

## 可用工具

### queryContractList

查询合同预计发货日期列表。

**参数：**
- `produceNo` (string, 可选): 生产编号，支持模糊查询

**返回：**
- 合同列表，包含预计发货日期、交货日期、采购/外协到货情况、工时完成率等

### queryPurchaseList

查询采购/外协未到货清单。

**参数：**
- `produceNo` (string, 必需): 生产编号

**返回：**
- 标准件和外协未到货明细

### queryUnfinishedWork

查询最迟完工未完成工序。

**参数：**
- `produceNo` (string, 必需): 生产编号

**返回：**
- 未完成工序列表，包含工序名称、工种、操作工、排产时间等

### queryCappmList

查询随工卡排产情况。

**参数：**
- `produceNo` (string, 必需): 生产编号

**返回：**
- 各随工卡的排产开始/结束日期

## 预计发货日期算法

1. 如果有最近的发货计划日期，预计发货日期 = 发货计划日期
2. 如果没有设定发货计划日期的，预计发货日期 = MAX(自动排产加工完成日期, 采购预计最晚到厂日期, 外协预计最晚到厂日期) + 装配所需天数

## 技术栈

- TypeScript
- MCP SDK
- mssql (SQL Server 驱动)
- Commander.js (CLI)
- Zod (类型校验)

## 与原版 Web 应用的区别

| 功能 | Web 应用 | MCP 工具 |
|------|---------|----------|
| 界面 | 浏览器页面 | AI 对话 |
| 交互 | 点击、输入 | 自然语言 |
| 部署 | 需要启动前后端 | 只需启动 MCP Server |
| 使用场景 | 人工查询 | AI 辅助查询 |

## 许可证

MIT
