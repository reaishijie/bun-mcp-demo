import { createInterface } from "node:readline";
import { readdir } from "node:fs/promises";

// 创建标准输入输出接口
const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
});

console.error("🚀 Pure Bun MCP Server is starting...");

// 监听每一行输入 (Claude 发来的 JSON)
rl.on("line", async (line) => {
  try {
    const request = JSON.parse(line);
    
    // 如果没有 id，可能是通知消息，暂时忽略
    if (!request.id) return;

    // 处理请求
    const response = await handleRequest(request);
    
    // 发送响应 (JSON-RPC 2.0 格式)
    // 注意：必须在一行内发送，不能换行
    console.log(JSON.stringify(response));
    
  } catch (error) {
    console.error("Failed to parse JSON:", error);
  }
});

// 核心请求处理器
async function handleRequest(request: any) {
  const { method, params, id } = request;

  // 1. 握手阶段 (Initialize)
  // Claude 连接后的第一件事就是发这个
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05", // 必须遵循协议版本
        capabilities: {
          tools: {}, // 告诉 Claude 我支持 Tools 功能
        },
        serverInfo: {
          name: "pure-bun-server",
          version: "1.0.0",
        },
      },
    };
  }

  // 2. 握手确认 (Initialized)
  // 这是一个通知，不需要回复结果，但我们通常记录一下
  if (method === "notifications/initialized") {
    console.error("Handshake completed!");
    return null; // 通知不需要回复
  }

  // 3. 列出工具 (Tools List)
  // Claude 会问：你有啥工具？
  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        tools: [
          {
            name: "list_files",
            description: "List files in current directory",
            inputSchema: {
              type: "object",
              properties: {},
            },
          },
        ],
      },
    };
  }

  // 4. 调用工具 (Tools Call)
  // Claude 说：请运行 list_files
  if (method === "tools/call") {
    if (params.name === "list_files") {
      try {
        const files = await readdir(process.cwd());
        const cleanFiles = files.filter(f => !f.startsWith("."));
        
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: `Files:\n${cleanFiles.join("\n")}`,
              },
            ],
            isError: false,
          },
        };
      } catch (err) {
        return {
            jsonrpc: "2.0",
            id,
            result: {
                content: [{ type: "text", text: String(err) }],
                isError: true
            }
        }
      }
    }
  }

  // 未知方法
  return {
    jsonrpc: "2.0",
    id,
    error: {
      code: -32601,
      message: "Method not found",
    },
  };
}