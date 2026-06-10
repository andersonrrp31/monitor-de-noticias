import React, { useState, useEffect } from 'react';
import { RefreshCw, Newspaper, ExternalLink, AlertTriangle, ShieldAlert, Clock, TrendingUp, BookOpen, Sparkles } from 'lucide-react';

// API Key desde variable de entorno (archivo .env → VITE_GEMINI_API_KEY)
const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string;

const fetchWithRetry = async (url, options, retries = 5) => {
  const delays = [1000, 2000, 4000, 8000, 16000];
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`Error HTTP: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(res => setTimeout(res, delays[i]));
    }
  }
};

export default function App() {
  const [news, setNews] = useState("");
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Nuevos estados para las funciones adicionales de IA
  const [activeTab, setActiveTab] = useState('news');
  const [impactText, setImpactText] = useState("");
  const [simpleText, setSimpleText] = useState("");
  const [loadingExtra, setLoadingExtra] = useState(false);

  const fetchNews = async () => {
    setLoading(true);
    setError(null);
    setSources([]);
    setNews("");

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
      
      const prompt = "Busca las noticias más actuales, de última hora y relevantes sobre el conflicto, tensiones o enfrentamientos entre Irán y Estados Unidos. Resume la situación actual detallando los eventos más recientes de forma objetiva y estructurada. Responde en español.";

      const payload = {
        contents: [{ parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }]
      };

      const result = await fetchWithRetry(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!text) {
        throw new Error("No se pudo obtener el contenido de las noticias.");
      }

      // Extract unique sources
      const extractedSources = [];
      const attributions = result.candidates?.[0]?.groundingMetadata?.groundingAttributions || [];
      
      attributions.forEach(attr => {
        if (attr.web?.uri && attr.web?.title) {
          if (!extractedSources.find(s => s.uri === attr.web.uri)) {
            extractedSources.push({ uri: attr.web.uri, title: attr.web.title });
          }
        }
      });

      setNews(text);
      setSources(extractedSources);
      setLastUpdated(new Date());

      // Resetear pestañas adicionales al buscar nuevas noticias
      setActiveTab('news');
      setImpactText("");
      setSimpleText("");

    } catch (err) {
      console.error(err);
      setError("Hubo un problema al buscar las noticias más recientes. Por favor, intenta de nuevo más tarde.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  const generateExtraFeature = async (type) => {
    if (!news) return;
    if (type === 'impact' && impactText) { setActiveTab('impact'); return; }
    if (type === 'simple' && simpleText) { setActiveTab('simple'); return; }

    setActiveTab(type);
    setLoadingExtra(true);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
      
      let prompt = "";
      if (type === 'impact') {
        prompt = `Basado estrictamente en el siguiente reporte de noticias, analiza el impacto global que estos eventos podrían tener en la economía mundial, los mercados de energía (petróleo) y las relaciones internacionales. Sé analítico, estructurado y usa viñetas.\n\nReporte:\n${news}`;
      } else if (type === 'simple') {
        prompt = `Toma el siguiente reporte de noticias geopolíticas y explícalo de forma extremadamente sencilla, didáctica y fácil de entender para alguien que no tiene conocimientos de política internacional. Usa un tono amigable y analogías simples si es necesario.\n\nReporte:\n${news}`;
      }

      const payload = {
        contents: [{ parts: [{ text: prompt }] }]
      };

      const result = await fetchWithRetry(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (text) {
        if (type === 'impact') setImpactText(text);
        if (type === 'simple') setSimpleText(text);
      }
    } catch (err) {
      console.error(err);
      // Opcional: Podrías añadir un estado de error específico aquí si lo deseas
    } finally {
      setLoadingExtra(false);
    }
  };

  // Simple Markdown parser for the AI response
  const renderText = (text) => {
    return text.split('\n').map((line, i) => {
      if (line.trim() === '') return <div key={i} className="h-3"></div>;
      
      const boldRegex = /\*\*(.*?)\*\*/g;
      
      if (line.startsWith('### ')) {
        return <h3 key={i} className="text-lg font-bold mt-4 mb-2 text-slate-800">{line.replace('### ', '').replace(boldRegex, '$1')}</h3>;
      }
      if (line.startsWith('## ')) {
        return <h2 key={i} className="text-xl font-bold mt-5 mb-3 text-slate-900 border-b pb-2">{line.replace('## ', '').replace(boldRegex, '$1')}</h2>;
      }
      if (line.startsWith('# ')) {
        return <h1 key={i} className="text-2xl font-bold mt-6 mb-4 text-slate-900">{line.replace('# ', '').replace(boldRegex, '$1')}</h1>;
      }
      
      if (line.startsWith('* ') || line.startsWith('- ')) {
        const content = line.substring(2);
        const elements = [];
        let lastIndex = 0;
        let match;
        const localBoldRegex = /\*\*(.*?)\*\*/g;
        
        while ((match = localBoldRegex.exec(content)) !== null) {
          if (match.index > lastIndex) elements.push(content.substring(lastIndex, match.index));
          elements.push(<strong key={`bold-${match.index}`} className="font-semibold text-slate-900">{match[1]}</strong>);
          lastIndex = localBoldRegex.lastIndex;
        }
        if (lastIndex < content.length) elements.push(content.substring(lastIndex));

        return (
          <li key={i} className="ml-6 list-disc mb-2 text-slate-700 leading-relaxed">
            {elements.length > 0 ? elements : content}
          </li>
        );
      }

      const elements = [];
      let lastIndex = 0;
      let match;
      const localBoldRegex = /\*\*(.*?)\*\*/g;
      
      while ((match = localBoldRegex.exec(line)) !== null) {
        if (match.index > lastIndex) elements.push(line.substring(lastIndex, match.index));
        elements.push(<strong key={`bold-${match.index}`} className="font-semibold text-slate-900">{match[1]}</strong>);
        lastIndex = localBoldRegex.lastIndex;
      }
      if (lastIndex < line.length) elements.push(line.substring(lastIndex));

      return <p key={i} className="mb-3 text-slate-700 leading-relaxed">{elements.length > 0 ? elements : line}</p>;
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <header className="bg-slate-900 rounded-t-2xl p-6 text-white shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-red-500" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Monitor de Crisis</h1>
              <p className="text-slate-400 text-sm">Estados Unidos e Irán</p>
            </div>
          </div>
          
          <button 
            onClick={fetchNews}
            disabled={loading}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-slate-700"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Actualizando...' : 'Actualizar Noticias'}
          </button>
        </header>

        {/* Main Content */}
        <main className="bg-white rounded-b-2xl shadow-xl p-6 md:p-8">
          
          {/* Status Bar */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
            <div className="flex items-center gap-2 text-slate-500 text-sm">
              <Clock className="w-4 h-4" />
              <span>
                {lastUpdated 
                  ? `Última actualización: ${lastUpdated.toLocaleTimeString()}` 
                  : 'Buscando información...'}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs font-medium px-2 py-1 bg-blue-50 text-blue-700 rounded-full">
              <Newspaper className="w-3 h-3" />
              Impulsado por IA
            </div>
          </div>

          {/* AI Feature Tabs */}
          {!loading && !error && news && (
            <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-4">
              <button
                onClick={() => setActiveTab('news')}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2 ${activeTab === 'news' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                <Newspaper className="w-4 h-4" />
                Noticias Generales
              </button>
              <button
                onClick={() => generateExtraFeature('impact')}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2 ${activeTab === 'impact' ? 'bg-blue-600 text-white shadow-sm' : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'}`}
              >
                <TrendingUp className="w-4 h-4" />
                ✨ Análisis de Impacto
              </button>
              <button
                onClick={() => generateExtraFeature('simple')}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2 ${activeTab === 'simple' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'}`}
              >
                <BookOpen className="w-4 h-4" />
                ✨ Explicación Sencilla
              </button>
            </div>
          )}

          {/* Loading State */}
          {(loading || loadingExtra) && (
            <div className="space-y-4 animate-pulse">
              <div className="h-6 bg-slate-200 rounded w-3/4"></div>
              <div className="h-4 bg-slate-200 rounded w-full"></div>
              <div className="h-4 bg-slate-200 rounded w-full"></div>
              <div className="h-4 bg-slate-200 rounded w-5/6"></div>
              <div className="h-6 bg-slate-200 rounded w-1/2 mt-8"></div>
              <div className="h-4 bg-slate-200 rounded w-full"></div>
              <div className="h-4 bg-slate-200 rounded w-4/5"></div>
            </div>
          )}

          {/* Error State */}
          {error && !loading && !loadingExtra && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
              <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-red-800 mb-2">Error de conexión</h3>
              <p className="text-red-600">{error}</p>
              <button 
                onClick={fetchNews}
                className="mt-4 bg-red-100 hover:bg-red-200 text-red-800 px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Reintentar
              </button>
            </div>
          )}

          {/* Main Content Area */}
          {!loading && !loadingExtra && !error && (
            <div className="prose max-w-none">
              {activeTab === 'news' && news && renderText(news)}
              {activeTab === 'impact' && impactText && (
                <div className="bg-blue-50/50 p-6 rounded-xl border border-blue-100">
                  <h2 className="text-xl font-bold text-blue-900 mb-4 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-600" />
                    Impacto Global Proyectado
                  </h2>
                  {renderText(impactText)}
                </div>
              )}
              {activeTab === 'simple' && simpleText && (
                <div className="bg-emerald-50/50 p-6 rounded-xl border border-emerald-100">
                  <h2 className="text-xl font-bold text-emerald-900 mb-4 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-emerald-600" />
                    En Palabras Sencillas
                  </h2>
                  {renderText(simpleText)}
                </div>
              )}
            </div>
          )}

          {/* Sources Section */}
          {!loading && !error && sources.length > 0 && activeTab === 'news' && (
            <div className="mt-10 pt-8 border-t border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <ExternalLink className="w-5 h-5 text-slate-500" />
                Fuentes Consultadas
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {sources.map((source, index) => (
                  <a 
                    key={index}
                    href={source.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50 transition-colors group"
                  >
                    <span className="text-sm font-medium text-slate-800 group-hover:text-blue-700 line-clamp-2">
                      {source.title}
                    </span>
                    <span className="text-xs text-slate-500 mt-1 truncate">
                      {new URL(source.uri).hostname.replace('www.', '')}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

        </main>
        
        {/* Footer */}
        <footer className="text-center text-slate-400 text-sm mt-6">
          <p>Esta aplicación recopila y resume noticias en tiempo real desde internet.</p>
          <p>La información es generada por IA y puede no ser exhaustiva.</p>
        </footer>

      </div>
    </div>
  );
}