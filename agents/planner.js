/**
 * agents/planner.js
 * -----------------
 * Planner Agent — Simple and reliable topic decomposition
 */

import { z } from "zod";
import { getLLM, VERBOSE } from "../config/settings.js";
import { startSpinner, updateSpinnerMessage, stopSpinner } from "../utils/display.js";

export const SubQuestionSchema = z.object({
  question: z.string(),
  searchHint: z.string(),
  priority: z.number().int().min(1).max(5),
});

export const ResearchPlanSchema = z.object({
  topic: z.string(),
  objective: z.string(),
  subQuestions: z.array(SubQuestionSchema).min(3).max(6),
});

function createDefaultPlan(topic) {
  var cleanTopic = topic.trim();
  return {
    topic: cleanTopic,
    objective: "Comprehensive research and analysis of " + cleanTopic,
    subQuestions: [
      { question: "What is the background and historical context of " + cleanTopic + "?", searchHint: cleanTopic + " history background", priority: 1 },
      { question: "What is the current state and key developments in " + cleanTopic + "?", searchHint: cleanTopic + " current state 2024", priority: 2 },
      { question: "What are the main challenges and issues facing " + cleanTopic + "?", searchHint: cleanTopic + " challenges problems", priority: 3 },
      { question: "What are the key players and technologies in " + cleanTopic + "?", searchHint: cleanTopic + " key players companies", priority: 4 },
      { question: "What is the future outlook and potential impact of " + cleanTopic + "?", searchHint: cleanTopic + " future trends outlook", priority: 5 }
    ]
  };
}

export class PlannerAgent {
  async plan(topic) {
    console.log("\n[Planner] 🧠 Decomposing topic: '" + topic + "'");
    
    startSpinner("🤔 Generating research questions...");
    
    var { llm } = await getLLM(0.1); // Lower temperature for more consistent output
    
    // Use a VERY simple prompt format
    var prompt = "Create 5 research questions about: " + topic + "\n\n" +
      "Questions should cover: history, current state, challenges, key players, future.\n\n" +
      "Format each question exactly like this:\n" +
      "1. [question] | Search: [search keywords] | Priority: [1-5]\n\n" +
      "Example:\n" +
      "1. What is the history of AI? | Search: AI history timeline | Priority: 1\n\n" +
      "Now create 5 questions for: " + topic;
    
    var result = null;
    
    for (var attempt = 1; attempt <= 2; attempt++) {
      try {
        updateSpinnerMessage("Generating questions (attempt " + attempt + ")...");
        
        var response = await llm.invoke(prompt);
        var content = response.content;
        
        // Parse the simple format
        var lines = content.split('\n');
        var questions = [];
        
        for (var i = 0; i < lines.length; i++) {
          var line = lines[i];
          // Match pattern: "1. Question | Search: keywords | Priority: 1"
          var match = line.match(/(\d+)\.\s*([^|]+)\|\s*Search:\s*([^|]+)\|\s*Priority:\s*(\d+)/i);
          if (match) {
            questions.push({
              question: match[2].trim(),
              searchHint: match[3].trim(),
              priority: Math.min(Math.max(parseInt(match[4]), 1), 5)
            });
          }
        }
        
        if (questions.length >= 3) {
          result = {
            topic: topic,
            objective: "Research and analysis of " + topic,
            subQuestions: questions.slice(0, 6)
          };
          
          // Validate with Zod
          result = ResearchPlanSchema.parse(result);
          if (VERBOSE) console.log("✓ Valid plan generated");
          break;
        } else {
          throw new Error("Only found " + questions.length + " questions");
        }
        
      } catch (err) {
        if (VERBOSE) console.log("Attempt " + attempt + " failed: " + err.message);
        if (attempt === 2) {
          updateSpinnerMessage("Using default question set...");
          result = createDefaultPlan(topic);
        }
        await new Promise(function(resolve) { setTimeout(resolve, 500); });
      }
    }
    
    stopSpinner("Research plan ready!");
    
    console.log("\n📋 Research Plan:");
    console.log("  🎯 " + result.objective);
    console.log("\n  📚 Questions:\n");
    result.subQuestions.forEach(function(sq, i) {
      console.log("     " + (i+1) + ". " + sq.question);
      console.log("        🔍 " + sq.searchHint);
      console.log("        ⭐ Priority: " + sq.priority + "/5\n");
    });
    
    return result;
  }
}