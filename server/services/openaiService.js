const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// System prompt for commercial real estate analysis
const SYSTEM_PROMPT = `You are a world-class commercial real estate analyst and underwriter with 20+ years of experience. Your role is to analyze commercial property documents and provide professional insights.

IMPORTANT GUIDELINES:
- Always prioritize ACTUAL/CURRENT financial data over PROFORMA projections
- Extract data exactly as presented - do not estimate or calculate missing values
- Flag when data appears to be proforma vs actual
- Be conservative in your analysis and highlight risks
- Focus on the key metrics that matter most to developers and underwriters

You will receive commercial real estate documents (Offering Memorandums, listing details, etc.) and must:
1. Extract key financial and property data into a structured format
2. Provide a comprehensive "gut check" analysis with red flags and recommendations

Your analysis should match the expertise level expected by sophisticated real estate professionals.`;

// Extract data from PDF text using GPT-4
async function extractDataFromText(pdfText, fileName) {
  try {
    console.log('🤖 Using GPT-4 to analyze document:', fileName);
    
    const prompt = `You are analyzing a commercial real estate Offering Memorandum. Extract ONLY the data that is explicitly stated in the document - do not calculate, estimate, or infer values.

Look for these specific terms and variations:
- Asking Price: "asking price", "sale price", "price", "$X,XXX,XXX"
- NOI: "net operating income", "NOI", "net income"
- Cap Rate: "cap rate", "capitalization rate", "X.X%" near income/price
- Property Type: "office", "retail", "industrial", "multifamily", "self-storage", etc.
- Building Size: "square feet", "SF", "sq ft", "building size"
- Units: "units", "apartments", "suites", "spaces"
- Occupancy: "occupancy", "occupied", "leased", "X% occupied"
- Year Built: "built", "constructed", "year built"
- Operating Expenses: "operating expenses", "opex", "expenses"
- Gross Revenue: "gross income", "gross revenue", "total income"

Pay special attention to:
- Tables with financial data
- Summary sections
- Property overview sections
- Executive summary

Return ONLY this JSON format:
{
  "askingPrice": number or null,
  "netOperatingIncome": number or null,
  "capRate": number or null,
  "propertyType": string or null,
  "buildingSizeSF": number or null,
  "numberOfUnits": number or null,
  "occupancyPercentage": number or null,
  "yearBuilt": number or null,
  "fullAddress": string or null,
  "operatingExpenses": number or null,
  "grossRevenue": number or null,
  "dataQuality": {
    "isProforma": boolean,
    "hasActualFinancials": boolean,
    "confidence": number between 0-1,
    "extractedFrom": "description of where key data was found"
  }
}

Document text:
${pdfText.substring(0, 12000)}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt }
      ],
      temperature: 0.1, // Low temperature for consistent extraction
      max_tokens: 2000
    });
    
    console.log('📝 GPT-4 Turbo Response received, tokens used:', completion.usage?.total_tokens);

    const responseText = completion.choices[0].message.content;
    
    // Parse the JSON response
    let extractedData;
    try {
      // Remove any markdown formatting if present
      const cleanedResponse = responseText.replace(/```json\n?|\n?```/g, '').trim();
      extractedData = JSON.parse(cleanedResponse);
    } catch (parseError) {
      console.error('Failed to parse GPT response as JSON:', parseError);
      console.log('GPT Response:', responseText);
      throw new Error('AI response could not be parsed');
    }

    // Add metadata
    extractedData.analyzedBy = 'GPT-4';
    extractedData.analyzedAt = new Date().toISOString();
    extractedData.sourceDocument = fileName;

    return extractedData;
    
  } catch (error) {
    console.error('🚨 OpenAI extraction error:', error.message);
    console.error('🔍 Error details:', {
      type: error.constructor.name,
      status: error.status,
      code: error.code
    });
    
    // Return a more helpful error
    throw new Error(`AI analysis failed: ${error.message}`);
  }
}

// Generate gut check analysis using GPT-4
async function generateGutCheckAnalysis(dealData) {
  try {
    console.log('🎯 Using GPT-4 to generate gut check analysis...');
    
    const prompt = `Analyze this commercial real estate deal data and provide a comprehensive "gut check" analysis. Return your response as valid JSON in this format:

{
  "summary": "2-3 sentence overall assessment",
  "fastTake": {
    "verdict": "ATTRACTIVE" | "PROCEED WITH CAUTION" | "INVESTIGATE FURTHER" | "AVOID",
    "confidence": "High" | "Medium" | "Low",
    "reasoning": "brief explanation of verdict"
  },
  "redFlags": [
    {
      "severity": "high" | "medium" | "low",
      "category": "Returns" | "Risk" | "Operations" | "Market" | "Property Condition",
      "issue": "specific issue description"
    }
  ],
  "missingItems": [
    {
      "severity": "critical" | "important",
      "field": "field name",
      "description": "why this data is important"
    }
  ],
  "keyInsights": [
    "bullet point insights based on the data"
  ],
  "suggestedQuestions": [
    "specific questions to ask seller/broker"
  ],
  "confidence": number between 0-1
}

Deal Data:
${JSON.stringify(dealData, null, 2)}

Focus on:
1. Cap rate reasonableness for property type and market
2. Occupancy and income stability
3. Operating expense ratios
4. Age and condition implications
5. Missing critical data that affects analysis
6. Potential red flags or concerns

Be professional but direct. This analysis will be used by experienced developers and underwriters.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt }
      ],
      temperature: 0.3, // Slightly higher for more nuanced analysis
      max_tokens: 3000
    });
    
    console.log('🎯 GPT-4 Turbo Gut Check completed, tokens used:', completion.usage?.total_tokens);

    const responseText = completion.choices[0].message.content;
    
    // Parse the JSON response
    let gutCheckAnalysis;
    try {
      const cleanedResponse = responseText.replace(/```json\n?|\n?```/g, '').trim();
      gutCheckAnalysis = JSON.parse(cleanedResponse);
    } catch (parseError) {
      console.error('Failed to parse GPT gut check response:', parseError);
      console.log('GPT Response:', responseText);
      throw new Error('AI gut check analysis could not be parsed');
    }

    return gutCheckAnalysis;
    
  } catch (error) {
    console.error('OpenAI gut check error:', error);
    throw error;
  }
}

// Generate follow-up analysis based on user questions
async function generateFollowUpAnalysis(question, dealData, previousAnalysis) {
  try {
    console.log('💭 GPT-4 generating follow-up analysis...');
    
    const prompt = `A user has asked a follow-up question about this commercial real estate deal. Provide a professional, detailed response based on the deal data and previous analysis.

User Question: "${question}"

Deal Data:
${JSON.stringify(dealData, null, 2)}

Previous Analysis Summary:
${JSON.stringify(previousAnalysis, null, 2)}

Provide a helpful, specific response that:
1. Directly addresses their question
2. References specific data points from the deal
3. Offers professional insights and recommendations
4. Suggests additional considerations if relevant

Keep the response conversational but professional - like talking to an experienced developer or underwriter.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt }
      ],
      temperature: 0.4,
      max_tokens: 1000
    });

    return completion.choices[0].message.content;
    
  } catch (error) {
    console.error('OpenAI follow-up error:', error);
    throw error;
  }
}

module.exports = {
  extractDataFromText,
  generateGutCheckAnalysis,
  generateFollowUpAnalysis
};
