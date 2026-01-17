
import React, { useState, useEffect, useRef } from 'react';
import { MemeText, Tool } from './types';
import { generateMemeTemplate, suggestMemeTexts } from './services/geminiService';
import MemeCanvas from './components/MemeCanvas';

const DEFAULT_TEXT_PROPS = {
  fontSize: 48,
  color: '#ffffff',
  isUppercase: true,
  fontWeight: '900',
  strokeColor: '#000000',
  strokeWidth: 6,
};

const App: React.FC = () => {
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [texts, setTexts] = useState<MemeText[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [suggestions, setSuggestions] = useState<{ top: string; bottom: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addTextLayer = (initialText = 'NEW TEXT', initialY = 0.5) => {
    const newText: MemeText = {
      id: Math.random().toString(36).substr(2, 9),
      text: initialText,
      x: 0.5,
      y: initialY,
      ...DEFAULT_TEXT_PROPS
    };
    setTexts(prev => [...prev, newText]);
    setSelectedTextId(newText.id);
  };

  const updateText = (id: string, updates: Partial<MemeText>) => {
    setTexts(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  const removeText = (id: string) => {
    setTexts(prev => prev.filter(t => t.id !== id));
    setSelectedTextId(null);
  };

  const handleAction = async () => {
    if (!searchQuery) return;
    setIsProcessing(true);
    try {
      const url = await generateMemeTemplate(searchQuery);
      setBackgroundImage(url);
      const ideas = await suggestMemeTexts(searchQuery);
      setSuggestions(ideas);
      if (texts.length === 0) {
        addTextLayer('TOP TEXT', 0.15);
        addTextLayer('BOTTOM TEXT', 0.85);
      }
    } catch (err) {
      console.error(err);
      alert('Action failed. Please try a different query or check your connection.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setBackgroundImage(event.target?.result as string);
        if (texts.length === 0) {
          addTextLayer('TOP TEXT', 0.15);
          addTextLayer('BOTTOM TEXT', 0.85);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const downloadMeme = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = 'ai-meme.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (e) {
      alert("Could not save image. This image source likely prevents direct manipulation (CORS). Try an AI generated one or a direct upload!");
    }
  };

  const selectedText = texts.find(t => t.id === selectedTextId);

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-slate-900">
      {/* Sidebar - Controls */}
      <div className="w-full lg:w-96 bg-slate-800 border-b lg:border-r border-slate-700 p-6 overflow-y-auto z-10 scrollbar-hide">
        <div className="flex items-center gap-2 mb-8">
          <div className="bg-blue-600 p-2 rounded-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold tracking-tight">AI Meme Magic</h1>
        </div>

        {/* Input Section */}
        <section className="mb-8">
          <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">
            Describe Template
          </label>
          <div className="flex flex-col gap-2">
            <div className="relative">
              <input
                type="text"
                placeholder="e.g. Happy cat at a computer..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAction()}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleAction}
                disabled={isProcessing || !searchQuery}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : 'AI Generate'}
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="bg-slate-700 hover:bg-slate-600 text-white text-sm font-semibold py-2 rounded-lg transition-colors"
              >
                Upload
              </button>
            </div>
            <input 
              ref={fileInputRef}
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={handleFileUpload} 
            />
          </div>
        </section>

        {/* Text Layers Section */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold uppercase text-slate-400">Text Layers</label>
            <button
              onClick={() => addTextLayer()}
              className="text-blue-500 hover:text-blue-400 text-xs font-bold"
            >
              + ADD LAYER
            </button>
          </div>
          <div className="space-y-2">
            {texts.length === 0 && (
              <p className="text-sm text-slate-500 italic">No text layers added.</p>
            )}
            {texts.map(t => (
              <div
                key={t.id}
                onClick={() => setSelectedTextId(t.id)}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  selectedTextId === t.id 
                    ? 'bg-blue-600/10 border-blue-500' 
                    : 'bg-slate-900 border-slate-700 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium truncate pr-4">{t.text || 'Empty text'}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeText(t.id); }}
                    className="text-slate-500 hover:text-red-500"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Editor Settings */}
        {selectedText && (
          <section className="mb-8 animate-in slide-in-from-bottom-2 duration-300">
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-4">Style Selected Text</label>
            <div className="space-y-4">
              <div>
                <textarea
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none h-20"
                  value={selectedText.text}
                  onChange={(e) => updateText(selectedText.id, { text: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase text-slate-500 mb-1">Font Size</label>
                  <input
                    type="range" min="10" max="200"
                    className="w-full accent-blue-600"
                    value={selectedText.fontSize}
                    onChange={(e) => updateText(selectedText.id, { fontSize: parseInt(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-slate-500 mb-1">Stroke Width</label>
                  <input
                    type="range" min="0" max="20"
                    className="w-full accent-blue-600"
                    value={selectedText.strokeWidth}
                    onChange={(e) => updateText(selectedText.id, { strokeWidth: parseInt(e.target.value) })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase text-slate-500 mb-1">Color</label>
                  <input
                    type="color"
                    className="w-full h-8 bg-slate-900 border-none rounded cursor-pointer"
                    value={selectedText.color}
                    onChange={(e) => updateText(selectedText.id, { color: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-slate-500 mb-1">Stroke Color</label>
                  <input
                    type="color"
                    className="w-full h-8 bg-slate-900 border-none rounded cursor-pointer"
                    value={selectedText.strokeColor}
                    onChange={(e) => updateText(selectedText.id, { strokeColor: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => updateText(selectedText.id, { isUppercase: !selectedText.isUppercase })}
                  className={`flex-1 py-1 px-3 rounded text-xs font-bold border transition-all ${
                    selectedText.isUppercase ? 'bg-blue-600 border-blue-500' : 'bg-slate-700 border-slate-600'
                  }`}
                >
                  UPPERCASE
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Suggestion Section */}
        {suggestions.length > 0 && (
          <section className="mb-8 pb-20">
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">AI Ideas</label>
            <div className="space-y-2">
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    if (texts.length >= 2) {
                      updateText(texts[0].id, { text: s.top });
                      updateText(texts[1].id, { text: s.bottom });
                    } else {
                      setTexts([]);
                      addTextLayer(s.top, 0.15);
                      addTextLayer(s.bottom, 0.85);
                    }
                  }}
                  className="w-full text-left p-2 bg-slate-700/50 hover:bg-slate-700 rounded border border-slate-600 text-xs transition-colors"
                >
                  <div className="font-bold opacity-60">Idea {idx + 1}:</div>
                  <div>"{s.top}" / "{s.bottom}"</div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Main Preview Area */}
      <main className="flex-1 bg-slate-950 p-6 flex flex-col relative overflow-hidden">
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl aspect-square">
            <MemeCanvas
              backgroundImage={backgroundImage}
              texts={texts}
              onTextUpdate={updateText}
              selectedTextId={selectedTextId}
              onSelectText={setSelectedTextId}
            />
          </div>
        </div>

        {/* Floating Action Bar */}
        <div className="sticky bottom-6 flex justify-center w-full pointer-events-none">
          <div className="bg-slate-800/90 backdrop-blur-md border border-slate-700 p-2 rounded-2xl shadow-2xl flex gap-2 pointer-events-auto">
            <button
              onClick={() => addTextLayer()}
              className="flex items-center gap-2 px-4 py-2 hover:bg-slate-700 rounded-xl transition-colors text-sm font-semibold text-slate-200"
            >
              <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Text
            </button>
            <div className="w-[1px] bg-slate-700 mx-1" />
            <button
              onClick={downloadMeme}
              disabled={!backgroundImage}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-xl transition-all text-sm font-bold shadow-lg shadow-blue-900/20 text-white"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Save Meme
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
