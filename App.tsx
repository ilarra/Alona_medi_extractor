
import React, { useState, useCallback } from 'react';
import { ScheduleEntry, ProcessStatus } from './types';
import { extractScheduleFromImage } from './services/geminiService';
import { Button } from './components/Button';

const App: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<ProcessStatus>(ProcessStatus.IDLE);
  const [results, setResults] = useState<ScheduleEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setResults([]);
      setError(null);
      setStatus(ProcessStatus.IDLE);
      setCopied(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = reader.result?.toString().split(',')[1];
        if (base64String) resolve(base64String);
        else reject(new Error("Errorea irudia base64ra bihurtzean"));
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleProcess = async () => {
    if (!selectedFile) return;

    try {
      setStatus(ProcessStatus.PROCESSING);
      setError(null);
      setCopied(false);
      const base64 = await fileToBase64(selectedFile);
      
      const today = new Date().toISOString().split('T')[0];
      
      const data = await extractScheduleFromImage(base64, today);
      setResults(data);
      setStatus(ProcessStatus.SUCCESS);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Ustekabeko errorea gertatu da datuak erauztean.");
      setStatus(ProcessStatus.ERROR);
    }
  };

  const handleCopyJson = () => {
    if (results.length === 0) return;
    navigator.clipboard.writeText(JSON.stringify(results, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatDateDisplay = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('eu-ES', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-700 rounded-lg flex items-center justify-center text-white font-bold shadow-red-200 shadow-lg">
              AM
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">Aloña Mendi <span className="text-red-700">Ordutegiak</span></h1>
          </div>
          <div className="hidden md:block text-sm text-slate-500 font-medium">
            AI bidezko ordutegi erauzketa
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-800">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-red-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              Igo kartelaren irudia
            </h2>
            <div className="relative group">
              <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer bg-slate-50 hover:bg-red-50 hover:border-red-300 transition-all duration-200">
                <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                  <svg className="w-10 h-10 mb-3 text-slate-400 group-hover:text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                  </svg>
                  <p className="mb-2 text-sm text-slate-600 font-medium">Egin klik igotzeko edo arrastatu irudia hona</p>
                  <p className="text-xs text-slate-400">PNG, JPG, JPEG (Geh. 10MB)</p>
                </div>
                <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
              </label>
            </div>

            {previewUrl && (
              <div className="mt-6">
                <p className="text-sm font-medium text-slate-500 mb-2">Irudiaren aurreikuspena</p>
                <div className="rounded-xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100 max-h-[400px] flex items-center justify-center">
                  <img src={previewUrl} alt="Preview" className="max-w-full h-auto object-contain" />
                </div>
              </div>
            )}

            <Button 
              className="w-full mt-6" 
              onClick={handleProcess} 
              isLoading={status === ProcessStatus.PROCESSING}
              disabled={!selectedFile || status === ProcessStatus.PROCESSING}
            >
              Erauzi ordutegiaren datuak
            </Button>
          </section>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <div className="text-sm">{error}</div>
            </div>
          )}

          <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl">
             <h4 className="text-sm font-bold text-blue-800 flex items-center gap-2 mb-1">
               <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
               Data-inferentzia adimenduna
             </h4>
             <p className="text-xs text-blue-700 leading-relaxed">
               AI-ak <strong>Etxean</strong> eta <strong>Kanpoan</strong> jokatzen diren partiduak bereizten ditu eta datorren asterako datak kalkulatzen ditu gaurko datatik ({new Date().toLocaleDateString('eu-ES')}) abiatuta.
             </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2 text-slate-800">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-red-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                Erauzitako edukia
              </h2>
              {results.length > 0 && (
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => { setResults([]); setCopied(false); }} className="text-xs h-8">
                    Garbitu
                  </Button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-auto bg-slate-50/30">
              {status === ProcessStatus.IDLE && results.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center p-12 text-center">
                  <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                  </div>
                  <h3 className="text-slate-500 font-medium">Ez dago daturik oraindik</h3>
                  <p className="text-slate-400 text-sm max-w-[280px] mt-2">Igo ordutegi irudi bat erauzketa prozesua hasteko.</p>
                </div>
              )}

              {status === ProcessStatus.PROCESSING && (
                <div className="h-full flex flex-col items-center justify-center p-12 text-center">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-red-100 border-t-red-700 rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-red-700">AI</div>
                  </div>
                  <h3 className="mt-6 font-medium text-slate-700">Irudia aztertzen...</h3>
                  <p className="text-slate-500 text-sm mt-1">Taldeak eta ordutegiak ateratzen...</p>
                </div>
              )}

              {results.length > 0 && (
                <div className="p-4 space-y-4">
                  {results.map((entry, idx) => (
                    <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 hover:border-red-200 hover:shadow-md transition-all group relative animate-in zoom-in-95 duration-300" style={{ animationDelay: `${idx * 50}ms` }}>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-0.5 bg-red-100 text-red-800 text-[10px] font-bold uppercase rounded leading-tight">
                              {entry.sport}
                            </span>
                            <span className="text-xs font-semibold text-slate-400">
                              {entry.category} • {entry.division}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-3 text-slate-800">
                            <div className={`flex-1 font-bold ${entry.home_team_name.toLowerCase().includes('aloña') ? 'text-red-700' : 'text-slate-800'}`}>
                              {entry.home_team_name}
                            </div>
                            <div className="text-slate-300 font-bold text-sm italic">vs</div>
                            <div className={`flex-1 font-bold text-right ${entry.away_team_name.toLowerCase().includes('aloña') ? 'text-red-700' : 'text-slate-800'}`}>
                              {entry.away_team_name}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4">
                             <div className="flex items-center gap-1.5 text-sm text-slate-600 font-medium">
                               <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-red-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                               {entry.day}, {formatDateDisplay(entry.date)}
                             </div>
                             <div className="flex items-center gap-1.5 text-sm text-slate-500">
                               <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                               {entry.time}
                             </div>
                             <div className="flex items-center gap-1.5 text-sm text-slate-500">
                               <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                               {entry.location}
                             </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                           <div className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase ${entry.homeAway === 'Home' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                             {entry.homeAway === 'Home' ? 'Etxean' : 'Kanpoan'}
                           </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {results.length > 0 && (
              <div className="p-6 bg-slate-50 border-t border-slate-100 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <span className="text-slate-500 font-medium text-sm">{results.length} ekitaldi aurkitu dira</span>
                  <Button 
                    variant="primary" 
                    onClick={handleCopyJson}
                    className={`w-full sm:w-auto min-w-[160px] transition-all duration-300 ${copied ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200' : ''}`}
                  >
                    {copied ? (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        Kopiatuta!
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                        Kopiatu JSONa
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-slate-200 p-4 md:hidden">
        {results.length > 0 ? (
          <Button 
            className={`w-full transition-all duration-300 ${copied ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200' : ''}`}
            onClick={handleCopyJson}
          >
            {copied ? 'Kopiatuta!' : 'Kopiatu JSONa'}
          </Button>
        ) : (
          <Button 
            className="w-full" 
            onClick={handleProcess}
            disabled={!selectedFile || status === ProcessStatus.PROCESSING}
          >
            {status === ProcessStatus.PROCESSING ? 'Erauzten...' : 'Datuak erauzi'}
          </Button>
        )}
      </div>
    </div>
  );
};

export default App;
