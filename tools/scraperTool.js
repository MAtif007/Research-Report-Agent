/**
 * tools/searchTool.js
 * -------------------
 * DuckDuckGo and Wikipedia search tools
 */

import { DynamicTool } from "@langchain/core/tools";
import ddg from 'duck-duck-scrape';
import * as cheerio from 'cheerio';

// ─── DuckDuckGo Search Tool ───────────────────────────────────────────────────

export const searchTool = new DynamicTool({
  name: "web_search",
  description: "Search the web using DuckDuckGo for recent information",
  func: async (query) => {
    try {
      const searchResults = await ddg.search(query, {
        safeSearch: ddg.SafeSearchType.OFF,
        maxResults: 5
      });
      
      if (!searchResults.results || searchResults.results.length === 0) {
        return "No search results found.";
      }
      
      let result = `Search results for "${query}":\n\n`;
      
      for (const item of searchResults.results.slice(0, 5)) {
        result += `Title: ${item.title}\n`;
        result += `URL: ${item.url}\n`;
        result += `Snippet: ${item.description}\n\n`;
      }
      
      return result;
    } catch (error) {
      console.error(`Search error: ${error.message}`);
      return `Search failed: ${error.message}`;
    }
  },
});

// ─── Wikipedia Search Tool ────────────────────────────────────────────────────

export const wikipediaTool = new DynamicTool({
  name: "wikipedia",
  description: "Search Wikipedia for background information on a topic",
  func: async (query) => {
    try {
      const searchUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
      const response = await fetch(searchUrl);
      
      if (!response.ok) {
        // Try search instead
        const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&origin=*`;
        const searchResponse = await fetch(searchUrl);
        const searchData = await searchResponse.json();
        
        if (searchData.query && searchData.query.search.length > 0) {
          const firstResult = searchData.query.search[0];
          const pageUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(firstResult.title)}`;
          const pageResponse = await fetch(pageUrl);
          const pageData = await pageResponse.json();
          
          return `Wikipedia summary for "${firstResult.title}":\n\n${pageData.extract || "No summary available."}\n\nSource: ${pageData.content_urls?.desktop?.page || "https://en.wikipedia.org"}`;
        }
        
        return `No Wikipedia page found for "${query}".`;
      }
      
      const data = await response.json();
      
      let result = `Wikipedia summary for "${data.title || query}":\n\n`;
      result += `${data.extract || "No summary available."}\n\n`;
      result += `Source: ${data.content_urls?.desktop?.page || "https://en.wikipedia.org"}`;
      
      return result;
    } catch (error) {
      console.error(`Wikipedia error: ${error.message}`);
      return `Wikipedia search failed: ${error.message}`;
    }
  },
});

// ─── URL Scraper Tool ─────────────────────────────────────────────────────────

export const scraperTool = new DynamicTool({
  name: "fetch_url",
  description: "Fetch and read the full content of a webpage",
  func: async (url) => {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      if (!response.ok) {
        return `Failed to fetch URL: ${response.status} ${response.statusText}`;
      }
      
      const html = await response.text();
      const $ = cheerio.load(html);
      
      // Remove script and style elements
      $('script, style, nav, footer, header').remove();
      
      // Get main content (try common content selectors)
      let content = '';
      const contentSelectors = ['main', 'article', '.content', '#content', '.post-content', '.entry-content'];
      
      for (const selector of contentSelectors) {
        const selectedContent = $(selector).text();
        if (selectedContent && selectedContent.length > content.length) {
          content = selectedContent;
        }
      }
      
      // Fallback to body if no content found
      if (!content || content.length < 100) {
        content = $('body').text();
      }
      
      // Clean up whitespace
      content = content.replace(/\s+/g, ' ').trim();
      
      // Limit length to avoid token issues
      if (content.length > 3000) {
        content = content.substring(0, 3000) + "... (truncated)";
      }
      
      return `Content from ${url}:\n\n${content}`;
    } catch (error) {
      console.error(`Scraper error: ${error.message}`);
      return `Failed to scrape URL: ${error.message}`;
    }
  },
});