import React from 'react';
import { CartoonScenario } from '../types';

interface ScenarioViewProps {
  scenario: CartoonScenario;
}

export const ScenarioView: React.FC<ScenarioViewProps> = ({ scenario }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">Generated Scenario (Layer 1)</h3>
        <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full font-medium">Model: gemini-2.5-flash</span>
      </div>
      <div className="p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">{scenario.title}</h2>
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full border border-slate-200">
              Style: <span className="font-medium text-slate-900">{scenario.artStyle}</span>
            </span>
          </div>
          <div className="mt-4 p-4 bg-amber-50 rounded-lg border border-amber-100 text-sm text-amber-900">
            <span className="font-bold block mb-1">Character Consistency Profile:</span>
            {scenario.characterDescription}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scenario.panels.map((panel) => (
            <div key={panel.id} className="border border-slate-200 rounded-lg p-4 hover:bg-slate-50 transition-colors">
              <div className="text-xs font-bold text-slate-400 uppercase mb-1">Panel {panel.id}</div>
              <p className="text-slate-700 text-sm leading-relaxed">{panel.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
