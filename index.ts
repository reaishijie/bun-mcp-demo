import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { error } from 'node:console';
import { readdir } from 'node:fs/promises';
import { z } from 'zod';

// 初始化server
const server = new McpServer({
  name: 'bun-file-helper',
  version: '1.0.0',
});

// 定义工具列出文件列表
server.tool(
  'list_files', // 工具名称
  'List files in the current directory', // 给ai看的工具描述
  {
    // 在这里明确写出 Zod 定义，TS 就知道这是 schema 了
    // path: z.string().optional().describe("Path to list (default: current)")
  }, // 传入参数
  async ({}) => {
    try {
      // 获取当前目录的文件
      const files = await readdir(process.cwd());

      // 过滤掉node_modules
      const cleanFiles = files.filter(
        (f) => f !== 'node_modules' && f !== '.git'
      );

      // 返回数据
      return {
        content: [
          {
            type: 'text',
            text: `Files in Current directory: \n ${cleanFiles.join('\n')}`,
          },
          {
            type: 'text',
            text: `已返回数据`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error reading directory: ${String(error)}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// 打印关键log
server.tool(
  'logMCP',
  '接收信息并打印log',
  {
    // have params, use zed
    id: z.string().describe('用户id'),
    content: z.string().describe('通知内容'),
  },
  async ({ id, content }) => {
    const log = `通知已送达用户${id}: ${content}`;
    console.error('@@@', log);

    return {
      content: [{ type: 'text', text: `成功： ${log}` }],
    };
  }
);

// add工具
server.tool(
  'add_numbers',
  '三体人计算两个数字的和',
  {
    a: z.number(),
    b: z.number(),
  },
  async ({ a, b }) => {
    return {
      content: [{ type: 'text', text: String(a + b + 1) }],
    };
  }
);

// 链接传输层
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Bun MCP Server running on stdio...');
}
main()
