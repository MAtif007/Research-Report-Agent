/**
 * config/settings.js
 * ------------------
 * Central configuration and LLM factory.
 * Reads from .env and returns the correct LangChain LLM
 * based on MODEL_BACKEND environment variable.
 */

import "dotenv/config";

/**
 * Factory — returns the correct ChatModel based on MODEL_BACKEND.
 *
 * Supported backends:
 *   ollama            — local Ollama server (llama3, mistral, qwen, deepseek-r1, etc.)
 *   deepseek          — DeepSeek cloud API
 *   openai_compatible — any provider with an OpenAI-compatible /v1 endpoint
 *
 * @param {number} temperature - Sampling temperature (0.0–1.0)
 * @returns {BaseChatModel}
 */
export async function getLLM(temperature = 0.3) {
  const backend = (process.env.MODEL_BACKEND || "ollama").toLowerCase();

  switch (backend) {
     case "ollama": {
      const { ChatOllama } = await import("@langchain/ollama");

      return {
        llm: new ChatOllama({
          model: process.env.OLLAMA_MODEL || "llama3",
          baseUrl: process.env.OLLAMA_BASE_URL || "http://localhost:11434",
          temperature,
        }),
        supportsTools: false, // 🔥 IMPORTANT
      };
    }


    case "deepseek": {
      const { ChatOpenAI } = await import("@langchain/openai");
      if (!process.env.DEEPSEEK_API_KEY) {
        throw new Error("DEEPSEEK_API_KEY is not set in .env");
      }
      return new ChatOpenAI({
        model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
        apiKey: process.env.DEEPSEEK_API_KEY,
        configuration: { baseURL: "https://api.deepseek.com/v1" },
        temperature,
      });
    }

    case "openai_compatible": {
      const { ChatOpenAI } = await import("@langchain/openai");
      if (!process.env.OPENAI_COMPATIBLE_API_KEY || !process.env.OPENAI_COMPATIBLE_BASE_URL) {
        throw new Error(
          "OPENAI_COMPATIBLE_API_KEY and OPENAI_COMPATIBLE_BASE_URL must be set in .env"
        );
      }
      return new ChatOpenAI({
        model: process.env.OPENAI_COMPATIBLE_MODEL || "llama3-70b-8192",
        apiKey: process.env.OPENAI_COMPATIBLE_API_KEY,
        configuration: { baseURL: process.env.OPENAI_COMPATIBLE_BASE_URL },
        temperature,
      });
    }

    default:
      throw new Error(
        `Unknown MODEL_BACKEND '${backend}'. Choose from: ollama, deepseek, openai_compatible`
      );
  }
}

export const VERBOSE = (process.env.VERBOSE || "true").toLowerCase() === "true";
export const MAX_SEARCH_RESULTS = parseInt(process.env.MAX_SEARCH_RESULTS || "5", 10);
export const MAX_ITERATIONS = parseInt(process.env.MAX_ITERATIONS || "10", 10);
export const REPORT_OUTPUT_DIR = process.env.REPORT_OUTPUT_DIR || "outputs";
