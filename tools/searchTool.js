/**
 * tools/searchTool.js
 * -------------------
 * TRUE RAG System with REAL-TIME STREAMING OUTPUT
 */

import { DynamicTool } from "@langchain/core/tools";
import { getLLM, VERBOSE } from "../config/settings.js";
import { startSpinner, updateSpinnerMessage, stopSpinner, streamText } from "../utils/display.js";

let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1000;

async function rateLimit() {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    await new Promise(resolve => setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest));
  }
  lastRequestTime = Date.now();
}

// ─── Wikipedia Search with Streaming ─────────────────────────────────────────

export const wikipediaTool = new DynamicTool({
  name: "wikipedia",
  description: "Search Wikipedia for ANY topic with real-time output",
  func: async (query) => {
    try {
      startSpinner(`🔍 Searching Wikipedia for: "${query.substring(0, 50)}..."`);
      
      await rateLimit();
      
      // Show search progress
      updateSpinnerMessage(`📚 Querying Wikipedia API...`);
      
      const encodedTerm = encodeURIComponent(query);
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodedTerm}&format=json&origin=*&srlimit=3`;
      const searchResponse = await fetch(searchUrl);
      const searchData = await searchResponse.json();
      
      if (!searchData.query?.search?.length) {
        stopSpinner(`No Wikipedia results found for "${query.substring(0, 40)}"`);
        return `No Wikipedia information found for "${query}".`;
      }
      
      updateSpinnerMessage(`📖 Found ${searchData.query.search.length} articles, fetching content...`);
      
      // Stream results as they come
      console.log(`\n📚 **Wikipedia Results for: "${query.substring(0, 60)}"**\n`);
      
      for (let i = 0; i < Math.min(3, searchData.query.search.length); i++) {
        const page = searchData.query.search[i];
        updateSpinnerMessage(`📄 Reading article ${i+1}: ${page.title.substring(0, 40)}...`);
        
        const pageUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=true&explaintext=true&titles=${encodeURIComponent(page.title)}&format=json&origin=*`;
        const pageResponse = await fetch(pageUrl);
        const pageData = await pageResponse.json();
        
        const pages = pageData.query?.pages;
        if (pages) {
          const pageId = Object.keys(pages)[0];
          const content = pages[pageId];
          
          // Stream title
          process.stdout.write(`\n📌 **${i+1}. ${content.title}**\n`);
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Stream content chunk by chunk
          const extract = content.extract || page.snippet?.replace(/<[^>]*>/g, '') || 'No preview available';
          const chunks = extract.match(/.{1,100}/g) || [];
          
          for (let j = 0; j < Math.min(10, chunks.length); j++) {
            process.stdout.write(chunks[j]);
            await new Promise(resolve => setTimeout(resolve, 30)); // Typewriter effect
          }
          
          if (extract.length > 300) process.stdout.write('...');
          console.log(`\n🔗 Read more: https://en.wikipedia.org/wiki/${encodeURIComponent(content.title)}\n`);
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      
      stopSpinner(`Wikipedia research complete`);
      return `Wikipedia search completed for "${query}"`;
      
    } catch (error) {
      stopSpinner(`Wikipedia search failed`);
      console.error(`Wikipedia error: ${error.message}`);
      return `Wikipedia search failed: ${error.message}`;
    }
  },
});

// ─── Web Search with Year-by-Year Streaming ───────────────────────────────────

