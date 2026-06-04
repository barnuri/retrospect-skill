import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type MemoryLayer =
  | "session"
  | "user"
  | "repo"
  | "failure"
  | "meta"
  | "evolution";

const VALID_LAYERS = new Set<MemoryLayer>([
  "session",
  "user",
  "repo",
  "failure",
  "meta",
  "evolution",
]);

export interface MemoryEntry {
  readonly id: string;
  readonly timestamp: string;
  readonly type: string;
  readonly content: string;
  readonly context?: string;
  readonly tags: readonly string[];
  readonly confidence: number;
  readonly source: string;
}

export interface MemoryFilter {
  readonly layer?: MemoryLayer;
  readonly type?: string;
  readonly tags?: readonly string[];
  readonly tagMode?: "any" | "all";
  readonly minConfidence?: number;
}

const LAYER_FILE_MAP: Record<MemoryLayer, string> = {
  session:   "memory-session.json",
  user:      "memory-user.json",
  repo:      "memory-repo.json",
  failure:   "memory-failure.json",
  meta:      "memory-meta.json",
  evolution: "memory-evolution.json",
};

function getRetrospectDir(): string {
  return path.join(process.cwd(), ".retrospect");
}

export function getMemoryPath(layer: MemoryLayer): string {
  assertValidLayer(layer);
  return path.join(getRetrospectDir(), LAYER_FILE_MAP[layer]);
}

function assertValidLayer(layer: string): asserts layer is MemoryLayer {
  if (!VALID_LAYERS.has(layer as MemoryLayer)) {
    throw new Error(
      `Invalid memory layer: "${layer}". Valid layers: ${[...VALID_LAYERS].join(", ")}`
    );
  }
}

function ensureRetrospectDir(): void {
  const dir = getRetrospectDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function readMemory(layer: MemoryLayer): MemoryEntry[] {
  assertValidLayer(layer);
  const filePath = getMemoryPath(layer);
  if (!fs.existsSync(filePath)) {
    return [];
  }
  const raw = fs.readFileSync(filePath, "utf-8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    process.stderr.write(`[retrospect] Failed to parse memory file ${filePath}: ${err instanceof Error ? err.message : String(err)}\n`);
    return [];
  }
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter(
    (item): item is MemoryEntry =>
      item !== null &&
      typeof item === "object" &&
      typeof (item as Record<string, unknown>)["id"] === "string" &&
      typeof (item as Record<string, unknown>)["content"] === "string"
  );
}

export interface AppliedEntry {
  readonly id: string;
  readonly timestamp: string;
  readonly type: "memory_write" | "file_patch";
  readonly target: string;
  readonly summary: string;
  readonly confidence: number;
  readonly content?: string;
}

function getAppliedPath(): string {
  return path.join(getRetrospectDir(), "applied.json");
}

export function appendApplied(entry: Omit<AppliedEntry, "id" | "timestamp">): void {
  ensureRetrospectDir();
  const full: AppliedEntry = {
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    ...entry,
  };
  const filePath = getAppliedPath();
  let existing: AppliedEntry[] = [];
  if (fs.existsSync(filePath)) {
    try { existing = JSON.parse(fs.readFileSync(filePath, "utf-8")) as AppliedEntry[]; } catch { /* ignore */ }
  }
  fs.writeFileSync(filePath, JSON.stringify([...existing, full], null, 2));
}

export function readApplied(): AppliedEntry[] {
  const filePath = getAppliedPath();
  if (!fs.existsSync(filePath)) return [];
  try { return JSON.parse(fs.readFileSync(filePath, "utf-8")) as AppliedEntry[]; } catch { return []; }
}

export function writeMemory(
  layer: MemoryLayer,
  entry: Omit<MemoryEntry, "id" | "timestamp">
): MemoryEntry {
  assertValidLayer(layer);
  ensureRetrospectDir();
  const timestamp = new Date().toISOString();
  const fullEntry: MemoryEntry = {
    id: randomUUID(),
    timestamp,
    ...entry,
    context: entry.context ?? `Written at ${timestamp}. Source: ${entry.source}`,
  };
  const existing = readMemory(layer);
  const updated = [...existing, fullEntry];
  fs.writeFileSync(getMemoryPath(layer), JSON.stringify(updated, null, 2));

  // Log to applied.json so the UI can display what retrospect has written
  appendApplied({
    type: "memory_write",
    target: `${layer}-memory`,
    summary: fullEntry.content.slice(0, 120),
    confidence: fullEntry.confidence,
    content: fullEntry.content,
  });

  return fullEntry;
}

export function listMemories(filter: MemoryFilter = {}): Array<{
  layer: MemoryLayer;
  entry: MemoryEntry;
}> {
  const layers =
    filter.layer != null ? [filter.layer] : ([...VALID_LAYERS] as MemoryLayer[]);
  const results: Array<{ layer: MemoryLayer; entry: MemoryEntry }> = [];

  for (const layer of layers) {
    const entries = readMemory(layer);
    for (const entry of entries) {
      if (filter.type != null && entry.type !== filter.type) { continue; }
      if (
        filter.minConfidence != null &&
        entry.confidence < filter.minConfidence
      ) {
        continue;
      }
      if (filter.tags != null && filter.tags.length > 0) {
        const mode = filter.tagMode ?? "all";
        const matches = mode === "any"
          ? filter.tags.some((tag) => entry.tags.includes(tag))
          : filter.tags.every((tag) => entry.tags.includes(tag));
        if (!matches) { continue; }
      }
      results.push({ layer, entry });
    }
  }

  return results;
}
