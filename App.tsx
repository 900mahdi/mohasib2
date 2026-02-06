
import React, { useState, useEffect, useMemo } from 'react';
import { Icons, CATEGORIES } from './constants';
import { Transaction, TransactionType, Employee, Product, ZakatConfig, AIRecommendation, ForecastData } from './types';
import { getAIAnalysis, chatWithAssistant } from './services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';

// --- Sub-components (defined outside to avoid re-renders) ---

const StatCard = ({ title, value, color, icon: Icon }: any) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 transition-transform hover:scale-[1.02]">
    <div className={`p-3 rounded-xl ${color} bg-opacity-10 text-${color.split('-')[1]}-600`}>
      <Icon />
    </div>
    <div>
      <p className="text-sm text-gray-500 font-medium">{title}</p>
      <h3 className="text-2xl font-bold text-gray-800">{value} د.أ</h3>
    </div>
  </div>
);

const SectionTitle = ({ children, icon: Icon }: any) => (
  <div className="flex items-center gap-2 mb-6">
    {Icon && <div className="text-indigo-600"><Icon /></div>}
    <h2 className="text-xl font-bold text-gray-800">{children}</h2>
  </div>
);

// --- Main App Component ---

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([
    { id: '1', date: '2023-10-01', amount: 5000, type: TransactionType.INCOME, category: 'بضاعة', description: 'بيع جملة' },
    { id: '2', date: '2023-10-02', amount: 1200, type: TransactionType.EXPENSE, category: 'إيجار', description: 'إيجار المحل' },
    { id: '3', date: '2023-10-05', amount: 3000, type: TransactionType.INCOME, category: 'بضاعة', description: 'مبيعات يومية' },
  ]);
  const [employees, setEmployees] = useState<Employee[]>([
    { id: '1', name: 'أحمد محمد', position: 'بائع', salaryType: 'monthly', baseSalary: 450, bonus: 50, deductions: 0, attendanceDays: 28 },
    { id: '2', name: 'سارة علي', position: 'محاسبة', salaryType: 'monthly', baseSalary: 600, bonus: 100, deductions: 20, attendanceDays: 30 },
  ]);
  const [inventory, setInventory] = useState<Product[]>([
    { id: '1', name: 'هاتف ذكي X1', quantity: 15, buyPrice: 200, sellPrice: 280, minQuantity: 5 },
    { id: '2', name: 'سماعات لاسلكية', quantity: 3, buyPrice: 30, sellPrice: 55, minQuantity: 10 },
  ]);
  const [zakatConfig, setZakatConfig] = useState<ZakatConfig>({ goldPrice: 60, debtToDeduct: 500, otherAssets: 0 });
  const [aiAnalysis, setAiAnalysis] = useState<{ recommendations: AIRecommendation[], forecast: ForecastData[] }>({ recommendations: [], forecast: [] });
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant', text: string }[]>([]);

  // Calculate stats
  const totalIncome = useMemo(() => transactions.filter(t => t.type === TransactionType.INCOME).reduce((acc, t) => acc + t.amount, 0), [transactions]);
  const totalExpense = useMemo(() => transactions.filter(t => t.type === TransactionType.EXPENSE).reduce((acc, t) => acc + t.amount, 0), [transactions]);
  const netProfit = totalIncome - totalExpense;

  const inventoryValue = useMemo(() => inventory.reduce((acc, p) => acc + (p.quantity * p.buyPrice), 0), [inventory]);
  const zakatBase = netProfit + inventoryValue + zakatConfig.otherAssets - zakatConfig.debtToDeduct;
  const zakatAmount = zakatBase > (85 * zakatConfig.goldPrice) ? zakatBase * 0.025 : 0;

  useEffect(() => {
    const fetchAI = async () => {
      setIsAiLoading(true);
      const data = await getAIAnalysis(transactions, inventory);
      setAiAnalysis(data);
      setIsAiLoading(false);
    };
    fetchAI();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const msg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: msg }]);
    
    const context = { transactions, inventory, employees, zakatAmount };
    const response = await chatWithAssistant(msg, [], context);
    setChatMessages(prev => [...prev, { role: 'assistant', text: response || "عذراً، لم أستطع معالجة طلبك." }]);
  };

  const renderDashboard = () => (
    <div className="space-y-8 animate-fadeIn">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="إجمالي الدخل" value={totalIncome.toLocaleString()} color="bg-green-500" icon={Icons.Finance} />
        <StatCard title="إجمالي المصاريف" value={totalExpense.toLocaleString()} color="bg-red-500" icon={Icons.Finance} />
        <StatCard title="صافي الربح" value={netProfit.toLocaleString()} color="bg-indigo-500" icon={Icons.Dashboard} />
        <StatCard title="الزكاة المستحقة" value={Math.max(0, zakatAmount).toLocaleString()} color="bg-yellow-500" icon={Icons.Zakat} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <SectionTitle>مخطط الأرباح</SectionTitle>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={transactions.slice(-10)}>
                <defs>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" hide />
                <YAxis hide />
                <Tooltip />
                <Area type="monotone" dataKey="amount" stroke="#6366f1" fillOpacity={1} fill="url(#colorProfit)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <SectionTitle icon={Icons.AI}>توقعات الذكاء الاصطناعي</SectionTitle>
          {isAiLoading ? (
            <div className="flex flex-col items-center justify-center h-full space-y-4 py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
              <p className="text-gray-500">جاري تحليل بياناتك ووضع التوقعات...</p>
            </div>
          ) : (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={aiAnalysis.forecast}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip cursor={{fill: '#f8fafc'}} />
                  <Bar dataKey="realistic" name="واقعي" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="optimistic" name="متفائل" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <SectionTitle>توصيات ذكية</SectionTitle>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aiAnalysis.recommendations.map((rec, i) => (
              <div key={i} className={`p-4 rounded-xl border-r-4 ${rec.priority === 'high' ? 'bg-red-50 border-red-500' : 'bg-blue-50 border-blue-500'}`}>
                <h4 className="font-bold text-gray-800 mb-1">{rec.title}</h4>
                <p className="text-sm text-gray-600">{rec.message}</p>
              </div>
            ))}
            {aiAnalysis.recommendations.length === 0 && !isAiLoading && (
              <p className="text-gray-400 italic">لا توجد توصيات حالياً. قم بإضافة المزيد من البيانات.</p>
            )}
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <SectionTitle>تنبيهات المخزون</SectionTitle>
          <div className="space-y-4">
            {inventory.filter(p => p.quantity <= p.minQuantity).map(p => (
              <div key={p.id} className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                <div>
                  <p className="font-semibold text-orange-900">{p.name}</p>
                  <p className="text-xs text-orange-700">الكمية المتبقية: {p.quantity}</p>
                </div>
                <span className="bg-orange-200 text-orange-800 text-[10px] px-2 py-1 rounded-full font-bold">منخفض</span>
              </div>
            ))}
            {inventory.filter(p => p.quantity <= p.minQuantity).length === 0 && (
              <p className="text-green-600 text-center text-sm">مستوى المخزون ممتاز حالياً!</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderFinance = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <SectionTitle icon={Icons.Finance}>إدارة الأموال</SectionTitle>
        <button 
          onClick={() => {
            const amount = Number(prompt('المبلغ:'));
            if (amount) {
              setTransactions(prev => [...prev, {
                id: Date.now().toString(),
                date: new Date().toISOString().split('T')[0],
                amount,
                type: TransactionType.INCOME,
                category: 'مبيعات',
                description: 'إدخال يدوي'
              }]);
            }
          }}
          className="bg-indigo-600 text-white px-4 py-2 rounded-xl hover:bg-indigo-700 transition-colors flex items-center gap-2"
        >
          <span>+ إضافة عملية</span>
        </button>
      </div>
      
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="p-4 text-gray-500 font-semibold">التاريخ</th>
              <th className="p-4 text-gray-500 font-semibold">الوصف</th>
              <th className="p-4 text-gray-500 font-semibold">التصنيف</th>
              <th className="p-4 text-gray-500 font-semibold">المبلغ</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map(t => (
              <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                <td className="p-4 text-sm text-gray-600">{t.date}</td>
                <td className="p-4 font-medium">{t.description}</td>
                <td className="p-4"><span className="bg-gray-100 px-2 py-1 rounded text-xs">{t.category}</span></td>
                <td className={`p-4 font-bold ${t.type === TransactionType.INCOME ? 'text-green-600' : 'text-red-600'}`}>
                  {t.type === TransactionType.INCOME ? '+' : '-'} {t.amount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderInventory = () => (
    <div className="space-y-6 animate-fadeIn">
       <SectionTitle icon={Icons.Inventory}>إدارة المخزون</SectionTitle>
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {inventory.map(p => (
           <div key={p.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
             <div className="flex justify-between items-start mb-4">
                <h4 className="text-lg font-bold text-gray-800">{p.name}</h4>
                <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${p.quantity > p.minQuantity ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {p.quantity > p.minQuantity ? 'متوفر' : 'نقص'}
                </span>
             </div>
             <div className="space-y-2 text-sm text-gray-600 mb-4">
                <div className="flex justify-between"><span>الكمية الحالية:</span> <span className="font-bold text-gray-800">{p.quantity}</span></div>
                <div className="flex justify-between"><span>سعر الشراء:</span> <span>{p.buyPrice} د.أ</span></div>
                <div className="flex justify-between"><span>سعر البيع:</span> <span>{p.sellPrice} د.أ</span></div>
                <div className="flex justify-between font-semibold text-indigo-600 border-t pt-2 mt-2">
                  <span>هامش الربح:</span> <span>{p.sellPrice - p.buyPrice} د.أ</span>
                </div>
             </div>
             <div className="flex gap-2">
               <button onClick={() => {
                 setInventory(prev => prev.map(item => item.id === p.id ? {...item, quantity: item.quantity + 1} : item))
               }} className="flex-1 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 font-bold transition-colors">+</button>
               <button onClick={() => {
                 setInventory(prev => prev.map(item => item.id === p.id ? {...item, quantity: Math.max(0, item.quantity - 1)} : item))
               }} className="flex-1 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 font-bold transition-colors">-</button>
             </div>
           </div>
         ))}
       </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Sidebar */}
      <nav className="w-full md:w-64 bg-indigo-900 text-white p-6 flex flex-col fixed md:sticky top-0 h-auto md:h-screen z-20">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center font-bold text-xl">ت</div>
          <h1 className="text-xl font-bold tracking-tight">التاجر الذكي</h1>
        </div>
        
        <ul className="space-y-4 flex-grow">
          {[
            { id: 'dashboard', label: 'الرئيسية', icon: Icons.Dashboard },
            { id: 'finance', label: 'المالية', icon: Icons.Finance },
            { id: 'inventory', label: 'المخزون', icon: Icons.Inventory },
            { id: 'workers', label: 'الموظفين', icon: Icons.Workers },
            { id: 'zakat', label: 'الزكاة والديون', icon: Icons.Zakat },
          ].map(item => (
            <li key={item.id}>
              <button 
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${activeTab === item.id ? 'bg-indigo-700 shadow-lg translate-x-1' : 'hover:bg-indigo-800'}`}
              >
                <item.icon />
                <span className="font-semibold">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-10 p-4 bg-indigo-800 rounded-2xl text-xs space-y-2 opacity-80">
          <p>المشروع: متجر الإلكترونيات</p>
          <p>الحالة: <span className="text-green-400 font-bold">نشط</span></p>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-10 pt-20 md:pt-10 overflow-x-hidden">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'finance' && renderFinance()}
        {activeTab === 'inventory' && renderInventory()}
        {activeTab === 'workers' && (
          <div className="animate-fadeIn">
             <SectionTitle icon={Icons.Workers}>إدارة أجور العمال</SectionTitle>
             <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {employees.map(e => (
                   <div key={e.id} className="p-4 border border-gray-100 rounded-xl bg-gray-50 flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-lg">{e.name}</h4>
                        <p className="text-sm text-gray-500">{e.position}</p>
                      </div>
                      <div className="text-left">
                        <p className="font-bold text-indigo-600">{e.baseSalary + e.bonus - e.deductions} د.أ</p>
                        <p className="text-[10px] text-gray-400">الراتب الصافي</p>
                      </div>
                   </div>
                 ))}
               </div>
             </div>
          </div>
        )}
        {activeTab === 'zakat' && (
          <div className="animate-fadeIn max-w-2xl mx-auto">
             <SectionTitle icon={Icons.Zakat}>حاسبة الزكاة والديون</SectionTitle>
             <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-500 mb-1">سعر الذهب (عيار 24)</label>
                    <input 
                      type="number" 
                      value={zakatConfig.goldPrice} 
                      onChange={(e) => setZakatConfig(prev => ({...prev, goldPrice: Number(e.target.value)}))}
                      className="w-full p-3 bg-gray-50 rounded-xl border border-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-500 mb-1">الديون المطلوب خصمها</label>
                    <input 
                      type="number" 
                      value={zakatConfig.debtToDeduct} 
                      onChange={(e) => setZakatConfig(prev => ({...prev, debtToDeduct: Number(e.target.value)}))}
                      className="w-full p-3 bg-gray-50 rounded-xl border border-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>
                <div className="p-6 bg-yellow-50 rounded-2xl border border-yellow-100 text-center">
                   <p className="text-yellow-800 font-semibold mb-2">الزكاة المستحقة (2.5%)</p>
                   <h3 className="text-4xl font-black text-yellow-900">{zakatAmount.toLocaleString()} د.أ</h3>
                   <p className="text-xs text-yellow-700 mt-2">النصاب المقدر: {(85 * zakatConfig.goldPrice).toLocaleString()} د.أ</p>
                </div>
                <div className="text-xs text-gray-400 italic">
                  * يتم حساب الزكاة بناءً على صافي الربح المتوفر وقيمة البضاعة المخزنة بعد خصم الديون.
                </div>
             </div>
          </div>
        )}
      </main>

      {/* AI Assistant Chat Bubble */}
      <div className="fixed bottom-6 left-6 z-50">
        <button 
          onClick={() => setShowChat(!showChat)}
          className="w-16 h-16 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all animate-bounce"
        >
          {showChat ? <span className="text-2xl font-bold">×</span> : <Icons.Chat />}
        </button>

        {showChat && (
          <div className="absolute bottom-20 left-0 w-[350px] max-w-[90vw] bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col animate-slideUp">
             <div className="bg-indigo-600 p-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                   <div className="w-8 h-8 bg-indigo-400 rounded-full flex items-center justify-center text-xs">AI</div>
                   <span className="font-bold">مساعد التاجر الذكي</span>
                </div>
             </div>
             
             <div className="h-80 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-gray-50">
                <div className="bg-indigo-50 p-3 rounded-2xl rounded-tr-none text-sm text-gray-700 ml-8 border border-indigo-100">
                  أهلاً بك! أنا هنا لمساعدتك في تحليل بيانات متجرك. يمكنك سؤالي عن الأرباح المتوقعة، الزكاة، أو أي نصيحة تجارية.
                </div>
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`p-3 rounded-2xl text-sm max-w-[85%] ${msg.role === 'user' ? 'bg-white shadow-sm border border-gray-100 mr-auto text-left rounded-tl-none' : 'bg-indigo-50 border border-indigo-100 ml-auto text-right rounded-tr-none text-gray-700'}`}>
                    {msg.text}
                  </div>
                ))}
             </div>

             <div className="p-3 bg-white border-t border-gray-100 flex gap-2">
                <input 
                  type="text" 
                  placeholder="اسألني أي شيء..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  className="flex-1 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
                <button 
                  onClick={handleSendMessage}
                  className="bg-indigo-600 text-white p-2 rounded-xl hover:bg-indigo-700"
                >
                  <svg className="w-5 h-5 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                </button>
             </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        .animate-slideUp { animation: slideUp 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default App;
