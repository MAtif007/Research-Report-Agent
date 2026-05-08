/**
 * agents/critic.js
 * ----------------
 * Critic Agent — Simple evaluation without complex JSON
 */

import { getLLM, VERBOSE } from "../config/settings.js";

export class CriticAgent {
  async evaluate(topic, question, findings) {
    if (VERBOSE) console.log("[Critic] Evaluating research quality...");
    
    try {
      var { llm } = await getLLM(0.1);
      
      var prompt = "Rate this research on " + topic + " from 1-10.\n\n" +
        "Research findings:\n" + (findings || "No findings").substring(0, 1500) + "\n\n" +
        "Answer with numbers only in this format:\n" +
        "Overall Score: X/10\n" +
        "Coverage: X/10\n" +
        "Evidence: X/10\n" +
        "Gaps: list main gaps\n" +
        "Ready to write: Yes/No\n" +
        "Suggestions: list improvements";
      
      var response = await llm.invoke(prompt);
      var content = response.content;
      
      // Parse the simple format
      var overallMatch = content.match(/Overall Score:\s*(\d+)/i);
      var coverageMatch = content.match(/Coverage:\s*(\d+)/i);
      var evidenceMatch = content.match(/Evidence:\s*(\d+)/i);
      var readyMatch = content.match(/Ready to write:\s*(Yes|No)/i);
      
      var gaps = [];
      var gapsMatch = content.match(/Gaps:\s*(.+?)(?=\n\n|\n[A-Z]|$)/is);
      if (gapsMatch) {
        gaps = gapsMatch[1].split(',').map(function(g) { return g.trim(); });
      }
      
      var suggestions = [];
      var suggestionsMatch = content.match(/Suggestions:\s*(.+?)(?=\n\n|\n[A-Z]|$)/is);
      if (suggestionsMatch) {
        suggestions = suggestionsMatch[1].split(',').map(function(s) { return s.trim(); });
      }
      
      var result = {
        overallScore: overallMatch ? parseInt(overallMatch[1]) : 6,
        coverageScore: coverageMatch ? parseInt(coverageMatch[1]) : 6,
        evidenceScore: evidenceMatch ? parseInt(evidenceMatch[1]) : 6,
        gaps: gaps.length ? gaps : ["Information may be incomplete"],
        readyToWrite: readyMatch ? readyMatch[1] === "Yes" : true,
        suggestions: suggestions.length ? suggestions : ["Continue with available information"]
      };
      
      if (VERBOSE) {
        console.log("[Critic] Score: " + result.overallScore + "/10");
        console.log("[Critic] Ready to write: " + result.readyToWrite);
      }
      
      return result;
      
    } catch (error) {
      console.error("[Critic] Error: " + error.message);
      
      return {
        overallScore: 6,
        coverageScore: 6,
        evidenceScore: 6,
        gaps: ["Evaluation encountered an error"],
        readyToWrite: true,
        suggestions: ["Proceed with writing the report"]
      };
    }
  }
}