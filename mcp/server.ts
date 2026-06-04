import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { readMemory, writeMemory, listMemories } from "./memory-engine.js";
import { reflect, persistReflection } from "./reflection-engine.js";
import { routeLearning } from "./routing-engine.js";
import type { MemoryLayer } from "./memory-engine.js";

const server = new Server(
  { name: "retrospect", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "memory_read",
      description: "Read all entries from a memory layer (session|user|repo|failure|meta|evolution).",
      inputSchema: {
        type: "object" as const,
        properties: {
          layer: { type: "string", enum: ["session", "user", "repo", "failure", "meta", "evolution"] },
        },
        required: ["layer"],
      },
    },
    {
      name: "memory_write",
      description: "Write a learning entry to a memory layer. Requires layer, type, content, source.",
      inputSchema: {
        type: "object" as const,
        properties: {
          layer: { type: "string", enum: ["session", "user", "repo", "failure", "meta", "evolution"] },
          type: { type: "string" },
          content: { type: "string" },
          context: { type: "string", description: "50-100 token situational summary for better retrieval" },
          tags: { type: "array", items: { type: "string" } },
          confidence: { type: "number", minimum: 0, maximum: 1 },
          source: { type: "string" },
        },
        required: ["layer", "type", "content", "source"],
      },
    },
    {
      name: "memory_list",
      description: "Filter memory entries by layer, type, tags, or confidence. Use tagMode='any' for OR tag matching.",
      inputSchema: {
        type: "object" as const,
        properties: {
          layer: { type: "string", enum: ["session", "user", "repo", "failure", "meta", "evolution"] },
          type: { type: "string" },
          tags: { type: "array", items: { type: "string" } },
          tagMode: { type: "string", enum: ["any", "all"], default: "all" },
          minConfidence: { type: "number", minimum: 0, maximum: 1 },
        },
      },
    },
    {
      name: "reflect",
      description: "Analyze a correction or failure and return a confidence-scored Reflection with scope and routing target.",
      inputSchema: {
        type: "object" as const,
        properties: {
          task: { type: "string" },
          failure: { type: "string" },
          correction: { type: "string" },
          persist: { type: "boolean", default: true },
        },
        required: ["task", "correction"],
      },
    },
    {
      name: "route_learning",
      description: "Determine WHERE to store a learning (CLAUDE.md, memory layer, skill, hook). Returns destination and reasoning.",
      inputSchema: {
        type: "object" as const,
        properties: {
          task: { type: "string" },
          failure: { type: "string" },
          correction: { type: "string" },
        },
        required: ["task", "correction"],
      },
    },
    {
      name: "classify_memory",
      description: "Classify content into the appropriate memory layer and type.",
      inputSchema: {
        type: "object" as const,
        properties: {
          content: { type: "string" },
          context: { type: "string" },
        },
        required: ["content"],
      },
    },
    {
      name: "create_patch",
      description: "[SCAFFOLD] Generate a patch recommendation for a target file.",
      inputSchema: {
        type: "object" as const,
        properties: {
          targetFile: { type: "string" },
          reason: { type: "string" },
          confidence: { type: "number" },
        },
        required: ["targetFile", "reason"],
      },
    },
    {
      name: "create_checkpoint",
      description: "[SCAFFOLD] Persist workflow state for resumption.",
      inputSchema: {
        type: "object" as const,
        properties: {
          workflowId: { type: "string" },
          phase: { type: "string" },
          state: { type: "object" },
        },
        required: ["workflowId", "phase"],
      },
    },
    {
      name: "build_graph",
      description: "[SCAFFOLD] Build instruction relationship graph from CLAUDE.md, skills, hooks, and memories.",
      inputSchema: {
        type: "object" as const,
        properties: {
          includeMemory: { type: "boolean", default: true },
        },
      },
    },
  ],
}));

type ToolResponse = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

