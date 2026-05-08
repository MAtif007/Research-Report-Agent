/**
 * tools/memoryTool.js
 * -------------------
 * In-memory vector store for storing and retrieving research findings
 */

import { DynamicTool } from "@langchain/core/tools";

// ─── In-memory storage ─────────────────────────────────────────────────────────

let findingsStore = [];  // Simple array for storing findings

// ─── Tool: Store a finding ─────────────────────────────────────────────────────

export const storeFindingTool = new DynamicTool({
  name: "store_finding",
  description: "Store an important research finding with citation. Input should be: finding text with citation",
  func: async (input) => {
    const finding = {
      id: findingsStore.length + 1,
      content: input,
      timestamp: new Date().toISOString(),
    };
    findingsStore.push(finding);
    
    console.log(`[MemoryTool] Stored finding #${finding.id}`);
    return `Finding stored successfully with ID: ${finding.id}`;
  },
});

// ─── Tool: Retrieve all findings ───────────────────────────────────────────────

export const retrieveFindingsTool = new DynamicTool({
  name: "retrieve_findings",
  description: "Retrieve all stored research findings",
  func: async (input) => {
    if (findingsStore.length === 0) {
      return "No findings have been stored yet.";
    }
    
    let result = "# Stored Research Findings\n\n";
    findingsStore.forEach(finding => {
      result += `## Finding ${finding.id}\n${finding.content}\n\n---\n\n`;
    });
    
    return result;
  },
});

// ─── Tool: Search findings by keyword ──────────────────────────────────────────

export const searchFindingsTool = new DynamicTool({
  name: "search_findings",
  description: "Search stored findings by keyword. Input should be a search query",
  func: async (query) => {
    if (findingsStore.length === 0) {
      return "No findings have been stored yet.";
    }
    
    const results = findingsStore.filter(finding => 
      finding.content.toLowerCase().includes(query.toLowerCase())
    );
    
    if (results.length === 0) {
      return `No findings found matching "${query}"`;
    }
    
    let result = `# Search Results for "${query}"\n\n`;
    results.forEach(finding => {
      result += `## Finding ${finding.id}\n${finding.content}\n\n---\n\n`;
    });
    
    return result;
  },
});

// ─── Tool: Clear all findings ──────────────────────────────────────────────────

export const clearFindingsTool = new DynamicTool({
  name: "clear_findings",
  description: "Clear all stored findings from memory",
  func: async (input) => {
    const count = findingsStore.length;
    findingsStore = [];
    return `Cleared ${count} stored findings from memory.`;
  },
});

// ─── Function to clear store (used by main.js) ─────────────────────────────────

export function clearStore() {
  const count = findingsStore.length;
  findingsStore = [];
  console.log(`[MemoryTool] Cleared ${count} findings from memory`);
  return count;
}

// ─── Function to get all findings (used by writer) ─────────────────────────────

export function getAllFindings() {
  return [...findingsStore];
}

// ─── Function to get findings count ────────────────────────────────────────────

export function getFindingsCount() {
  return findingsStore.length;
}

// ─── Function to get findings as text (for writer agent) ───────────────────────

export function getFindingsAsText() {
  if (findingsStore.length === 0) {
    return "No findings available.";
  }
  
  let result = "";
  findingsStore.forEach(finding => {
    result += `[Finding ${finding.id}] ${finding.content}\n\n`;
  });
  return result;
}

// ─── Default export for convenience ────────────────────────────────────────────

export const memoryTool = storeFindingTool;

export default {
  storeFindingTool,
  retrieveFindingsTool,
  searchFindingsTool,
  clearFindingsTool,
  clearStore,
  getAllFindings,
  getFindingsCount,
  getFindingsAsText,
  memoryTool,
};