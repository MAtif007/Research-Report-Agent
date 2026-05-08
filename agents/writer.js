/**
 * agents/writer.js
 * ----------------
 * Writer Agent - UNIVERSAL topic adaptation (covers 32 categories)
 * NO DUPLICATION - Clean report structure
 */

import { getLLM, VERBOSE } from "../config/settings.js";
import { getAllFindings } from "../tools/memoryTool.js";
import { startSpinner, stopSpinner } from "../utils/display.js";

export class WriterAgent {
  async write(topic, results, avgQuality, lowQualityQuestions) {
    if (VERBOSE) console.log(`[Writer] Writing dynamic report for: '${topic}'`);
    
    startSpinner("📊 Analyzing topic category and designing report structure...");
    
    try {
      const { llm } = await getLLM(0.4);
      
      // Get all stored findings
      const allFindings = getAllFindings();
      let findingsText = "";
      
      if (allFindings && allFindings.length > 0) {
        findingsText = allFindings.map(f => f.content).join("\n\n");
      }
      
      // Build research findings summary
      let detailedFindings = "";
      results.forEach((r, i) => {
        detailedFindings += `\nQuestion ${i+1}: ${r.question}\n`;
        detailedFindings += `Answer: ${(r.answer || "No answer").substring(0, 2000)}\n\n`;
      });
      
      // Calculate proper quality score
      let qualityScore = 5;
      if (typeof avgQuality === 'number') {
        qualityScore = avgQuality;
      } else if (results.length > 0) {
        const sum = results.reduce((acc, r) => acc + (r.qualityScore || 5), 0);
        qualityScore = sum / results.length;
      }
      
      // UNIVERSAL TOPIC CLASSIFIER - 32 Categories covering EVERYTHING
      const classifierPrompt = `You are a topic classification expert. Analyze "${topic}" and classify it into ONE category.

UNIVERSAL TOPIC CATEGORIES (32 categories - covers EVERYTHING):

1. RELIGION & SPIRITUALITY - Islam, Christianity, Hinduism, Buddhism, Judaism, Sikhism, Taoism, Shinto, Indigenous Religions, Atheism, Theology, Prophets, Holy Books, Rituals, Philosophy of Religion

2. TECHNOLOGY & COMPUTING - Artificial Intelligence, Software Engineering, Programming, Web Development, Mobile Apps, Cybersecurity, Blockchain, Cloud Computing, DevOps, Data Science, Databases, Networking, IoT, AR/VR

3. AI & AUTOMATION - AI Agents, Machine Learning, Deep Learning, NLP, Computer Vision, Robotics, Automation Systems, LLMs

4. MATHEMATICS - Algebra, Calculus, Geometry, Trigonometry, Statistics, Probability, Discrete Mathematics

5. SCIENCE (CORE) - Physics, Chemistry, Biology, Astronomy, Earth Science, Scientific Method

6. NATURAL SCIENCES & ENVIRONMENT - Ecology, Climate Science, Oceanography, Meteorology, Evolution, Environmental Science, Biodiversity, Conservation

7. ANIMALS & WILDLIFE - Mammals, Birds, Reptiles, Amphibians, Fish, Insects, Marine Life, Pets, Animal Behavior, Habitats, Endangered Species, Zoology

8. SPORTS & ATHLETICS - Football, Cricket, Basketball, Tennis, Olympics, Swimming, Athletics, Gymnastics, Boxing, MMA, Golf, Cycling, Winter Sports, Esports

9. HEALTH & MEDICINE - Diseases, Treatments, Medications, Mental Health, Nutrition, Fitness, Anatomy, Physiology, Public Health, Healthcare Systems, Surgery, Pharmaceuticals

10. HISTORY & CIVILIZATIONS - Ancient History, Medieval History, Modern History, World Wars, Empires, Revolutions, Historical Figures, Archaeology, Civil Rights Movements

11. ARTS & ENTERTAINMENT - Music, Film, Television, Literature, Theater, Dance, Photography, Design, Animation, Gaming, Comics, Museums

12. BUSINESS & ECONOMICS - Marketing, Finance, Management, Entrepreneurship, Startups, Accounting, Investing, E-commerce, Business Strategy, Corporate Governance

13. EDUCATION & LEARNING - Teaching Methods, Curriculum, E-learning, Higher Education, K-12, Educational Technology, Pedagogy, Academic Research

14. POLITICS & GOVERNMENT - Political Systems, Elections, Government, Public Policy, International Relations, Diplomacy, Political Parties, Public Administration

15. PHILOSOPHY & ETHICS - Ethics, Logic, Epistemology, Metaphysics, Existentialism, Critical Thinking, Philosophical Movements

16. FOOD & CULTURE - Cuisine, Cooking, Recipes, Culinary Arts, Food Science, Cultural Traditions, Festivals, Anthropology, Sociology

17. GEOGRAPHY & TRAVEL - Countries, Cities, Landmarks, Maps, Tourism, Travel Guides, Climate Zones, Natural Wonders

18. AGRICULTURE & FARMING - Crops, Livestock, Farming Techniques, AgriTech, Soil Science, Food Production, Sustainable Agriculture

19. PSYCHOLOGY & HUMAN BEHAVIOR - Cognitive Psychology, Social Psychology, Personality, Therapy, Neuroscience, Behavioral Economics

20. ENVIRONMENT & SUSTAINABILITY - Climate Change, Renewable Energy, Pollution, Green Technology, Sustainability, Waste Management, Natural Resources

21. MILITARY & DEFENSE - Armed Forces, Weapons, Strategy, Military History, Defense Systems, Security, Peacekeeping

22. COMMUNICATION & MEDIA - Journalism, Social Media, Broadcasting, Digital Media, Public Relations, Advertising, Content Creation

23. FAMILY & RELATIONSHIPS - Parenting, Marriage, Child Development, Relationships, Counseling, Family Psychology

24. LAW & JUSTICE - Criminal Law, Civil Law, Legal Systems, Human Rights, Courts, Legal Ethics, International Law

25. TRANSPORTATION & LOGISTICS - Automotive, Aviation, Maritime, Rail, Space Travel, Supply Chain, Infrastructure, Traffic Management

26. ENERGY & POWER - Renewable Energy, Fossil Fuels, Nuclear Power, Electrical Grid, Energy Storage, Smart Grid

27. CONSTRUCTION & ARCHITECTURE - Building Design, Construction Methods, Materials, Urban Planning, Structural Engineering, Smart Cities

28. FASHION & BEAUTY - Clothing Design, Fashion Trends, Cosmetics, Personal Style, Textiles, Beauty Industry

29. GAMING & ESPORTS - Game Development, Game Design, Streaming, Competitive Gaming, Esports Tournaments

30. BIOTECHNOLOGY & GENETICS - Genetic Engineering, CRISPR, Bioinformatics, Genomics, DNA Research

31. CRYPTO & WEB3 - Cryptocurrency, DeFi, NFTs, Smart Contracts, DAOs, Blockchain Technology

32. FREELANCING & REMOTE WORK - Gig Economy, Remote Jobs, Digital Nomads, Online Income, Freelance Platforms

Return ONLY JSON:
{
  "primaryCategory": "category name from above (exact match)",
  "categoryNumber": 1-32,
  "secondaryCategory": "more specific sub-category",
  "topicType": "religion|technology|ai|mathematics|science|environment|animals|sports|health|history|arts|business|education|politics|philosophy|food|geography|agriculture|psychology|sustainability|military|communication|family|law|transportation|energy|construction|fashion|gaming|biotech|crypto|freelancing",
  "suggestedSections": [
    {"title": "section name", "description": "what to cover", "priority": 1, "wordCount": 800}
  ]
}

Topic: "${topic}"
Generate 6-8 appropriate sections customized for this EXACT topic.`;

      const classifierResponse = await llm.invoke(classifierPrompt);
      
      let classification;
      try {
        const jsonMatch = classifierResponse.content.match(/\{[\s\S]*\}/);
        classification = JSON.parse(jsonMatch[0]);
      } catch (e) {
        classification = {
          primaryCategory: "GENERAL RESEARCH",
          categoryNumber: 0,
          secondaryCategory: "General",
          topicType: "general",
          suggestedSections: [
            { title: "Introduction and Overview", description: "Basic understanding of the topic", priority: 1, wordCount: 1200 },
            { title: "Key Findings", description: "Main research discoveries", priority: 2, wordCount: 2000 },
            { title: "Detailed Analysis", description: "In-depth examination", priority: 3, wordCount: 2000 },
            { title: "Conclusion and Recommendations", description: "Summary and advice", priority: 4, wordCount: 1000 }
          ]
        };
      }
      
      console.log(`\n[Writer] 📊 Topic classified as: ${classification.primaryCategory} (Category ${classification.categoryNumber})`);
      console.log(`[Writer] 📚 Type: ${classification.topicType.toUpperCase()}`);
      
      stopSpinner(`Report structure designed for ${classification.topicType} topic`);
      startSpinner(`📝 Writing comprehensive report...`);
      
      // Generate COMPLETE report in ONE request - NO DUPLICATION
      const fullReportPrompt = `You are an expert writer. Create a COMPLETE research report on "${topic}".

TOPIC CLASSIFICATION:
- Category: ${classification.primaryCategory} (Category ${classification.categoryNumber}/32)
- Sub-category: ${classification.secondaryCategory || "General"}
- Type: ${classification.topicType}
- Quality Score: ${qualityScore.toFixed(1)}/10

RESEARCH DATA:
${detailedFindings.substring(0, 6000)}
${findingsText.substring(0, 2000)}

REPORT STRUCTURE (Create ONE report - EACH SECTION ONCE):

# ${topic}: Comprehensive Research Report

## Executive Summary
(800-1000 words - Complete overview of ALL key findings)

## Introduction
(800-1000 words - Background, importance, research objectives)

## Key Research Findings
(For each research question - detailed answer with data)

${results.map((r, i) => `### Finding ${i+1}: ${r.question}\n(Detailed answer with statistics and examples)`).join('\n\n')}

## Analysis and Discussion
(800-1000 words - Patterns, trends, implications of findings)

## Recommendations
(800-1000 words - Actionable advice based on research)

## Conclusion
(800-1000 words - Final summary - DO NOT repeat executive summary)

## References
(Source list)

CRITICAL RULES:
- NO duplicate sections - each heading appears ONCE
- Executive Summary at start ONLY
- Conclusion at end ONLY
- Do not repeat information across sections
- Use markdown formatting

Write the complete report now:`;

      const response = await llm.invoke(fullReportPrompt);
      
      stopSpinner("Report written successfully");
      
      let report = response.content;
      
      // Clean any potential duplicates
      report = this.removeDuplicateHeadings(report);
      
      // Add metadata footer (once, at the end)
      report += `\n\n---\n`;
      report += `## Report Metadata\n\n`;
      report += `| Field | Value |\n`;
      report += `|-------|-------|\n`;
      report += `| **Topic** | ${topic} |\n`;
      report += `| **Category** | ${classification.primaryCategory} |\n`;
      report += `| **Category Number** | ${classification.categoryNumber}/32 |\n`;
      report += `| **Sub-category** | ${classification.secondaryCategory || "General"} |\n`;
      report += `| **Topic Type** | ${classification.topicType.toUpperCase()} |\n`;
      report += `| **Research Quality** | ${qualityScore.toFixed(1)}/10 |\n`;
      report += `| **Questions Researched** | ${results.length} |\n`;
      report += `| **Generated** | ${new Date().toISOString()} |\n\n`;
      
      report += `---\n`;
      report += `*Report generated by AI Research Agent - Universal Topic Adaptor*\n`;
      report += `*Covers 32 categories: Religion, Technology, AI, Mathematics, Science, Environment, Animals, Sports, Health, History, Arts, Business, Education, Politics, Philosophy, Food, Geography, Agriculture, Psychology, Sustainability, Military, Communication, Family, Law, Transportation, Energy, Construction, Fashion, Gaming, Biotech, Crypto, Freelancing*\n`;
      
      console.log(`\n📊 Report Statistics:`);
      console.log(`   - Category: ${classification.primaryCategory} (${classification.categoryNumber}/32)`);
      console.log(`   - Type: ${classification.topicType}`);
      console.log(`   - Quality Score: ${qualityScore.toFixed(1)}/10`);
      console.log(`   - Sections: ${classification.suggestedSections.length}`);
      
      return report;
      
    } catch (error) {
      stopSpinner("Report generation failed");
      console.error(`[Writer] Error: ${error.message}`);
      return this.generateUniversalFallback(topic, results, avgQuality);
    }
  }
  
