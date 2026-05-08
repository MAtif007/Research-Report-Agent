/**
 * agents/researcher.js
 * --------------------
 * Researcher Agent with real-time streaming output
 */

import { getLLM, VERBOSE } from "../config/settings.js";
import { searchTool, wikipediaTool, scraperTool } from "../tools/searchTool.js";
import { storeFindingTool } from "../tools/memoryTool.js";
import { startSpinner, updateSpinnerMessage, stopSpinner, showResearchChunk } from "../utils/display.js";

export class ResearcherAgent {
  constructor() {
    this.tools = {
      web_search: searchTool,
      wikipedia: wikipediaTool,
      fetch_url: scraperTool,
      store_finding: storeFindingTool
    };
  }

  async executeTool(toolName, input) {
    try {
      const tool = this.tools[toolName];
      if (!tool) throw new Error(`Unknown tool: ${toolName}`);
      
      if (typeof tool.call === 'function') {
        return await tool.call(input);
      } else if (typeof tool.func === 'function') {
        return await tool.func(input);
      }
      return await tool(input);
    } catch (error) {
      return `Error: ${error.message}`;
    }
  }

  async research(question, plan) {
    console.log(`\n🔍 **Research Question:** ${question}\n`);
    
    try {
      const { llm } = await getLLM(0.3);
      let allFindings = "";
      
      // Phase 1: Wikipedia Research
      startSpinner(`📚 Researching background on Wikipedia...`);
      const wikiResult = await this.executeTool("wikipedia", question);
      stopSpinner(`Wikipedia research complete`);
      console.log(wikiResult);
      allFindings += wikiResult + "\n\n";
      
      // Phase 2: Simple web search
      startSpinner(`🌐 Searching web for current information...`);
      const searchResult = await this.executeTool("web_search", question);
      stopSpinner(`Web search complete`);
      
      // Show search results with streaming
      console.log(`\n📊 **Search Results:**\n`);
      const lines = searchResult.split('\n');
      for (const line of lines.slice(0, 15)) {
        if (line.trim()) {
          // Stream each line character by character
          for (const char of line) {
            process.stdout.write(char);
            await new Promise(resolve => setTimeout(resolve, 3));
          }
          console.log();
        }
      }
      
      allFindings += searchResult + "\n\n";
      
      // Phase 3: Store findings
      startSpinner(`💾 Saving research findings to memory...`);
      await this.executeTool("store_finding", allFindings.substring(0, 500));
      stopSpinner(`Research findings saved`);
      
      // Phase 4: AI Synthesis
      console.log(`\n🤖 **AI Synthesizing Research...**\n`);
      startSpinner(`Analyzing ${allFindings.length} characters of data...`);
      
      const synthesisPrompt = `Based on the following research, provide a comprehensive answer to: "${question}"

Research Data:
${allFindings.substring(0, 2000)}

Provide a clear, well-structured answer with key findings.`;

      const response = await llm.invoke(synthesisPrompt);
      stopSpinner(`Analysis complete`);
      
      // Stream the AI response
      console.log(`\n📝 **Answer:**\n`);
      const answer = response.content;
      for (let i = 0; i < answer.length; i++) {
        process.stdout.write(answer[i]);
        const delay = answer[i] === '.' || answer[i] === '!' || answer[i] === '?' ? 100 : 15;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
      console.log('\n');
      
      return answer;
      
    } catch (error) {
      console.error(`Research error: ${error.message}`);
      return `Research failed: ${error.message}`;
    }
  }
}