'use client';

import ChatInterface from '@/components/ChatInterface';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Decipher AI
            </h1>
            <p className="text-xl text-gray-600">
              The Carfax for Commercial Real Estate
            </p>
          </div>
          
          {/* Main Chat Interface */}
          <ChatInterface />
        </div>
      </div>
    </div>
  );
}