export const searchTool = new DynamicTool({
  name: "web_search",
  description: "Search the web with yearly breakdown and streaming results",
  func: async (query) => {
    try {
      console.log(`\n🌐 **Web Research: ${query}**\n`);
      
      // Show loading animation
      startSpinner(`🔍 Searching web for recent information...`);
      
      // Get current year for context
      const currentYear = new Date().getFullYear();
      const years = [currentYear, currentYear - 1, currentYear - 2];
      
      let allResults = [];
      
      // Search year by year with visible progress
      for (let i = 0; i < years.length; i++) {
        const year = years[i];
        updateSpinnerMessage(`📅 Searching ${year} data...`);
        
        await rateLimit();
        
        const yearQuery = `${query} ${year}`;
        const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(yearQuery)}&format=json&no_html=1`;
        
        try {
          const response = await fetch(url);
          const data = await response.json();
          
          if (data.AbstractText) {
            // Stream year header
            console.log(`\n📅 **${year} Developments**`);
            console.log('─'.repeat(40));
            
            // Stream content chunk by chunk
            const text = data.AbstractText.substring(0, 500);
            const chunks = text.match(/.{1,80}/g) || [];
            
            for (const chunk of chunks) {
              process.stdout.write(chunk);
              await new Promise(resolve => setTimeout(resolve, 20));
            }
            
            console.log('\n');
            allResults.push({ year, content: data.AbstractText });
          }
          
          if (data.RelatedTopics && data.RelatedTopics.length) {
            console.log(`\n📌 Related findings for ${year}:`);
            for (const topic of data.RelatedTopics.slice(0, 2)) {
              if (topic.Text) {
                const shortText = topic.Text.substring(0, 150);
                process.stdout.write(`  • `);
                for (const char of shortText) {
                  process.stdout.write(char);
                  await new Promise(resolve => setTimeout(resolve, 10));
                }
                console.log('...');
              }
            }
          }
          
          await new Promise(resolve => setTimeout(resolve, 500));
          
        } catch (e) {
          console.log(`⚠️ No data found for ${year}`);
        }
      }
      
      stopSpinner(`Web research complete for last ${years.length} years`);
      
      // Final summary
      console.log(`\n📊 **Research Summary:**`);
      console.log(`✓ Searched ${years.length} years of data`);
      console.log(`✓ Found ${allResults.length} relevant sources`);
      console.log(`\n💡 Use 'fetch_url' tool to read full articles from URLs\n`);
      
      return `Web search completed for "${query}"`;
      
    } catch (error) {
      stopSpinner(`Web search failed`);
      console.error(`Search error: ${error.message}`);
      return `Web search failed: ${error.message}`;
    }
  },
});

// ─── URL Scraper with Streaming ───────────────────────────────────────────────

export const scraperTool = new DynamicTool({
  name: "fetch_url",
  description: "Fetch and stream URL content in real-time",
  func: async (url) => {
    try {
      startSpinner(`📡 Fetching content from URL...`);
      
      if (!url.startsWith('http')) {
        url = 'https://' + url;
      }
      
      updateSpinnerMessage(`🌐 Connecting to ${url.substring(0, 50)}...`);
      
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Research Agent)' }
      });
      
      if (!response.ok) {
        stopSpinner(`Failed to fetch`);
        return `Failed to fetch ${url}: HTTP ${response.status}`;
      }
      
      updateSpinnerMessage(`📥 Reading content...`);
      const html = await response.text();
      
      // Simple text extraction
      const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      const preview = text.substring(0, 1000);
      
      stopSpinner(`Content fetched (${Math.round(text.length / 1024)} KB)`);
      
      console.log(`\n📄 **Content from: ${url}**\n`);
      
      // Stream content in chunks
      const chunks = preview.match(/.{1,100}/g) || [];
      for (let i = 0; i < chunks.length; i++) {
        process.stdout.write(chunks[i]);
        if (i % 5 === 4) {
          await new Promise(resolve => setTimeout(resolve, 50));
          process.stdout.write('\n');
        } else {
          await new Promise(resolve => setTimeout(resolve, 15));
        }
      }
      
      if (text.length > 1000) {
        console.log(`\n\n... (${Math.round(text.length / 1024)} KB total, preview only)`);
      }
      
      console.log(`\n🔗 Source: ${url}\n`);
      
      return `Content fetched from ${url}`;
      
    } catch (error) {
      stopSpinner(`Fetch failed`);
      console.error(`Scraper error: ${error.message}`);
      return `Failed to fetch URL: ${error.message}`;
    }
  },
});

export const tools = {
  wikipediaTool,
  searchTool,
  scraperTool
};