/**
 * main.js
 * -------
 * Main entry point for the Research & Report Agent
 */

import { config } from "dotenv";
import { parseArgs } from "util";
import { createInterface } from "readline";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import { join } from "path";

import { PlannerAgent } from "./agents/planner.js";
import { ResearcherAgent } from "./agents/researcher.js";
import { CriticAgent } from "./agents/critic.js";
import { WriterAgent } from "./agents/writer.js";
import { clearStore, getAllFindings, getFindingsAsText } from "./tools/memoryTool.js";
import { VERBOSE } from "./config/settings.js";

// Load environment variables
config();

// ─── Parse command line arguments ──────────────────────────────────────────────

const { values } = parseArgs({
  args: process.argv.slice(2),
  options: {
    topic: { type: "string" },
    output: { type: "string" },
    preview: { type: "boolean", default: false },
  },
});

// ─── Helper functions ──────────────────────────────────────────────────────────

function askQuestion(question) {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

// ─── Main pipeline ─────────────────────────────────────────────────────────────

async function runPipeline(topic) {
  console.log("\n" + "─".repeat(60));
  console.log(" Research & Report Agent");
  console.log("─".repeat(60));
  console.log(`Topic: ${topic}\n`);
  
  // Clear previous findings
  clearStore();
  
  // Step 1: Plan the research
  console.log("\n" + "─".repeat(60));
  console.log(" 📍 Step 1/4: Planning Research");
  console.log("─".repeat(60));
  
  const planner = new PlannerAgent();
  const plan = await planner.plan(topic);
  
  console.log(`\n✓ Plan: ${plan.objective}`);
  plan.subQuestions.forEach((sq, i) => {
    console.log(`  ${i + 1}. ${sq.question}`);
  });
  
  // Step 2: Research each sub-question
  console.log("\n" + "─".repeat(60));
  console.log(" Researching");
  console.log("─".repeat(60));
  
  const researcher = new ResearcherAgent();
  const findings = [];
  
  for (const sq of plan.subQuestions) {
    const finding = await researcher.research(sq.question, plan);
    findings.push({
      question: sq.question,
      answer: finding,
    });
    console.log(`\n✓ Researched: ${sq.question.substring(0, 60)}...\n`);
  }
  
  // Step 3: Critic evaluation (optional - can be skipped for now)
  // Step 3: Critic evaluation
console.log("\n" + "─".repeat(60));
console.log(" Evaluating Research Quality");
console.log("─".repeat(60));

const critic = new CriticAgent();
let allFindingsText = getFindingsAsText();

const evaluation = await critic.evaluate(topic, plan.subQuestions[0].question, allFindingsText);
console.log(`\n✓ Quality Score: ${evaluation.overallScore}/10`);
console.log(`  Ready to write: ${evaluation.readyToWrite ? "Yes" : "No"}`);

if (evaluation.gaps && evaluation.gaps.length > 0) {
  console.log(`  Gaps: ${evaluation.gaps.join(", ")}`);
}

// Always write the report, even if score is low
console.log("\n" + "─".repeat(60));
console.log(" Writing Final Report");
console.log("─".repeat(60));

const writer = new WriterAgent();
const report = await writer.write(topic, plan.subQuestions.map(sq => sq.question), findings, evaluation);
  
  return report;
}

// ─── Save report to file ───────────────────────────────────────────────────────

async function saveReport(topic, report, outputPath) {
  // Create outputs directory if it doesn't exist
  if (!existsSync("outputs")) {
    await mkdir("outputs", { recursive: true });
  }
  
  const filename = outputPath || `outputs/report_${Date.now()}.md`;
  const filepath = join(process.cwd(), filename);
  
  await writeFile(filepath, report, "utf-8");
  console.log(`\n✓ Report saved to: ${filepath}`);
  
  return filepath;
}

// ─── Main function ─────────────────────────────────────────────────────────────

async function main() {
  let topic = values.topic;
  
  if (!topic) {
    topic = await askQuestion("\nEnter a research topic (or Ctrl+C to quit):\n\nTopic: ");
  }
  
  if (!topic || topic.trim() === "") {
    console.error("Error: No topic provided.");
    process.exit(1);
  }
  
  try {
    const report = await runPipeline(topic);
    
    // Save the report
    const outputPath = values.output;
    const savedPath = await saveReport(topic, report, outputPath);
    
    // Preview if requested
    if (values.preview) {
      console.log("\n" + "═".repeat(60));
      console.log(" REPORT PREVIEW");
      console.log("═".repeat(60));
      console.log(report.substring(0, 2000));
      if (report.length > 2000) {
        console.log("\n... (report truncated, see full file for complete content)");
      }
      console.log("═".repeat(60));
    }
    
    console.log("\n✅ Research completed successfully!");
    process.exit(0);
    
  } catch (error) {
    console.error("\n❌ Error during research pipeline:");
    console.error(error);
    process.exit(1);
  }
}

// Run the main function
main();