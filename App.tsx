import React, { useState } from 'react';
import { callGemini } from './services/geminiService';
import { HarvardGraphic } from './components/HarvardGraphic';
import { CustomMultiSelect } from './components/CustomMultiSelect';
import { Icon } from './components/Icon';
import { ApiKeyAlert } from './components/ApiKeyAlert';
import { CATEGORY_THEMES, FOOD_DATABASE } from './data';
import { Ingredient, RecipeResult, InfusionResult, ShoppingList } from './types';

function App() {
    const [mode, setMode] = useState<'chef' | 'evaluator'>('chef');
    const [selectedIngredients, setSelectedIngredients] = useState<Ingredient[]>([]);
    const [manualInput, setManualInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<RecipeResult | null>(null);
    const [infusion, setInfusion] = useState<InfusionResult | null>(null);
    const [shoppingList, setShoppingList] = useState<ShoppingList | null>(null);
    const [loadingFeature, setLoadingFeature] = useState<string | null>(null);
    const [showCopyMessage, setShowCopyMessage] = useState(false);
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);

    const toggleIngredient = (name: string, type?: string) => {
        setSelectedIngredients(prev => {
            const exists = prev.find(i => i.name === name);
            if (exists) return prev.filter(i => i.name !== name);
            const category = type || Object.keys(FOOD_DATABASE).find(k => FOOD_DATABASE[k].items.includes(name)) || 'vegetales';
            return [...prev, { name, type: category }];
        });
    };

    const clearAll = () => { setSelectedIngredients([]); setManualInput(""); setResult(null); setInfusion(null); setShoppingList(null); setOpenDropdown(null); };

    const handleAction = async () => {
        const fullInput = [selectedIngredients.map(i => i.name).join(", "), manualInput].filter(Boolean).join(", ");
        if (!fullInput) return;
        setLoading(true); setResult(null); setInfusion(null); setShoppingList(null);
        
        const sys = "Nutricionista experto PNI. Responde JSON estricto.";
        const usr = mode === 'chef' ? 
            `Crea receta PNI para: "${fullInput}". Especifica cantidades exactas (ej: 200g, 1 cucharada). JSON: { "recipeName": "", "score": 0, "description": "", "ingredients": ["Cantidad + Nombre"], "instructions": [], "pniNote": "", "childAdvice": "", "macros": { "vegetables": 40, "fruit": 10, "protein": 25, "carbs": 25 } }` :
            `Evalúa comida: "${fullInput}". JSON: { "score": 0, "title": "Evaluación", "analysis": "", "fix": "", "description": "", "macros": { "vegetables": 30, "fruit": 10, "protein": 30, "carbs": 30 } }`;
        
        const data = await callGemini(usr, sys);
        if (data) setResult(data);
        setLoading(false);
    };

    const handleInfusion = async () => {
        if (!result) return;
        setLoadingFeature('infusion');
        const ctx = result.recipeName || result.title;
        const data = await callGemini(`Sugiere una infusión terapéutica PNI para después de este plato: ${ctx}. JSON: { "name": "", "benefits": "" }`, "Fitoterapia PNI");
        if (data) setInfusion(data);
        setLoadingFeature(null);
    };

    const handleShoppingList = async () => {
        if (!result) return;
        setLoadingFeature('shopping');
        const data = await callGemini(`Genera lista de compra por pasillos para: ${result.recipeName}. JSON: { "categories": [{ "name": "", "items": [] }] }`, "Logística");
        if (data) setShoppingList(data);
        setLoadingFeature(null);
    };

    const safelyRenderText = (val: any) => {
        if (!val) return "";
        if (typeof val === 'object') return val.name || val.text || JSON.stringify(val);
        return String(val);
    };

    const handlePrint = () => {
        if (!result) return;
        
        // Open a new window for the print document
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
             alert("Por favor, permite ventanas emergentes (pop-ups) para poder imprimir el informe.");
             return;
        }

        const title = result.recipeName || result.title || 'Informe PNI';
        const qualityColor = result.score >= 8 ? '#10B981' : result.score >= 5 ? '#F59E0B' : '#EF4444';

        // Construct a clean, styled HTML document specifically for printing
        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>${title} - Estudio PNI</title>
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #334155; max-width: 800px; margin: 0 auto; padding: 40px; background: white; }
                    .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: start; }
                    h1 { margin: 0; color: #0f172a; font-size: 28px; line-height: 1.2; }
                    .brand { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-top: 5px; font-weight: bold; }
                    .score-badge { background: ${qualityColor}; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; font-size: 14px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .section { margin-bottom: 30px; page-break-inside: avoid; }
                    h2 { color: #0f766e; font-size: 18px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; margin-bottom: 15px; }
                    .description { background: #f8fafc; border-left: 4px solid #0f766e; padding: 15px; font-style: italic; color: #475569; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    ul, ol { padding-left: 20px; }
                    li { margin-bottom: 8px; }
                    .infusion-box { background: #ecfdf5; border: 1px solid #10b981; color: #064e3b; padding: 15px; border-radius: 8px; display: flex; align-items: start; gap: 10px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .child-box { background: #fff7ed; border: 1px solid #f97316; padding: 15px; border-radius: 8px; margin-top: 20px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .footer { margin-top: 50px; border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-size: 12px; color: #94a3b8; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div>
                        <h1>${title}</h1>
                        <div class="brand">Estudio Cocina Saludable PNI</div>
                    </div>
                    <div class="score-badge">Calidad PNI: ${result.score}/10</div>
                </div>

                <div class="section">
                    <div class="description">${result.description || result.analysis || ''}</div>
                </div>

                ${mode === 'chef' ? `
                    <div class="section">
                        <h2>Ingredientes</h2>
                        <ul>${result.ingredients?.map(ing => `<li>${safelyRenderText(ing)}</li>`).join('') || '<li>Sin ingredientes listados</li>'}</ul>
                    </div>
                    <div class="section">
                        <h2>Elaboración</h2>
                        <ol>${result.instructions?.map(inst => `<li>${safelyRenderText(inst)}</li>`).join('') || '<li>Sin instrucciones</li>'}</ol>
                    </div>
                    ${result.childAdvice ? `
                    <div class="section">
                        <div class="child-box">
                            <strong style="color: #c2410c; text-transform: uppercase; font-size: 12px;">Versión Kids</strong><br/>
                            ${safelyRenderText(result.childAdvice)}
                        </div>
                    </div>
                    ` : ''}
                ` : `
                    <div class="section">
                         <h2>Análisis Clínico</h2>
                         <p>${result.analysis}</p>
                    </div>
                     <div class="section">
                         <h2>Recomendación</h2>
                         <p>${result.fix}</p>
                    </div>
                `}

                ${infusion ? `
                    <div class="section">
                        <h2>Fitoterapia Sugerida</h2>
                        <div class="infusion-box">
                            <div>
                                <strong style="display:block; margin-bottom:4px">${infusion.name}</strong>
                                ${infusion.benefits}
                            </div>
                        </div>
                    </div>
                ` : ''}

                <div class="footer">
                    <p>Dra. Inmaculada Martínez Marín - Psiconeuroinmunología Clínica</p>
                    <p>Documento generado automáticamente por IA - Revisar antes de aplicar.</p>
                </div>
                <script>
                    window.onload = function() { window.print(); }
                </script>
            </body>
            </html>
        `;

        printWindow.document.write(htmlContent);
        printWindow.document.close();
    };

    return (
        <div className="min-h-screen flex flex-col">
            <ApiKeyAlert />
            <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b shadow-sm no-print">
                <div className="max-w-5xl mx-auto px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 w-full">
                    <div className="flex items-center gap-4">
                        <div className="bg-[#073B4C] text-white p-3 rounded-2xl shadow-lg shrink-0"><Icon name="FlaskConical" size={24} /></div>
                        <div><h1 className="text-xl font-black text-slate-900 tracking-tight leading-tight">Estudio Cocina Saludable PNI</h1><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-1">Dra. Inmaculada Martínez Marín</p></div>
                    </div>
                    <nav className="flex bg-slate-100 p-1 rounded-2xl shrink-0">
                        <button onClick={()=>{setMode('chef'); clearAll();}} className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${mode==='chef'?'bg-white text-emerald-600 shadow-sm scale-105':'text-slate-500'}`}><Icon name="ChefHat" size={18}/> Chef-PNI</button>
                        <button onClick={()=>{setMode('evaluator'); clearAll();}} className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${mode==='evaluator'?'bg-white text-rose-500 shadow-sm scale-105':'text-slate-500'}`}><Icon name="Activity" size={18}/> Analizar</button>
                    </nav>
                </div>
            </header>

            {showCopyMessage && <div className="fixed top-24 right-6 z-50 bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-xl animate-fadeIn font-bold flex items-center gap-2 shadow-emerald-200"><Icon name="Check" size={20}/> Lista copiada</div>}

            <main className="max-w-5xl mx-auto px-6 py-8 space-y-8 print-area w-full flex-grow">
                <section className="bg-white rounded-[2.5rem] shadow-xl border p-8 no-print">
                    <h2 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-3"><span className={`w-2 h-8 rounded-full ${mode === 'chef' ? 'bg-emerald-500' : 'bg-rose-500'}`} />{mode === 'chef' ? "Crea tu plato saludable" : "¿Qué has comido hoy?"}</h2>
                    {mode === 'chef' && (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-8 bg-slate-50 p-6 rounded-3xl border shadow-inner">
                            <div className="md:col-span-8">
                                <p className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-wider flex items-center gap-2"><Icon name="Scale" size={14} /> Pauta de Composición</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {Object.entries(CATEGORY_THEMES).map(([key, theme]) => (
                                        <div key={key} className="bg-white p-3 rounded-2xl border flex items-center gap-4 shadow-sm transition-transform hover:translate-x-1">
                                            <div className={`${theme.bg} ${theme.text} p-2.5 rounded-xl`}><Icon name={theme.icon} size={18} /></div>
                                            <div className="flex flex-col">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">{theme.label}</p>
                                                <p className="text-xs font-black text-slate-700">{key==='vegetales'?'4 opciones':key==='grasas'?'2 opciones':key==='especias'?'3 opciones':'1 opción'}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="md:col-span-4 flex items-center justify-center border-t md:border-t-0 md:border-l border-slate-200 pt-6 md:pt-0 md:pl-6"><HarvardGraphic macros={{ vegetables: 40, fruit: 10, protein: 25, carbs: 25 }} title="Proporción Ideal PNI" /></div>
                        </div>
                    )}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6 relative">
                        {Object.entries(FOOD_DATABASE).map(([key, group]) => (<CustomMultiSelect key={key} categoryKey={key} group={group} theme={CATEGORY_THEMES[key]} selectedIngredients={selectedIngredients} onToggle={toggleIngredient} isOpen={openDropdown === key} onToggleOpen={setOpenDropdown} />))}
                    </div>
                    
                    <div className="flex flex-wrap gap-2 mb-8 min-h-[60px] p-4 rounded-2xl bg-slate-50/50 border border-dashed border-slate-200 relative">
                        {selectedIngredients.length > 0 ? (
                            selectedIngredients.map(ing => (
                                <div key={ing.name} className={`flex items-center gap-1.5 px-3 py-1.5 ${CATEGORY_THEMES[ing.type].bg} ${CATEGORY_THEMES[ing.type].text} border rounded-xl text-xs font-bold animate-scaleIn shadow-sm`}>
                                    <Icon name={CATEGORY_THEMES[ing.type].icon} size={18} /> <span className="truncate max-w-[120px] ml-1">{ing.name}</span>
                                    <button onClick={() => toggleIngredient(ing.name)} className="hover:bg-white/50 rounded-full p-0.5 ml-1"><Icon name="X" size={12} /></button>
                                </div>
                            ))
                        ) : (
                            <div className="w-full flex items-center justify-center px-4">
                                <p className="text-xs text-slate-500 italic leading-relaxed text-center max-w-2xl">
                                    Eligue los ingredientes principales de cada grupo. Se creará una receta. Si no se te ocurre ninguna combinación, describe en texto libre o elige algún componente principal y el sistema lo complementa con equilibrio nutricional.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 items-center">
                        <input type="text" value={manualInput} onChange={(e)=>setManualInput(e.target.value)} onKeyDown={(e)=>e.key==='Enter'&&handleAction()} placeholder="- Texto libre ( Describe tu plato)" className="flex-grow w-full px-6 py-4 bg-white border-2 rounded-[1.5rem] shadow-inner focus:outline-none focus:border-emerald-400" />
                        <div className="flex gap-2 w-full sm:w-auto shrink-0">
                            {(selectedIngredients.length > 0 || manualInput) && <button onClick={clearAll} className="p-4 bg-slate-100 text-slate-400 hover:text-rose-500 rounded-[1.5rem] transition-colors shadow-sm"><Icon name="Trash2" size={24} /></button>}
                            <button onClick={handleAction} disabled={loading} className={`flex-grow px-10 py-4 rounded-[1.5rem] font-black text-white text-sm shadow-xl active:scale-95 disabled:opacity-50 ${mode === 'chef' ? 'bg-gradient-to-r from-emerald-500 to-teal-600' : 'bg-gradient-to-r from-rose-500 to-pink-600'}`}>
                                {loading ? <div className="flex items-center justify-center gap-2"><Icon name="Loader2" size={18} className="animate-spin" /> PROCESANDO...</div> : <div className="flex items-center justify-center gap-2 uppercase tracking-widest">EJECUTAR <Icon name="Zap" size={16} /></div>}
                            </button>
                        </div>
                    </div>
                </section>

                {result && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadeIn pb-10">
                        <div className="lg:col-span-4 space-y-6 no-print">
                            <div className="bg-white p-8 rounded-[2rem] shadow-xl border flex flex-col items-center relative overflow-hidden">
                                <div className={`absolute top-0 left-0 w-full h-2 ${result.score >= 8 ? 'bg-emerald-500' : result.score >= 5 ? 'bg-amber-500' : 'bg-rose-500'}`} />
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Calidad PNI</span>
                                <div className="relative">
                                    <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 128 128">
                                        <circle cx="64" cy="64" r="56" stroke="#f1f5f9" strokeWidth="12" fill="transparent" />
                                        <circle cx="64" cy="64" r="56" stroke={result.score >= 8 ? '#10B981' : result.score >= 5 ? '#F59E0B' : '#EF4444'} strokeWidth={12} fill="transparent" strokeDasharray={352} strokeDashoffset={352 - (352 * (Number(result.score) || 0)) / 10} className="transition-all duration-1000" />
                                    </svg>
                                    <div className="absolute inset-0 flex items-center justify-center font-black text-4xl text-slate-900">{result.score || 0}</div>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-[2rem] shadow-xl border"><HarvardGraphic macros={result.macros} size={50} title="Composición Real" /></div>
                        </div>

                        <div className="lg:col-span-8 space-y-6 print-area">
                            <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden">
                                <div className={`p-8 text-white ${mode === 'chef' ? 'bg-emerald-600' : 'bg-rose-600'}`}><h2 className="text-3xl font-black">{safelyRenderText(result.recipeName || result.title)}</h2></div>
                                <div className="p-8 space-y-8">
                                    <div className="bg-slate-50 p-6 rounded-3xl border-l-8 border-[#118AB2] italic shadow-inner text-slate-600 leading-relaxed">{safelyRenderText(result.description || result.analysis)}</div>
                                    {mode === 'chef' ? (
                                        <div className="grid md:grid-cols-2 gap-10">
                                            <div className="space-y-4"><h3 className="text-emerald-600 font-black text-sm uppercase flex items-center gap-2"><Icon name="Utensils" size={18} /> Ingredientes</h3><ul className="space-y-3">{result.ingredients?.map((ing, i) => (<li key={i} className="flex gap-3 text-sm font-medium text-slate-700"><Icon name="Check" size={14} className="text-emerald-500 mt-1 shrink-0" />{safelyRenderText(ing)}</li>))}</ul></div>
                                            <div className="space-y-4"><h3 className="text-emerald-600 font-black text-sm uppercase flex items-center gap-2"><Icon name="Activity" size={18} /> Elaboración</h3><ol className="space-y-4">{result.instructions?.map((step, i) => (<li key={i} className="flex gap-4 text-sm leading-relaxed text-slate-600 font-medium"><span className="bg-emerald-100 text-emerald-700 w-6 h-6 rounded-lg flex items-center justify-center font-black shrink-0 text-[9px]">{i+1}</span>{safelyRenderText(step)}</li>))}</ol></div>
                                        </div>
                                    ) : (
                                        <div className="space-y-6">
                                            <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100 shadow-sm"><h4 className="text-rose-700 font-black text-xs uppercase flex items-center gap-2"><Icon name="AlertCircle" size={16}/> Impacto Glucémico</h4><p className="text-sm font-medium">{safelyRenderText(result.analysis)}</p></div>
                                            <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 shadow-sm"><h4 className="text-emerald-700 font-black text-xs uppercase mb-3 flex items-center gap-2"><Icon name="Award" size={16}/> Reajuste Clínico</h4><p className="text-sm font-medium">{safelyRenderText(result.fix)}</p></div>
                                        </div>
                                    )}
                                    {mode === 'chef' && result.childAdvice && (<div className="bg-orange-50 rounded-2xl p-6 flex gap-4"><Icon name="Baby" size={28} className="text-orange-600 shrink-0" /><div><h4 className="font-black text-orange-700 text-sm uppercase">Versión Kids</h4><p className="text-slate-600 text-sm leading-relaxed italic">{safelyRenderText(result.childAdvice)}</p></div></div>)}
                                    
                                    <div className="pt-8 border-t no-print">
                                        {!infusion ? (
                                            <button onClick={handleInfusion} disabled={loadingFeature === 'infusion'} className="w-full group py-5 rounded-[2rem] border-4 border-dashed text-slate-400 font-black hover:bg-emerald-50 hover:text-emerald-600 flex flex-col items-center gap-2 transition-all">
                                                {loadingFeature === 'infusion' ? <Icon name="Loader2" size={32} className="animate-spin" /> : <Icon name="Coffee" size={32} />}<span className="text-xs uppercase tracking-widest uppercase">¿Qué infusión me tomo después?</span>
                                            </button>
                                        ) : (
                                            <div className="bg-[#073B4C] text-white rounded-[2rem] p-8 animate-scaleIn shadow-2xl flex flex-col md:flex-row gap-6 items-center">
                                                <Icon name="Coffee" size={40} className="text-emerald-400" />
                                                <div className="flex-grow ml-4"><p className="text-emerald-300 text-[10px] font-black uppercase mb-1">Fitoterapia PNI</p><h4 className="text-2xl font-black mb-1">{safelyRenderText(infusion.name)}</h4><p className="text-sm text-slate-300 font-medium leading-relaxed">{safelyRenderText(infusion.benefits)}</p></div>
                                                <button onClick={() => setInfusion(null)} className="bg-white/10 p-2 rounded-xl hover:bg-white/20 transition-colors shrink-0"><Icon name="X" size={20}/></button>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap gap-4 no-print border-t pt-8">
                                        {/* CONDICIONAL: Solo mostrar imprimir en modo CHEF */}
                                        {mode === 'chef' && (
                                            <button onClick={handlePrint} className="flex items-center gap-3 px-8 py-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-2xl text-xs font-black uppercase tracking-widest leading-none">
                                                <Icon name="Printer" size={18} /> Exportar / Imprimir
                                            </button>
                                        )}
                                        
                                        {mode === 'chef' && (
                                            <button onClick={handleShoppingList} disabled={loadingFeature === 'shopping'} className="flex items-center gap-3 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black uppercase tracking-widest leading-none shadow-xl">
                                                {loadingFeature === 'shopping' ? <Icon name="Loader2" size={18} className="animate-spin" /> : <Icon name="ShoppingCart" size={18} />} Lista Compra
                                            </button>
                                        )}
                                    </div>

                                    {shoppingList && (
                                        <div className="bg-indigo-50 rounded-[2rem] p-8 animate-fadeIn relative mt-6 no-print border border-indigo-100">
                                            <button onClick={() => setShoppingList(null)} className="absolute top-6 right-6 text-indigo-300 hover:text-indigo-600 transition-colors"><Icon name="X" size={24}/></button>
                                            <h4 className="font-black text-indigo-900 text-sm mb-6 flex items-center gap-3 uppercase"><Icon name="CheckSquare" size={20}/> Logística de Despensa</h4>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                                                {shoppingList.categories.map((c, i) => (
                                                    <div key={i} className="bg-white p-5 rounded-3xl shadow-sm border border-indigo-50"><p className="font-black text-indigo-500 uppercase text-[10px] mb-4 tracking-tighter leading-none">{safelyRenderText(c.name)}</p>
                                                    <div className="space-y-3">{c.items.map((item, j) => (<label key={j} className="flex gap-3 items-start cursor-pointer"><input type="checkbox" className="mt-1 cursor-pointer ring-0 focus:ring-0"/><span className="text-sm text-slate-600 font-bold group-hover:text-indigo-700">{safelyRenderText(item)}</span></label>))}</div></div>
                                                ))}
                                            </div>
                                            <button onClick={()=>{
                                                const txt = shoppingList.categories.map(c => `[${safelyRenderText(c.name)}]\n${c.items.map(i => `- [ ] ${safelyRenderText(i)}`).join('\n')}`).join('\n\n');
                                                const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
                                                try { document.execCommand('copy'); setShowCopyMessage(true); setTimeout(() => setShowCopyMessage(false), 2000); } catch(err) {} document.body.removeChild(ta);
                                            }} className="flex items-center gap-2 text-indigo-600 font-black text-xs uppercase tracking-widest hover:text-indigo-800 transition-all leading-none"><Icon name="Copy" size={16} /> Copiar para Keep / Notas</button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            <footer className="py-12 border-t bg-white no-print mt-auto">
                <div className="max-w-5xl mx-auto px-6 text-center text-[10px] text-slate-400 italic">
                    Interpretación basada en protocolos de Psiconeuroinmunología Clínica (PNI), el Modelo del Plato Saludable de Harvard y principios de Nutrición Evolutiva aplicada a la salud metabólica.
                </div>
            </footer>
        </div>
    );
}

export default App;