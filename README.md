# 🏢 Decipher AI - Commercial Real Estate Analysis

**The "Carfax for Commercial Real Estate"**

Decipher AI is an AI-powered tool that provides real estate developers and underwriters with instant, intelligent analysis of commercial property deals through a simple, conversational interface.

## 🌟 Features

### Core Functionality
- **📄 PDF Document Analysis**: Upload Offering Memorandums (OM) for instant data extraction
- **🔗 URL Analysis**: Analyze listings from LoopNet and Crexy by pasting URLs
- **🤖 AI-Powered Gut Check**: Get comprehensive analysis with red flags, missing data, and recommendations
- **💬 Chat Interface**: Simple, ChatGPT-like interface for natural interaction
- **⚡ Real-time Processing**: Live updates during document processing and analysis

### Technical Features
- **📊 Deal Snapshot**: Structured display of key property metrics
- **🚩 Risk Analysis**: Automated identification of potential red flags
- **❓ Missing Data Detection**: Highlights critical missing information
- **💭 Suggested Questions**: AI-generated follow-up questions for deeper analysis
- **🎯 Fast Take Verdicts**: Quick go/no-go recommendations

## 🛠 Tech Stack

### Frontend
- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Socket.IO Client** - Real-time communication
- **Lucide Icons** - Modern icon library

### Backend
- **Node.js + Express** - API server
- **Socket.IO** - Real-time communication
- **Multer** - File upload handling
- **Puppeteer** - Web scraping for URL analysis
- **CORS** - Cross-origin resource sharing

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn package manager

### Quick Start
1. **Start the development environment:**
   ```powershell
   .\start-dev.ps1
   ```

2. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

### Manual Setup (Alternative)
If you prefer to start servers manually:

1. **Start the backend server:**
   ```bash
   cd server
   node index.js
   ```

2. **In a new terminal, start the frontend:**
   ```bash
   npm run dev
   ```

## 📁 Project Structure

```
decipher-ai/
├── src/                          # Frontend source code
│   ├── app/                      # Next.js App Router
│   │   ├── page.tsx              # Main application page
│   │   └── layout.tsx            # Root layout
│   └── components/               # React components
│       └── ChatInterface.tsx     # Main chat interface
├── server/                       # Backend API server
│   ├── routes/                   # API route handlers
│   │   ├── upload.js             # PDF file upload handling
│   │   ├── crawler.js            # URL analysis and web scraping
│   │   └── ai.js                 # AI analysis and gut check
│   ├── uploads/                  # Temporary file storage
│   ├── index.js                  # Main server file
│   ├── package.json              # Backend dependencies
│   └── .env                      # Environment configuration
├── start-dev.ps1                 # Development startup script
└── README.md                     # Project documentation
```

## 🎯 How to Use

1. **Start a Conversation**: The app welcomes you with instructions
2. **Upload a PDF**: Click "Upload PDF" to analyze an Offering Memorandum
3. **Or Paste a URL**: Enter a LoopNet or Crexy listing URL
4. **Review the Deal Snapshot**: See extracted key metrics in a structured format
5. **Read the Gut Check**: Get AI analysis with red flags and recommendations
6. **Ask Follow-up Questions**: Continue the conversation for deeper insights

## 🤖 AI Analysis Features

### Gut Check Components
- **📋 Overall Summary**: High-level deal assessment
- **🎯 Fast Take**: Quick verdict (Attractive/Caution/Investigate)
- **🚩 Red Flags**: Potential issues and risks identified
- **❓ Missing Information**: Critical data points not found
- **💭 Suggested Questions**: Recommended follow-up inquiries
- **📊 Confidence Score**: AI confidence in the analysis

## 📊 Data Schema

The AI extracts and analyzes the following key data points:

### Financial Metrics
- `askingPrice` - Property asking price
- `netOperatingIncome` - Current NOI (prioritizes actual over proforma)
- `capRate` - Calculated cap rate
- `operatingExpenses` - Annual operating expenses
- `grossRevenue` - Annual gross revenue

### Property Details
- `propertyType` - Type of commercial property
- `buildingSizeSF` - Building size in square feet
- `numberOfUnits` - Number of units/spaces
- `occupancyPercentage` - Current occupancy rate
- `yearBuilt` - Year of construction
- `fullAddress` - Property address

## 🚧 What's Built vs. Future Enhancements

### ✅ Currently Implemented
- Complete chat interface with file upload
- Backend API with PDF processing simulation
- URL crawler for LoopNet/Crexy (framework ready)
- Comprehensive AI analysis engine with gut check
- Real-time Socket.IO communication
- Deal snapshot display with all key metrics
- Red flag detection and missing data analysis

### 🔄 Ready for Integration
- **Real PDF Parsing**: Framework ready for PDF-lib or similar
- **Live AI APIs**: Structured for OpenAI/Anthropic integration
- **Enhanced Web Scraping**: Puppeteer configured for actual site scraping

### 🚧 Future Features (from PRD)
- **PDF Report Generation**: Executive summary downloads
- **User Authentication**: Multi-user support
- **Property Comps**: Comparable analysis
- **Payment System**: Credit-based monetization

---

**🎉 Your Decipher AI MVP is ready to demo and develop further!**
