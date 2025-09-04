'use client';

import { useState, useRef, useEffect } from 'react';
import { Upload, Link, Send, AlertTriangle, CheckCircle } from 'lucide-react';
import io from 'socket.io-client';

interface Message {
  id: string;
  type: 'user' | 'ai' | 'system';
  content: string;
  timestamp: Date;
  dealSnapshot?: DealSnapshot;
}

interface DealSnapshot {
  askingPrice?: number;
  netOperatingIncome?: number;
  capRate?: number;
  propertyType?: string;
  buildingSizeSF?: number;
  numberOfUnits?: number;
  occupancyPercentage?: number;
  yearBuilt?: number;
  fullAddress?: string;
  pricePerUnit?: number;
  operatingExpenses?: number;
  grossRevenue?: number;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'system',
      content: "Welcome to Decipher AI! I'm here to analyze your commercial real estate deals. Upload an Offering Memorandum (PDF) or paste a URL from LoopNet or Crexy to get started.",
      timestamp: new Date()
    }
  ]);
  
  const [inputText, setInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const socketRef = useRef<any>(null);
  
  useEffect(() => {
    // Initialize Socket.IO connection
    socketRef.current = io('http://localhost:5001');
    
    // Listen for real-time updates
    socketRef.current.on('upload-progress', (data: any) => {
      setAnalysisProgress(data.message);
      if (data.status === 'processed' && data.data) {
        handleAnalysisComplete(data.data, 'PDF Upload');
      }
    });
    
    socketRef.current.on('crawler-progress', (data: any) => {
      setAnalysisProgress(data.message);
      if (data.status === 'completed' && data.data) {
        handleAnalysisComplete(data.data, 'URL Analysis');
      }
    });
    
    socketRef.current.on('ai-analysis-progress', (data: any) => {
      setAnalysisProgress(data.message);
      if (data.status === 'completed' && data.analysis) {
        handleAIAnalysisComplete(data.analysis);
      }
    });
    
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);
  
  const handleAnalysisComplete = async (extractedData: any, source: string) => {
    // Add the Deal Snapshot message
    const snapshotMessage: Message = {
      id: Date.now().toString(),
      type: 'ai',
      content: `Great! I've extracted the key data from your ${source.toLowerCase()}. Here's what I found:`,
      timestamp: new Date(),
      dealSnapshot: extractedData
    };
    
    setMessages(prev => [...prev, snapshotMessage]);
    
    // Now get the AI analysis
    setAnalysisProgress('Generating AI gut check analysis...');
    
    try {
      const response = await fetch('http://localhost:5001/api/ai/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ dealData: extractedData })
      });
      
      if (response.ok) {
        const result = await response.json();
        // The AI analysis will be handled by the socket event
      }
    } catch (error) {
      console.error('AI analysis failed:', error);
      setIsAnalyzing(false);
      setAnalysisProgress('');
    }
  };
  
  const handleAIAnalysisComplete = (analysis: any) => {
    const gutCheckMessage: Message = {
      id: (Date.now() + 1).toString(),
      type: 'ai',
      content: formatGutCheckAnalysis(analysis.gutCheck),
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, gutCheckMessage]);
    setIsAnalyzing(false);
    setAnalysisProgress('');
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: inputText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newMessage]);
    const messageText = inputText;
    setInputText('');
    setIsAnalyzing(true);

    // Check if the message is a URL
    const urlRegex = /https?:\/\/(www\.)?(loopnet\.com|crexy\.com)/i;
    if (urlRegex.test(messageText)) {
      handleUrlAnalysis(messageText);
    } else {
      // For other messages, provide a helpful response
      setTimeout(() => {
        const aiResponse: Message = {
          id: (Date.now() + 1).toString(),
          type: 'ai',
          content: "I can help you analyze commercial real estate deals! Please upload a PDF document or paste a LoopNet/Crexy URL to get started.",
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiResponse]);
        setIsAnalyzing(false);
      }, 1000);
    }
  };
  
  const handleUrlAnalysis = async (url: string) => {
    try {
      setAnalysisProgress('Starting URL analysis...');
      
      const response = await fetch('http://localhost:5001/api/crawler/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ url })
      });
      
      if (!response.ok) {
        throw new Error('URL analysis failed');
      }
      
      // Response will be handled by socket events
    } catch (error) {
      console.error('URL analysis failed:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        content: 'Sorry, I had trouble analyzing that URL. Please make sure it\'s a valid LoopNet or Crexy listing, or try uploading a PDF instead.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
      setIsAnalyzing(false);
      setAnalysisProgress('');
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      const newMessage: Message = {
        id: Date.now().toString(),
        type: 'user',
        content: `Uploaded file: ${file.name}`,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, newMessage]);
      setIsAnalyzing(true);
      setAnalysisProgress('Uploading file...');

      try {
        const formData = new FormData();
        formData.append('document', file);
        
        const response = await fetch('http://localhost:5001/api/upload', {
          method: 'POST',
          body: formData
        });
        
        if (!response.ok) {
          throw new Error('File upload failed');
        }
        
        // Response will be handled by socket events
      } catch (error) {
        console.error('File upload failed:', error);
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'ai',
          content: 'Sorry, I had trouble processing your PDF file. Please try again or make sure the file is a valid PDF document.',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, errorMessage]);
        setIsAnalyzing(false);
        setAnalysisProgress('');
      }
    } else {
      const errorMessage: Message = {
        id: Date.now().toString(),
        type: 'ai',
        content: 'Please upload a PDF file only. I can analyze Offering Memorandums and property documents in PDF format.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  
  const formatGutCheckAnalysis = (gutCheck: any) => {
    let analysis = `## 🤖 GPT-4 Powered Analysis\n\n`;
    
    analysis += `**Overall Assessment:**\n${gutCheck.summary}\n\n`;
    
    if (gutCheck.fastTake) {
      const emoji = gutCheck.fastTake.verdict === 'ATTRACTIVE' ? '😍' : 
                    gutCheck.fastTake.verdict === 'PROCEED WITH CAUTION' ? '⚠️' : 
                    gutCheck.fastTake.verdict === 'AVOID' ? '🚫' : '🤔';
      analysis += `**${emoji} Fast Take: ${gutCheck.fastTake.verdict}**\n`;
      analysis += `*Confidence: ${gutCheck.fastTake.confidence}*\n`;
      analysis += `${gutCheck.fastTake.reasoning}\n\n`;
    }
    
    if (gutCheck.keyInsights && gutCheck.keyInsights.length > 0) {
      analysis += `**💡 Key Insights:**\n`;
      gutCheck.keyInsights.forEach((insight: string, index: number) => {
        analysis += `• ${insight}\n`;
      });
      analysis += '\n';
    }
    
    if (gutCheck.redFlags && gutCheck.redFlags.length > 0) {
      analysis += `**🚩 Red Flags:**\n`;
      gutCheck.redFlags.forEach((flag: any, index: number) => {
        const severityEmoji = flag.severity === 'high' ? '🔴' : flag.severity === 'medium' ? '🟡' : '🟢';
        analysis += `${severityEmoji} **${flag.category}**: ${flag.issue}\n`;
      });
      analysis += '\n';
    }
    
    if (gutCheck.missingItems && gutCheck.missingItems.length > 0) {
      analysis += `**❓ Missing Critical Information:**\n`;
      gutCheck.missingItems.forEach((item: any, index: number) => {
        const criticalEmoji = item.severity === 'critical' ? '🔴' : '🟠';
        analysis += `${criticalEmoji} **${item.field}**: ${item.description}\n`;
      });
      analysis += '\n';
    }
    
    if (gutCheck.suggestedQuestions && gutCheck.suggestedQuestions.length > 0) {
      analysis += `**💭 Questions for Seller/Broker:**\n`;
      gutCheck.suggestedQuestions.forEach((question: string, index: number) => {
        analysis += `${index + 1}. ${question}\n`;
      });
      analysis += '\n';
    }
    
    const confidencePercent = Math.round(parseFloat(gutCheck.confidence) * 100);
    const confidenceEmoji = confidencePercent >= 80 ? '😎' : confidencePercent >= 60 ? '🙂' : '🤔';
    analysis += `**${confidenceEmoji} AI Confidence Score: ${confidencePercent}%**`;
    
    return analysis;
  };

  return (
    <div className="bg-white rounded-lg shadow-lg h-[600px] flex flex-col">
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-lg p-4 ${
              message.type === 'user' 
                ? 'bg-blue-600 text-white' 
                : message.type === 'system'
                ? 'bg-green-100 text-green-800 border border-green-200'
                : 'bg-gray-100 text-gray-800'
            }`}>
              <p className="whitespace-pre-wrap">{message.content}</p>
              
              {/* Deal Snapshot Card */}
              {message.dealSnapshot && (
                <div className="mt-4 p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-lg font-semibold text-gray-900">Deal Snapshot</h3>
                    {message.dealSnapshot.analyzedBy && (
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                        {message.dealSnapshot.analyzedBy} Analysis
                      </span>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                    <div>
                      <span className="font-medium text-gray-600">Asking Price:</span>
                      <span className="ml-2 text-gray-900">
                        {message.dealSnapshot.askingPrice ? `$${message.dealSnapshot.askingPrice.toLocaleString()}` : 'Not found'}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Property Type:</span>
                      <span className="ml-2 text-gray-900">{message.dealSnapshot.propertyType || 'Not specified'}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Cap Rate:</span>
                      <span className="ml-2 text-gray-900">
                        {message.dealSnapshot.capRate ? `${message.dealSnapshot.capRate}%` : 'Not calculated'}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">NOI:</span>
                      <span className="ml-2 text-gray-900">
                        {message.dealSnapshot.netOperatingIncome ? `$${message.dealSnapshot.netOperatingIncome.toLocaleString()}` : 'Not found'}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Building Size:</span>
                      <span className="ml-2 text-gray-900">
                        {message.dealSnapshot.buildingSizeSF ? `${message.dealSnapshot.buildingSizeSF.toLocaleString()} SF` : 'Not found'}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Occupancy:</span>
                      <span className="ml-2 text-gray-900">
                        {message.dealSnapshot.occupancyPercentage ? `${message.dealSnapshot.occupancyPercentage}%` : 'Not found'}
                      </span>
                    </div>
                    {message.dealSnapshot.pricePerUnit && (
                      <div>
                        <span className="font-medium text-gray-600">Price/Unit:</span>
                        <span className="ml-2 text-gray-900">${message.dealSnapshot.pricePerUnit.toLocaleString()}</span>
                      </div>
                    )}
                    {message.dealSnapshot.yearBuilt && (
                      <div>
                        <span className="font-medium text-gray-600">Year Built:</span>
                        <span className="ml-2 text-gray-900">{message.dealSnapshot.yearBuilt}</span>
                      </div>
                    )}
                    <div className="col-span-2">
                      <span className="font-medium text-gray-600">Address:</span>
                      <span className="ml-2 text-gray-900">{message.dealSnapshot.fullAddress || 'Not provided'}</span>
                    </div>
                  </div>
                  
                  {/* Data Quality Indicator */}
                  {message.dealSnapshot.dataQuality && (
                    <div className="pt-3 border-t border-gray-200">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-2">
                          {message.dealSnapshot.dataQuality.isProforma ? (
                            <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Proforma Data</span>
                          ) : message.dealSnapshot.dataQuality.hasActualFinancials ? (
                            <span className="bg-green-100 text-green-800 px-2 py-1 rounded">Actual Financials</span>
                          ) : (
                            <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded">Mixed Data</span>
                          )}
                        </div>
                        <span className="text-gray-500">
                          Confidence: {Math.round((message.dealSnapshot.dataQuality.confidence || 0) * 100)}%
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              <div className="text-xs opacity-70 mt-2">
                {message.timestamp.toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}
        
        {/* Loading indicator */}
        {isAnalyzing && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-800 rounded-lg p-4 max-w-[80%]">
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <span>{analysisProgress || 'Processing...'}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center space-x-2 mb-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center px-3 py-2 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <Upload size={16} className="mr-1" />
            Upload PDF
          </button>
          <span className="text-gray-400">or</span>
          <button
            onClick={() => setInputText('https://')}
            className="flex items-center px-3 py-2 text-sm bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
          >
            <Link size={16} className="mr-1" />
            Paste URL
          </button>
        </div>
        
        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Let's decipher your deal..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputText.trim() || isAnalyzing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={16} />
          </button>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>
    </div>
  );
}
