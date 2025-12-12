import React from 'react';
import { GeneratedPanel } from '../types';

interface CartoonGridProps {
  panels: GeneratedPanel[];
}

export const CartoonGrid: React.FC<CartoonGridProps> = ({ panels }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-8">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">생성된 컷 (2단계 & 4단계)</h3>
        <span className="bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded-full font-medium">Model: gemini-2.5-flash-image</span>
      </div>
      
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {panels.map((panel) => (
            <div key={panel.id} className="relative aspect-square bg-slate-100 rounded-lg overflow-hidden border-4 border-white shadow-md group">
              {panel.loading ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 bg-slate-50">
                  <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-3"></div>
                  <span className="text-xs font-medium">
                    {panel.isCorrected !== undefined ? '컷 수정 중...' : `${panel.id}번 컷 그리는 중...`}
                  </span>
                </div>
              ) : panel.imageUrl ? (
                <>
                  <img 
                    src={panel.imageUrl} 
                    alt={`Panel ${panel.id}`} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                  />
                  <div className="absolute top-2 left-2 bg-black/60 text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full backdrop-blur-sm">
                    {panel.id}
                  </div>
                  {panel.isCorrected && (
                    <div className="absolute top-2 right-2 bg-green-500/90 text-white text-[10px] font-bold px-2 py-1 rounded-full backdrop-blur-sm shadow-sm">
                      수정 완료
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-slate-300 text-sm">
                  대기 중...
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};