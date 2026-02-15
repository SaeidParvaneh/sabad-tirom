
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, History, Users, BarChart, Trash2, Search, Edit3, Phone, User, 
  Check, X, ArrowUpDown, ChevronDown, ChevronUp, Save, Trash, Download, 
  Upload, ShieldCheck, LayoutDashboard 
} from 'lucide-react';
import { Customer, Transaction, MovementType, BasketQuantities } from './types';
import { BASKET_LIST, APP_TITLE } from './constants';
import { calculateCustomerSummary, formatPersianDate } from './utils';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'transaction' | 'history' | 'customers' | 'report'>('transaction');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [savedCustomBaskets, setSavedCustomBaskets] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form States
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [movementType, setMovementType] = useState<MovementType>(MovementType.OUT);
  const [basketQuantities, setBasketQuantities] = useState<BasketQuantities>({});
  const [customBasketName, setCustomBasketName] = useState('');
  const [customBasketQty, setCustomBasketQty] = useState('');
  const [saveCustomPermanently, setSaveCustomPermanently] = useState(false);
  
  // Customer Form States
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editCustomerPhone, setEditCustomerPhone] = useState('');

  // Report States
  const [reportCustomerId, setReportCustomerId] = useState('');
  const [sortField, setSortField] = useState<'name' | 'out' | 'in' | 'remaining'>('remaining');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Load from LocalStorage
  useEffect(() => {
    const data = {
      customers: localStorage.getItem('coldstorage_customers'),
      transactions: localStorage.getItem('coldstorage_transactions'),
      types: localStorage.getItem('coldstorage_custom_types')
    };
    if (data.customers) setCustomers(JSON.parse(data.customers));
    if (data.transactions) setTransactions(JSON.parse(data.transactions));
    if (data.types) setSavedCustomBaskets(JSON.parse(data.types));
  }, []);

  // Sync to LocalStorage
  useEffect(() => { localStorage.setItem('coldstorage_customers', JSON.stringify(customers)); }, [customers]);
  useEffect(() => { localStorage.setItem('coldstorage_transactions', JSON.stringify(transactions)); }, [transactions]);
  useEffect(() => { localStorage.setItem('coldstorage_custom_types', JSON.stringify(savedCustomBaskets)); }, [savedCustomBaskets]);

  const allAvailableBaskets = useMemo(() => [...BASKET_LIST, ...savedCustomBaskets], [savedCustomBaskets]);

  const handleTransactionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) return alert('لطفا مشتری را انتخاب کنید');

    const finalQuantities = { ...basketQuantities };
    const trimmedCustomName = customBasketName.trim();
    if (trimmedCustomName && parseInt(customBasketQty)) {
      finalQuantities[trimmedCustomName] = (finalQuantities[trimmedCustomName] || 0) + parseInt(customBasketQty);
      if (saveCustomPermanently && !allAvailableBaskets.includes(trimmedCustomName as any)) {
        setSavedCustomBaskets([...savedCustomBaskets, trimmedCustomName]);
      }
    }

    const totalCount = Object.values(finalQuantities).reduce((a, b) => a + (b || 0), 0);
    if (totalCount === 0) return alert('تعداد سبدها نمی‌تواند صفر باشد');

    const newTx: Transaction = {
      id: Date.now().toString(),
      customerId: selectedCustomerId,
      type: movementType,
      date: new Date().toISOString(),
      quantities: finalQuantities,
      totalCount
    };

    setTransactions([newTx, ...transactions]);
    setBasketQuantities({});
    setCustomBasketName('');
    setCustomBasketQty('');
    setSaveCustomPermanently(false);
    alert('تراکنش با موفقیت ثبت شد');
  };

  const handleExport = () => {
    const data = JSON.stringify({ customers, transactions, savedCustomBaskets, date: new Date().toISOString() }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_coldstorage_${new Date().toLocaleDateString('fa-IR').replace(/\//g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (confirm('اطلاعات فعلی پاک و اطلاعات فایل جایگزین شوند؟')) {
          setCustomers(data.customers || []);
          setTransactions(data.transactions || []);
          setSavedCustomBaskets(data.savedCustomBaskets || []);
          alert('بازیابی انجام شد');
        }
      } catch { alert('فایل نامعتبر است'); }
    };
    reader.readAsText(file);
  };

  // Sorting logic for Global Report
  const sortedSummaries = useMemo(() => {
    const data = customers.map(c => calculateCustomerSummary(c.name, c.id, transactions));
    return data.sort((a, b) => {
      let vA: any, vB: any;
      if (sortField === 'name') { vA = a.customerName; vB = b.customerName; }
      else if (sortField === 'out') { vA = a.totalOut; vB = b.totalOut; }
      else if (sortField === 'in') { vA = a.totalIn; vB = b.totalIn; }
      else { vA = a.totalRemaining; vB = b.totalRemaining; }
      return sortDir === 'asc' ? (vA > vB ? 1 : -1) : (vA < vB ? 1 : -1);
    });
  }, [customers, transactions, sortField, sortDir]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 pb-20">
      <header className="mb-8 text-center bg-white p-6 rounded-3xl shadow-sm border border-blue-100">
        <h1 className="text-3xl font-black text-blue-900 mb-2">{APP_TITLE}</h1>
        <p className="text-gray-500 font-medium">ابزار آفلاین محاسبه و مدیریت سبدهای امانی</p>
      </header>

      <nav className="flex flex-wrap justify-center gap-3 mb-8">
        {[
          { id: 'transaction', label: 'ثبت جدید', icon: Plus },
          { id: 'report', label: 'گزارشات', icon: BarChart },
          { id: 'history', label: 'تاریخچه', icon: History },
          { id: 'customers', label: 'مدیریت', icon: Users }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all shadow-sm ${activeTab === tab.id ? 'bg-blue-600 text-white shadow-blue-200' : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-100'}`}
          >
            <tab.icon size={20} /> {tab.label}
          </button>
        ))}
      </nav>

      <main className="bg-white rounded-3xl shadow-xl shadow-blue-900/5 border border-gray-100 p-6 min-h-[500px]">
        {activeTab === 'transaction' && (
          <div className="animate-fadeIn">
            <h2 className="text-xl font-black mb-6 text-blue-800 flex items-center gap-2"><LayoutDashboard /> فرم ثبت ورود و خروج</h2>
            <form onSubmit={handleTransactionSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">انتخاب مشتری از لیست</label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full border-2 border-gray-100 rounded-2xl p-4 focus:border-blue-500 outline-none bg-gray-50 transition-all font-bold"
                  >
                    <option value="">-- انتخاب کنید --</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">نوع عملیات</label>
                  <div className="grid grid-cols-2 gap-4">
                    <button type="button" onClick={() => setMovementType(MovementType.OUT)} className={`p-4 rounded-2xl border-2 font-black transition-all ${movementType === MovementType.OUT ? 'bg-red-50 border-red-500 text-red-700' : 'bg-white border-gray-100 text-gray-400'}`}>📤 خروجی (اجاره)</button>
                    <button type="button" onClick={() => setMovementType(MovementType.IN)} className={`p-4 rounded-2xl border-2 font-black transition-all ${movementType === MovementType.IN ? 'bg-green-50 border-green-500 text-green-700' : 'bg-white border-gray-100 text-gray-400'}`}>📥 ورودی (برگشت)</button>
                  </div>
                </div>
                <div className="bg-blue-900 text-white p-6 rounded-3xl flex justify-between items-center shadow-lg shadow-blue-200">
                  <span className="font-bold opacity-80 text-lg">جمع کل سبدها:</span>
                  <span className="text-4xl font-black">{(Object.values(basketQuantities).reduce((a, b) => a + (b || 0), 0)) + (parseInt(customBasketQty) || 0)}</span>
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-5 rounded-2xl shadow-xl transition-all transform hover:scale-[1.01]">ثبت نهایی در سیستم</button>
              </div>
              <div className="space-y-6">
                <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100 grid grid-cols-2 gap-4">
                  <p className="col-span-full font-black text-gray-600 border-b pb-2 mb-2">تعداد به تفکیک نوع سبد:</p>
                  {allAvailableBaskets.map(b => (
                    <div key={b}>
                      <label className="block text-xs font-bold text-gray-500 mb-1">{b}</label>
                      <input type="number" min="0" value={basketQuantities[b] || ''} onChange={(e) => setBasketQuantities({...basketQuantities, [b]: parseInt(e.target.value) || 0})} placeholder="0" className="w-full border-2 border-white rounded-xl p-3 focus:border-blue-300 outline-none" />
                    </div>
                  ))}
                </div>
                <div className="bg-orange-50 p-6 rounded-3xl border border-orange-100">
                  <p className="font-black text-orange-800 mb-4 flex items-center gap-2"><Edit3 size={18}/> ثبت سبد متفرقه جدید</p>
                  <div className="grid grid-cols-2 gap-4">
                    <input type="text" value={customBasketName} onChange={e => setCustomBasketName(e.target.value)} placeholder="نام سبد (مثلاً پلاستیکی)" className="border-2 border-white rounded-xl p-3 outline-none" />
                    <input type="number" min="0" value={customBasketQty} onChange={e => setCustomBasketQty(e.target.value)} placeholder="تعداد" className="border-2 border-white rounded-xl p-3 outline-none" />
                  </div>
                  <label className="flex items-center gap-2 mt-4 cursor-pointer">
                    <input type="checkbox" checked={saveCustomPermanently} onChange={e => setSaveCustomPermanently(e.target.checked)} className="w-4 h-4 rounded text-orange-600" />
                    <span className="text-xs font-bold text-orange-700">این نوع سبد در لیست دائمی ذخیره شود</span>
                  </label>
                </div>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'report' && (
          <div className="animate-fadeIn">
            <h2 className="text-xl font-black mb-6 text-blue-800 flex items-center gap-2"><BarChart /> گزارش آمار و مانده بدهی</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <div className="md:col-span-3">
                <select value={reportCustomerId} onChange={e => setReportCustomerId(e.target.value)} className="w-full border p-4 rounded-2xl font-bold bg-gray-50 focus:bg-white outline-none">
                  <option value="">-- نمایش لیست کل مشتریان --</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>

            {reportCustomerId ? (
              <div className="space-y-6">
                <div className="flex justify-between items-center bg-blue-50 p-4 rounded-2xl border border-blue-100">
                  <h3 className="font-black text-blue-900">وضعیت امانات: {customers.find(c => c.id === reportCustomerId)?.name}</h3>
                  <button onClick={() => setReportCustomerId('')} className="text-sm font-bold text-blue-600">بازگشت به کل</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                   <div className="bg-red-50 p-6 rounded-3xl border border-red-100 text-center">
                     <p className="text-red-700 font-bold mb-1">کل برده شده (+)</p>
                     <p className="text-4xl font-black text-red-900">{calculateCustomerSummary('', reportCustomerId, transactions).totalOut}</p>
                   </div>
                   <div className="bg-green-50 p-6 rounded-3xl border border-green-100 text-center">
                     <p className="text-green-700 font-bold mb-1">کل برگشتی (-)</p>
                     <p className="text-4xl font-black text-green-900">{calculateCustomerSummary('', reportCustomerId, transactions).totalIn}</p>
                   </div>
                   <div className="bg-blue-600 p-6 rounded-3xl shadow-xl shadow-blue-200 text-center text-white">
                     <p className="text-blue-100 font-bold mb-1">مانده نهایی نزد مشتری</p>
                     <p className="text-4xl font-black">{calculateCustomerSummary('', reportCustomerId, transactions).totalRemaining}</p>
                   </div>
                </div>
                <table className="w-full text-right bg-white rounded-3xl border overflow-hidden">
                  <thead className="bg-gray-800 text-white font-bold">
                    <tr><th className="p-4">نوع سبد</th><th className="p-4 text-center">خروجی</th><th className="p-4 text-center">ورودی</th><th className="p-4 text-center">مانده</th></tr>
                  </thead>
                  <tbody>
                    {calculateCustomerSummary('', reportCustomerId, transactions).balances.map(b => (
                      <tr key={b.basketType} className="border-b hover:bg-gray-50">
                        <td className="p-4 font-bold">{b.basketType}</td>
                        <td className="p-4 text-center text-red-600 font-bold">{b.out}</td>
                        <td className="p-4 text-center text-green-600 font-bold">{b.in}</td>
                        <td className={`p-4 text-center font-black ${b.remaining > 0 ? 'text-blue-700' : 'text-gray-300'}`}>{b.remaining}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right border rounded-3xl overflow-hidden">
                  <thead className="bg-gray-100 text-gray-700 font-black">
                    <tr>
                      <th className="p-4 cursor-pointer" onClick={() => { setSortField('name'); setSortDir(sortDir === 'asc' ? 'desc' : 'asc'); }}>مشتری</th>
                      <th className="p-4 text-center cursor-pointer" onClick={() => { setSortField('out'); setSortDir(sortDir === 'asc' ? 'desc' : 'asc'); }}>خروجی</th>
                      <th className="p-4 text-center cursor-pointer" onClick={() => { setSortField('in'); setSortDir(sortDir === 'asc' ? 'desc' : 'asc'); }}>ورودی</th>
                      <th className="p-4 text-center cursor-pointer bg-blue-50 text-blue-900" onClick={() => { setSortField('remaining'); setSortDir(sortDir === 'asc' ? 'desc' : 'asc'); }}>مانده کل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedSummaries.map(s => (
                      <tr key={s.customerName} onClick={() => setReportCustomerId(customers.find(c => c.name === s.customerName)?.id || '')} className="border-b hover:bg-blue-50 cursor-pointer transition-colors">
                        <td className="p-4 font-bold">{s.customerName}</td>
                        <td className="p-4 text-center text-red-600">{s.totalOut}</td>
                        <td className="p-4 text-center text-green-600">{s.totalIn}</td>
                        <td className="p-4 text-center font-black text-lg text-blue-700">{s.totalRemaining}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="animate-fadeIn">
            <h2 className="text-xl font-black mb-6 text-blue-800 flex items-center gap-2"><History /> لیست تراکنش‌های اخیر</h2>
            <div className="relative mb-6">
              <input type="text" placeholder="جستجوی نام مشتری..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full border-2 border-gray-100 p-4 rounded-2xl pr-12 outline-none focus:border-blue-400" />
              <Search className="absolute right-4 top-4 text-gray-400" />
            </div>
            <div className="space-y-4">
              {transactions.filter(tx => customers.find(c => c.id === tx.customerId)?.name.includes(searchQuery)).map(tx => (
                <div key={tx.id} className="p-4 border-2 border-gray-50 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-4 hover:border-blue-100 transition-all">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black ${tx.type === MovementType.OUT ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                      {tx.type === MovementType.OUT ? 'OUT' : 'IN'}
                    </div>
                    <div>
                      <p className="font-black text-gray-800">{customers.find(c => c.id === tx.customerId)?.name}</p>
                      <p className="text-xs text-gray-400">{formatPersianDate(tx.date)}</p>
                    </div>
                  </div>
                  <div className="flex-1 text-xs text-gray-500 font-medium">
                    {Object.entries(tx.quantities).filter(([_,q]) => q > 0).map(([k,q]) => `${k}: ${q}`).join(' | ')}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-black text-xl text-gray-700">{tx.totalCount} سبد</span>
                    <button onClick={() => { if(confirm('حذف شود؟')) setTransactions(transactions.filter(t => t.id !== tx.id)) }} className="text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={20} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'customers' && (
          <div className="animate-fadeIn space-y-8">
            <section className="bg-blue-50 p-6 rounded-3xl border border-blue-100 flex items-center gap-4">
              <ShieldCheck size={40} className="text-blue-600" />
              <div>
                <h3 className="font-black text-blue-900">مدیریت فایل‌های پشتیبان</h3>
                <p className="text-sm text-blue-700">برای امنیت بیشتر، هر هفته یک خروجی از اطلاعات بگیرید و در سیستم خود ذخیره کنید.</p>
              </div>
              <div className="mr-auto flex gap-2">
                <button onClick={handleExport} className="bg-blue-600 text-white p-3 rounded-xl flex items-center gap-2 font-bold hover:bg-blue-700 shadow-lg shadow-blue-200"><Download size={18}/> پشتیبان‌گیری</button>
                <button onClick={() => fileInputRef.current?.click()} className="bg-white text-gray-700 p-3 rounded-xl flex items-center gap-2 font-bold border hover:bg-gray-50"><Upload size={18}/> بازیابی</button>
                <input type="file" ref={fileInputRef} onChange={handleImport} className="hidden" accept=".json" />
              </div>
            </section>

            <section>
              <h3 className="text-lg font-black text-gray-800 mb-4 flex items-center gap-2"><User size={20}/> مدیریت مشتریان</h3>
              <form onSubmit={e => { e.preventDefault(); if(!newCustomerName) return; setCustomers([...customers, {id: Date.now().toString(), name: newCustomerName, phone: newCustomerPhone, createdAt: new Date().toISOString()}]); setNewCustomerName(''); setNewCustomerPhone(''); }} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <input type="text" value={newCustomerName} onChange={e => setNewCustomerName(e.target.value)} placeholder="نام و نام خانوادگی" className="border-2 border-gray-100 p-3 rounded-xl outline-none focus:border-blue-400" />
                <input type="text" value={newCustomerPhone} onChange={e => setNewCustomerPhone(e.target.value)} placeholder="تلفن تماس" className="border-2 border-gray-100 p-3 rounded-xl outline-none focus:border-blue-400" />
                <button type="submit" className="bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-all">افزودن مشتری جدید</button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {customers.map(c => (
                  <div key={c.id} className="p-4 border-2 border-gray-50 rounded-2xl bg-white group hover:border-blue-200 transition-all">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-black text-gray-800">{c.name}</span>
                      <button onClick={() => { if(confirm('مشتری و تمام تراکنش‌ها حذف شوند؟')) { setCustomers(customers.filter(cust => cust.id !== c.id)); setTransactions(transactions.filter(t => t.customerId !== c.id)); } }} className="text-gray-200 hover:text-red-500"><Trash2 size={16}/></button>
                    </div>
                    <div className="text-xs text-gray-400 flex items-center gap-1"><Phone size={12}/> {c.phone || 'بدون شماره'}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="pt-8 border-t">
              <h3 className="text-lg font-black text-gray-800 mb-4 flex items-center gap-2"><Save size={20}/> انواع سبدهای شخصی ذخیره شده</h3>
              <div className="flex flex-wrap gap-2">
                {savedCustomBaskets.map(type => (
                  <div key={type} className="bg-orange-50 border border-orange-100 text-orange-800 px-4 py-2 rounded-xl flex items-center gap-3 font-bold">
                    {type}
                    <button onClick={() => setSavedCustomBaskets(savedCustomBaskets.filter(t => t !== type))} className="text-orange-300 hover:text-red-500"><X size={14}/></button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="mt-12 text-center text-gray-400 text-xs border-t pt-4">
        <p>توسعه یافته برای مدیریت بهینه سردخانه | تمامی حقوق محفوظ است</p>
      </footer>
    </div>
  );
};

export default App;
