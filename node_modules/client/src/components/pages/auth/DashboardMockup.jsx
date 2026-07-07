import React from 'react';

export default function DashboardMockup() {
  return (
    <div className="relative w-full max-w-2xl rounded-2xl bg-white/95 p-6 shadow-2xl border border-white/20 select-none text-[10px] text-slate-700 font-sans">
      
      {/* Dashboard Top Row (Stats Cards) */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        
        {/* Card 1: Total Sales */}
        <div className="rounded-xl bg-indigo-600 p-4 text-white shadow-md flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center opacity-80">
              <span className="font-medium">Total Sales</span>
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
              </svg>
            </div>
            <p className="text-lg font-bold mt-1">$189,374</p>
          </div>
          <span className="inline-block mt-3 bg-white/20 rounded-full px-2 py-0.5 text-[8px] font-semibold w-max">
            -7.7% from last month
          </span>
        </div>

        {/* Card 2: Chat Performance */}
        <div className="rounded-xl bg-white p-4 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <p className="font-semibold text-slate-500">Chat Performance</p>
            <p className="text-slate-400 text-[8px] mt-0.5">E-commerce response time</p>
            <p className="text-lg font-bold text-slate-900 mt-1">00:01:30</p>
          </div>
          <div className="h-6 mt-2 relative">
            {/* SVG Line Graph */}
            <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path d="M0,25 C15,10 30,22 45,5 C60,20 75,12 100,8" fill="none" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" />
              <path d="M0,25 C15,10 30,22 45,5 C60,20 75,12 100,8 L100,30 L0,30 Z" fill="url(#chartGrad)" />
            </svg>
          </div>
        </div>

        {/* Card 3: Sales Overview */}
        <div className="rounded-xl bg-white p-4 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-slate-500">Sales Overview</span>
              <span className="text-[8px] bg-slate-100 rounded px-1 py-0.5 text-slate-500 flex items-center gap-1 font-semibold">
                Weekly
                <svg className="h-2 w-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </div>
            <p className="text-slate-400 text-[8px] mt-0.5">Monitor sales trends and gain insights</p>
          </div>
          
          {/* SVG Bar Chart */}
          <div className="flex items-end justify-between h-10 mt-2 px-1">
            <div className="w-2.5 bg-indigo-100 rounded-t h-4" />
            <div className="w-2.5 bg-indigo-100 rounded-t h-6" />
            <div className="w-2.5 bg-indigo-200 rounded-t h-3" />
            <div className="w-2.5 bg-indigo-500 rounded-t h-9" />
            <div className="w-2.5 bg-indigo-100 rounded-t h-5" />
            <div className="w-2.5 bg-indigo-600 rounded-t h-7" />
            <div className="w-2.5 bg-indigo-200 rounded-t h-4" />
          </div>
        </div>
      </div>

      {/* Dashboard Bottom Row (Table & Categories) */}
      <div className="grid grid-cols-3 gap-4">
        
        {/* Product Transaction Table */}
        <div className="col-span-2 rounded-xl bg-white p-4 shadow-sm border border-slate-100">
          <p className="font-semibold text-slate-900 mb-2">Product Transaction</p>
          
          <table className="w-full text-[8px] text-left text-slate-600">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="pb-1.5 font-medium">Order ID</th>
                <th className="pb-1.5 font-medium">Product Name</th>
                <th className="pb-1.5 font-medium">Order Date</th>
                <th className="pb-1.5 font-medium">Total Price</th>
                <th className="pb-1.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              <tr>
                <td className="py-2 text-indigo-600 font-medium">#SLR9801231-9N</td>
                <td className="py-2 font-medium text-slate-900 flex items-center gap-1">
                  <span className="w-3 h-3 rounded-full bg-slate-100 flex items-center justify-center text-[6px]">📱</span>
                  Apple iPad Gen 10
                </td>
                <td className="py-2 text-slate-400">13 February, 2026</td>
                <td className="py-2 font-bold text-slate-900">$489</td>
                <td className="py-2"><span className="bg-emerald-50 text-emerald-600 rounded-full px-1.5 py-0.5 font-semibold text-[6px]">Paid</span></td>
              </tr>
              <tr>
                <td className="py-2 text-indigo-600 font-medium">#SLR9801230-8M</td>
                <td className="py-2 font-medium text-slate-900 flex items-center gap-1">
                  <span className="w-3 h-3 rounded-full bg-slate-100 flex items-center justify-center text-[6px]">📱</span>
                  Apple iPhone 13
                </td>
                <td className="py-2 text-slate-400">13 February, 2026</td>
                <td className="py-2 font-bold text-slate-900">$1,198</td>
                <td className="py-2"><span className="bg-amber-50 text-amber-600 rounded-full px-1.5 py-0.5 font-semibold text-[6px]">Pending</span></td>
              </tr>
              <tr>
                <td className="py-2 text-indigo-600 font-medium">#SLR9801229-7L</td>
                <td className="py-2 font-medium text-slate-900 flex items-center gap-1">
                  <span className="w-3 h-3 rounded-full bg-slate-100 flex items-center justify-center text-[6px]">💻</span>
                  Apple MacBook Air
                </td>
                <td className="py-2 text-slate-400">13 February, 2026</td>
                <td className="py-2 font-bold text-slate-900">$999</td>
                <td className="py-2"><span className="bg-emerald-50 text-emerald-600 rounded-full px-1.5 py-0.5 font-semibold text-[6px]">Paid</span></td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Sales Categories Chart */}
        <div className="rounded-xl bg-white p-4 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-slate-500">Sales Categories</span>
              <span className="text-[8px] bg-slate-100 rounded px-1 py-0.5 text-slate-500 flex items-center gap-1 font-semibold">
                Monthly
                <svg className="h-2 w-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </div>
            <p className="text-slate-400 text-[8px] mt-0.5">Your sales product categories</p>
          </div>

          {/* Radial Donut Chart */}
          <div className="relative flex justify-center items-center h-16 mt-2">
            <svg className="w-16 h-16" viewBox="0 0 36 36">
              <path
                className="text-slate-100"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-indigo-600"
                strokeDasharray="60, 100"
                strokeWidth="4.5"
                strokeLinecap="round"
                fill="none"
                stroke="currentColor"
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-violet-400"
                strokeDasharray="25, 100"
                strokeDashoffset="-60"
                strokeWidth="4.5"
                strokeLinecap="round"
                fill="none"
                stroke="currentColor"
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute text-center">
              <p className="text-[9px] font-bold text-slate-800">6,248</p>
              <p className="text-[6px] text-slate-400 font-medium">Units</p>
            </div>
          </div>

          {/* Chart Legends */}
          <div className="space-y-1 mt-2 text-[7px] text-slate-500">
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-indigo-600" /> Smartphones</span>
              <span className="font-semibold text-slate-900">3,849 unit</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-violet-400" /> Laptops & PC</span>
              <span className="font-semibold text-slate-900">1,540 unit</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-slate-200" /> Accessories</span>
              <span className="font-semibold text-slate-900">859 unit</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
