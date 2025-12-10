import React from 'react';
import { VerificationResult } from '../types';

interface VerifierReportProps {
  result: VerificationResult;
}

export const VerifierReport: React.FC<VerifierReportProps> = ({ result }) => {
  const getBadgeColor = (status: string) => {
    switch (status) {
      case 'PASS': return 'bg-green-100 text-green-800 border-green-200';
      case 'FAIL': return 'bg-red-100 text-red-800 border-red-200';
      case 'WARN': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-8 mb-12">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">Verification Report (Layer 3)</h3>
        <span className="bg-emerald-100 text-emerald-700 text-xs px-2 py-1 rounded-full font-medium">Model: gemini-2.5-flash</span>
      </div>

      <div className="p-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Left: Overall Score */}
          <div className="md:w-1/3 flex flex-col items-center justify-center p-6 bg-slate-50 rounded-lg border border-slate-100">
            <div className={`text-4xl font-bold mb-2 ${
              result.score > 70 ? 'text-green-600' : result.score > 40 ? 'text-yellow-600' : 'text-red-600'
            }`}>
              {result.score}/100
            </div>
            <div className={`px-4 py-1 rounded-full text-sm font-bold border ${getBadgeColor(result.overallConsistency)}`}>
              {result.overallConsistency}
            </div>
            <p className="text-center text-slate-500 text-sm mt-4">
              Consistency Score
            </p>
          </div>

          {/* Right: Analysis Details */}
          <div className="md:w-2/3">
            <h4 className="font-semibold text-slate-800 mb-2">Analysis Summary</h4>
            <p className="text-slate-600 text-sm leading-relaxed mb-6">{result.analysis}</p>

            <h4 className="font-semibold text-slate-800 mb-3">Panel Breakdown</h4>
            <div className="space-y-3">
              {result.panelFeedback.map((pf) => (
                <div key={pf.panelId} className="flex items-start p-3 bg-slate-50 rounded border border-slate-100 text-sm">
                  <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center mr-3 mt-0.5 ${
                    pf.consistent ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                  }`}>
                    {pf.consistent ? '✓' : '✕'}
                  </div>
                  <div>
                    <span className="font-medium text-slate-700 mr-2">Panel {pf.panelId}:</span>
                    <span className="text-slate-600">{pf.comment}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
