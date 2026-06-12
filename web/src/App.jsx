import { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { Activity, MousePointerClick, Clock, FileText } from 'lucide-react';
import { format, subDays } from 'date-fns';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function App() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    start: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd'),
  });

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(() => {
      fetchMetrics(false); // fetch sem tela de loading
    }, 2000); // tempo real
    return () => clearInterval(interval);
  }, [dateRange]);

  const fetchMetrics = async (showLoading = true) => {
    if(showLoading) setLoading(true);
    try {
      const { data } = await axios.get(`${API_URL}/metrics?startDate=${dateRange.start}&endDate=${dateRange.end}`);
      setMetrics(data);
    } catch (error) {
      console.error('Error fetching metrics', error);
    } finally {
      if(showLoading) setLoading(false);
    }
  };

  if (loading && !metrics) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // 1. Botões Mais Clicados (Total Unificado)
  let clickData = [];
  if (metrics?.buttonClicks) {
    const allButtons = new Set([
      ...Object.keys(metrics.buttonClicks.A || {}),
      ...Object.keys(metrics.buttonClicks.B || {})
    ]);
    
    allButtons.forEach(btn => {
      const aClicks = metrics.buttonClicks.A[btn] || 0;
      const bClicks = metrics.buttonClicks.B[btn] || 0;
      clickData.push({
        name: btn,
        cliques: aClicks + bClicks
      });
    });
    clickData.sort((a, b) => b.cliques - a.cliques);
    clickData = clickData.slice(0, 10);
  }

  // 2. Telas Mais Acessadas (Total Unificado)
  let pageViewData = [];
  if (metrics?.pageViews) {
    Object.keys(metrics.pageViews).forEach(page => {
      pageViewData.push({
        name: page.replace('Details_Product_', 'Prod '),
        acessos: metrics.pageViews[page]
      });
    });
    pageViewData.sort((a, b) => b.acessos - a.acessos);
  }

  // 3. Telas Mais Pesadas (Demoram mais para renderizar)
  let heaviestPagesRanking = [];
  if (metrics?.averageRenderTimes) {
    const allPages = new Set([
      ...Object.keys(metrics.averageRenderTimes.A || {}),
      ...Object.keys(metrics.averageRenderTimes.B || {})
    ]);
    
    allPages.forEach(page => {
      const timeA = metrics.averageRenderTimes.A[page] || 0;
      const timeB = metrics.averageRenderTimes.B[page] || 0;
      // Pegar a média total ou a maior
      const avgTime = Math.round((timeA + timeB) / (timeA && timeB ? 2 : 1));
      
      if (avgTime > 0) {
        heaviestPagesRanking.push({ 
          page: page.replace('Details_Product_', 'Produto '), 
          time: avgTime 
        });
      }
    });
    
    // Sort ranking from worst to best
    heaviestPagesRanking.sort((a, b) => b.time - a.time);
  }

  return (
    <div className="min-h-screen bg-background p-6 lg:p-10 font-sans text-zinc-100 selection:bg-primary/30">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-2">
            <Activity className="h-8 w-8 text-primary" />
            Analytics Dashboard
          </h1>
          <p className="text-zinc-400 mt-1">Monitoramento de Uso e Performance em Tempo Real.</p>
        </div>
        
        <div className="flex bg-card border border-cardBorder rounded-lg p-1.5 shadow-xl">
          <input 
            type="date" 
            value={dateRange.start}
            onChange={(e) => setDateRange(prev => ({...prev, start: e.target.value}))}
            className="bg-transparent text-sm p-2 outline-none text-zinc-200"
          />
          <span className="text-zinc-500 self-center px-2">até</span>
          <input 
            type="date" 
            value={dateRange.end}
            onChange={(e) => setDateRange(prev => ({...prev, end: e.target.value}))}
            className="bg-transparent text-sm p-2 outline-none text-zinc-200"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        
        {/* CHART 1: TELAS MAIS ACESSADAS */}
        <div className="bg-card border border-cardBorder rounded-xl p-6 shadow-2xl">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-white">
            <FileText className="h-5 w-5 text-emerald-400" />
            Telas Mais Acessadas
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pageViewData} layout="vertical" margin={{ top: 0, right: 30, left: 30, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                <XAxis type="number" stroke="#71717a" tick={{fill: '#a1a1aa'}} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="#71717a" tick={{fill: '#e4e4e7', fontSize: 13, fontWeight: 500}} axisLine={false} tickLine={false} />
                <RechartsTooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }} />
                <Bar dataKey="acessos" fill="#10b981" radius={[0, 6, 6, 0]} barSize={25} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 2: BOTÕES MAIS CLICADOS */}
        <div className="bg-card border border-cardBorder rounded-xl p-6 shadow-2xl">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-white">
            <MousePointerClick className="h-5 w-5 text-blue-400" />
            Botões Mais Clicados
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clickData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" stroke="#71717a" tick={{fill: '#a1a1aa', fontSize: 11}} axisLine={false} tickLine={false} angle={-30} textAnchor="end" height={60} />
                <YAxis stroke="#71717a" tick={{fill: '#a1a1aa'}} axisLine={false} tickLine={false} />
                <RechartsTooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }} />
                <Bar dataKey="cliques" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* LIST 3: TELAS MAIS PESADAS */}
        <div className="bg-card border border-cardBorder rounded-xl p-6 shadow-2xl">
          <h3 className="text-xl font-bold mb-2 flex items-center gap-2 text-rose-400">
            <Clock className="h-5 w-5" />
            Telas mais pesadas (Demoram mais para renderizar)
          </h3>
          <p className="text-sm text-zinc-500 mb-6 border-b border-white/5 pb-4">Ranking das páginas em milisegundos.</p>
          
          <div className="flex flex-col gap-3">
            {heaviestPagesRanking.slice(0, 10).map((item, idx) => (
              <div key={idx} className="flex justify-between items-center bg-white/5 p-4 rounded-lg hover:bg-white/10 transition-colors">
                <div className="flex items-center gap-4">
                  <span className="text-lg font-bold text-zinc-600 w-6">{idx+1}º</span>
                  <span className="text-base font-medium text-zinc-200">{item.page}</span>
                </div>
                <span className="text-base font-bold text-rose-400">{item.time} ms</span>
              </div>
            ))}
            {heaviestPagesRanking.length === 0 && (
               <p className="text-zinc-500 text-sm">Sem tracking de renderização.</p>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}

export default App;
