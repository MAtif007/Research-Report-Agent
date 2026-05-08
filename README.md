# 🔍 Research & Report Agent — JavaScript (LangChain.js)

A multi-agent research system built with **LangChain.js** that autonomously plans, searches, critiques, and writes structured research reports. Supports **Ollama (local)**, **DeepSeek API**, and any **OpenAI-compatible** backend.

---

## 📁 Project Structure

```
research_agent_js/
├── main.js                  # Entry point — run from here
├── package.json             # Dependencies
├── .env.example             # Copy to .env and fill in your keys
├── config/
│   └── settings.js          # Model backend switcher (getLLM factory)
├── agents/
│   ├── planner.js           # Breaks topic into sub-questions (structured output)
│   ├── researcher.js        # ReAct agent — searches and stores findings
│   ├── critic.js            # Scores research quality (structured output)
│   └── writer.js            # ReAct agent — synthesises final report
├── tools/
│   ├── searchTool.js        # DuckDuckGo + Wikipedia search
│   ├── scraperTool.js       # URL content fetcher (Cheerio)
│   └── memoryTool.js        # In-memory vector store (MemoryVectorStore)
└── outputs/                 # Generated reports saved here
```

---

## ⚡ Quickstart

### 1. Install dependencies

```bash
npm install
```

### 2. Configure your model backend

```bash
cp .env.example .env
# Edit .env to set MODEL_BACKEND and credentials
```

### 3. Run the agent

```bash
node main.js --topic "The impact of AI on healthcare in 2024"

# Or interactively:
node main.js

# Print the report to terminal after saving:
node main.js --topic "Quantum computing 2024" --preview

# Custom output file:
node main.js --topic "..." --output my_report.md
```

---

## 🤖 Model Backend Options

| Backend | Setup | Speed |
|---|---|---|
| **Ollama (local)** | Install [Ollama](https://ollama.ai), run `ollama pull llama3` | Medium |
| **DeepSeek API** | Get key at [platform.deepseek.com](https://platform.deepseek.com) | Fast |
| **OpenAI-compatible** | Groq, Together, Mistral, etc. | Varies |

Set `MODEL_BACKEND` in `.env` to: `ollama`, `deepseek`, or `openai_compatible`.

---

## 🏗️ How It Works

```
User Topic
    ↓
[Planner Agent]     → Structured output (Zod schema) → 4–6 sub-questions
    ↓
[Researcher Agent]  → ReAct loop: web_search → wikipedia → fetch_url → store_finding
    ↓
[Critic Agent]      → Structured output → quality scores, gaps, readyToWrite flag
    ↓
[Writer Agent]      → ReAct loop: retrieve_findings → full Markdown report
    ↓
Saved to outputs/
```

---

## 📦 Key Dependencies

| Package | Purpose |
|---|---|
| `langchain` | Agent framework, AgentExecutor, createReactAgent |
| `@langchain/core` | Prompts, tools, documents |
| `@langchain/openai` | DeepSeek + OpenAI-compatible backends |
| `@langchain/ollama` | Local Ollama backend |
| `duck-duck-scrape` | DuckDuckGo web search |
| `cheerio` | HTML parsing for URL scraper |
| `zod` | Schema validation for structured output |
| `dotenv` | Environment variable loading |

---

## 🔧 Requirements

- Node.js >= 18.0.0 (for native `fetch`, `parseArgs`)
- npm >= 8