function ok(data: unknown): ToolResponse {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

function err(message: string): ToolResponse {
  return { content: [{ type: "text" as const, text: JSON.stringify({ error: message }) }], isError: true };
}

function getString(a: Record<string, unknown>, key: string): string {
  const val = a[key];
  return typeof val === "string" ? val : "";
}

function classifyContent(content: string): { layer: MemoryLayer; type: string } {
  const lower = content.toLowerCase();
  if (lower.includes("repo") || lower.includes("project") || lower.includes("codebase")) {
    return { layer: "repo", type: "convention" };
  }
  if (lower.includes("fail") || lower.includes("error") || lower.includes("bug")) {
    return { layer: "failure", type: "failure-pattern" };
  }
  if (lower.includes("workflow") || lower.includes("skill") || lower.includes("evolv")) {
    return { layer: "meta", type: "workflow-pattern" };
  }
  return { layer: "user", type: "general" };
}

function handleMemoryRead(a: Record<string, unknown>): ToolResponse {
  const layer = getString(a, "layer") as MemoryLayer;
  return ok(readMemory(layer));
}

function handleMemoryWrite(a: Record<string, unknown>): ToolResponse {
  const layer = getString(a, "layer") as MemoryLayer;
  const content = getString(a, "content");
  const source = getString(a, "source");
  if (!layer || !content || !source) {
    return err("Required fields missing: layer, content, source");
  }
  const contextVal = getString(a, "context");
  const entry = writeMemory(layer, {
    type: getString(a, "type") || "general",
    content,
    ...(contextVal ? { context: contextVal } : {}),
    tags: Array.isArray(a["tags"]) ? (a["tags"] as string[]) : [],
    confidence: typeof a["confidence"] === "number" ? a["confidence"] : 0.7,
    source,
  });
  return ok(entry);
}

function handleMemoryList(a: Record<string, unknown>): ToolResponse {
  const layer = getString(a, "layer") as MemoryLayer | undefined;
  const tagMode = getString(a, "tagMode");
  return ok(listMemories({
    layer: layer || undefined,
    type: getString(a, "type") || undefined,
    tags: Array.isArray(a["tags"]) ? (a["tags"] as string[]) : undefined,
    tagMode: tagMode === "any" || tagMode === "all" ? tagMode : "all",
    minConfidence: typeof a["minConfidence"] === "number" ? a["minConfidence"] : undefined,
  }));
}

function handleReflect(a: Record<string, unknown>): ToolResponse {
  const correction = getString(a, "correction");
  if (!correction) { return err("Required field missing: correction"); }
  const reflection = reflect({
    task: getString(a, "task"),
    failure: getString(a, "failure"),
    correction,
  });
  if (a["persist"] !== false) { persistReflection(reflection); }
  return ok(reflection);
}

function handleRouteLearning(a: Record<string, unknown>): ToolResponse {
  const correction = getString(a, "correction");
  if (!correction) { return err("Required field missing: correction"); }
  const reflection = reflect({
    task: getString(a, "task"),
    failure: getString(a, "failure"),
    correction,
  });
  return ok({ reflection, decision: routeLearning(reflection) });
}

function handleClassifyMemory(a: Record<string, unknown>): ToolResponse {
  const content = getString(a, "content");
  if (!content) { return err("Required field missing: content"); }
  const { layer, type } = classifyContent(content);
  return ok({ layer, type, content: content.slice(0, 200) });
}

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const a = (args ?? {}) as Record<string, unknown>;

  try {
    if (name === "memory_read") { return handleMemoryRead(a); }
    if (name === "memory_write") { return handleMemoryWrite(a); }
    if (name === "memory_list") { return handleMemoryList(a); }
    if (name === "reflect") { return handleReflect(a); }
    if (name === "route_learning") { return handleRouteLearning(a); }
    if (name === "classify_memory") { return handleClassifyMemory(a); }
    if (name === "create_patch" || name === "create_checkpoint" || name === "build_graph") {
      return ok({ status: "not_implemented", message: `${name} is scaffolded. See mcp/${name.replace("_", "-")}.ts.` });
    }
    return err(`Unknown tool: ${name}`);
  } catch (toolErr) {
    return err(toolErr instanceof Error ? toolErr.message : String(toolErr));
  }
});

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  process.stderr.write(`Retrospect MCP server error: ${String(err)}\n`);
  process.exit(1);
});
