const express = require('express');
const { generateGutCheckAnalysis, generateFollowUpAnalysis } = require('../services/openaiService');
const router = express.Router();

// POST /api/ai/analyze - Generate AI analysis and gut check
router.post('/analyze', async (req, res) => {
  try {
    const { dealData, analysisType = 'full' } = req.body;
    
    if (!dealData) {
      return res.status(400).json({ error: 'Deal data is required for analysis' });
    }
    
    console.log('🤖 Starting AI analysis for deal...');
    
    // Emit progress update
    req.io.emit('ai-analysis-progress', {
      status: 'starting',
      message: 'Initializing AI analysis engine...'
    });
    
    // Simulate AI processing delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    req.io.emit('ai-analysis-progress', {
      status: 'analyzing',
      message: 'Analyzing deal fundamentals...'
    });
    
    // Generate real AI analysis using GPT-4
    const gutCheckAnalysis = await generateGutCheckAnalysis(dealData);
    
    const analysis = {
      dealSnapshot: dealData,
      gutCheck: gutCheckAnalysis,
      timestamp: new Date().toISOString(),
      analyzedBy: 'GPT-4'
    };
    
    req.io.emit('ai-analysis-progress', {
      status: 'completed',
      message: 'GPT-4 analysis complete',
      analysis: analysis
    });
    
    console.log('✅ GPT-4 analysis completed');
    
    res.json({
      success: true,
      message: 'AI analysis completed successfully',
      analysis: analysis
    });
    
  } catch (error) {
    console.error('AI Analysis error:', error);
    
    req.io.emit('ai-analysis-progress', {
      status: 'error',
      message: `Analysis failed: ${error.message}`,
      error: error.message
    });
    
    res.status(500).json({ 
      error: 'Analysis failed', 
      message: error.message 
    });
  }
});

// POST /api/ai/gut-check - Generate quick gut check summary
router.post('/gut-check', async (req, res) => {
  try {
    const { dealData } = req.body;
    
    if (!dealData) {
      return res.status(400).json({ error: 'Deal data is required for gut check' });
    }
    
    console.log('🎯 Generating GPT-4 gut check analysis...');
    
    const gutCheck = await generateGutCheckAnalysis(dealData);
    
    res.json({
      success: true,
      message: 'GPT-4 gut check completed successfully',
      gutCheck: gutCheck
    });
    
  } catch (error) {
    console.error('GPT-4 Gut Check error:', error);
    res.status(500).json({ 
      error: 'AI gut check failed', 
      message: error.message 
    });
  }
});

// GET /api/ai/test - Test OpenAI API connection
router.get('/test', async (req, res) => {
  try {
    console.log('🧪 Testing OpenAI API connection...');
    
    const OpenAI = require('openai');
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    
    const testCompletion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "user", content: "Say 'Hello from Decipher AI!' in exactly that format." }
      ],
      max_tokens: 20
    });
    
    res.json({
      success: true,
      message: 'OpenAI API connection successful',
      response: testCompletion.choices[0].message.content,
      model: testCompletion.model,
      tokensUsed: testCompletion.usage?.total_tokens
    });
    
  } catch (error) {
    console.error('🚨 OpenAI API test failed:', error);
    res.status(500).json({
      success: false,
      error: 'OpenAI API test failed',
      message: error.message,
      code: error.code,
      status: error.status
    });
  }
});

// POST /api/ai/follow-up - Generate follow-up analysis based on user questions
router.post('/follow-up', async (req, res) => {
  try {
    const { question, dealData, previousAnalysis } = req.body;
    
    if (!question || !dealData) {
      return res.status(400).json({ error: 'Question and deal data are required' });
    }
    
    console.log('💭 Generating follow-up analysis for:', question);
    
    const followUpResponse = await generateFollowUpAnalysis(question, dealData, previousAnalysis);
    
    res.json({
      success: true,
      message: 'Follow-up analysis completed',
      response: followUpResponse,
      question: question
    });
    
  } catch (error) {
    console.error('Follow-up analysis error:', error);
    res.status(500).json({ 
      error: 'Follow-up analysis failed', 
      message: error.message 
    });
  }
});

// All analysis functions have been replaced with GPT-4 powered analysis
// See services/openaiService.js for the AI-powered implementations

module.exports = router;