  removeDuplicateHeadings(report) {
    const lines = report.split('\n');
    const seenHeadings = new Set();
    const result = [];
    let inDuplicate = false;
    
    for (const line of lines) {
      const trimmed = line.trim();
      // Check for markdown headings
      if (trimmed.startsWith('#') && !trimmed.startsWith('## Report Metadata')) {
        const headingKey = trimmed.toLowerCase();
        
        if (seenHeadings.has(headingKey)) {
          inDuplicate = true;
          continue;
        }
        seenHeadings.add(headingKey);
        inDuplicate = false;
      }
      
      if (!inDuplicate) {
        result.push(line);
      }
    }
    
    return result.join('\n');
  }
  
  generateUniversalFallback(topic, results, avgQuality) {
    let qualityScore = 5;
    if (typeof avgQuality === 'number') qualityScore = avgQuality;
    
    let report = `# ${topic}: Research Report\n\n`;
    report += `## Executive Summary\n\n`;
    report += `This report provides comprehensive research findings on **${topic}**.\n\n`;
    
    report += `| Aspect | Details |\n`;
    report += `|--------|---------|\n`;
    report += `| **Topic** | ${topic} |\n`;
    report += `| **Quality Score** | ${qualityScore.toFixed(1)}/10 |\n`;
    report += `| **Questions** | ${results.length} |\n`;
    report += `| **Date** | ${new Date().toISOString()} |\n\n`;
    
    report += `## Key Findings\n\n`;
    
    results.forEach((r, i) => {
      report += `### ${i+1}. ${r.question}\n\n`;
      report += `${(r.answer || "Research findings available.").substring(0, 800)}\n\n`;
    });
    
    report += `## Conclusion\n\n`;
    report += `The research provides valuable insights into ${topic}.\n\n`;
    
    report += `---\n`;
    report += `*Generated by AI Research Agent - Universal Topic Support (32 categories)*\n`;
    
    return report;
  }
}