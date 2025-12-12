import React from 'react';
import { WorkflowStage } from '../types';

interface StepIndicatorProps {
  stage: WorkflowStage;
}

const steps = [
  { id: 1, label: "시나리오 작가", activeStages: [WorkflowStage.SCENARIO_GENERATING, WorkflowStage.SCENARIO_COMPLETE, WorkflowStage.IMAGES_GENERATING, WorkflowStage.IMAGES_COMPLETE, WorkflowStage.VERIFYING, WorkflowStage.CORRECTING, WorkflowStage.COMPLETE] },
  { id: 2, label: "그림 작가", activeStages: [WorkflowStage.IMAGES_GENERATING, WorkflowStage.IMAGES_COMPLETE, WorkflowStage.VERIFYING, WorkflowStage.CORRECTING, WorkflowStage.COMPLETE] },
  { id: 3, label: "편집자 (검수)", activeStages: [WorkflowStage.VERIFYING, WorkflowStage.CORRECTING, WorkflowStage.COMPLETE] },
  { id: 4, label: "수정 작가", activeStages: [WorkflowStage.CORRECTING, WorkflowStage.COMPLETE] },
];

export const StepIndicator: React.FC<StepIndicatorProps> = ({ stage }) => {
  return (
    <div className="w-full max-w-4xl mx-auto mb-8">
      <div className="flex items-center justify-between relative">
        <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-1 bg-slate-200 -z-10"></div>
        
        {steps.map((step) => {
          const isActive = step.activeStages.includes(stage);
          const isCurrent = (stage === WorkflowStage.SCENARIO_GENERATING && step.id === 1) ||
                            (stage === WorkflowStage.IMAGES_GENERATING && step.id === 2) ||
                            (stage === WorkflowStage.VERIFYING && step.id === 3) ||
                            (stage === WorkflowStage.CORRECTING && step.id === 4);

          return (
            <div key={step.id} className="flex flex-col items-center bg-slate-50 px-2">
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 border-2
                  ${isActive ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-400 border-slate-300'}
                  ${isCurrent ? 'ring-4 ring-indigo-100 scale-110' : ''}
                `}
              >
                {step.id}
              </div>
              <span className={`mt-2 text-xs font-medium uppercase tracking-wide ${isActive ? 'text-indigo-700' : 'text-slate-400'}`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};