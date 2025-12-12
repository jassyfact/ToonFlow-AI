import React, { useState, useEffect } from 'react';
import { generateScenario, generatePanelImage, verifyCartoon, regeneratePanelImage } from './services/geminiService';
import { CartoonScenario, GeneratedPanel, VerificationResult, WorkflowStage } from './types';
import { StepIndicator } from './components/StepIndicator';
import { ScenarioView } from './components/ScenarioView';
import { CartoonGrid } from './components/CartoonGrid';
import { VerifierReport } from './components/VerifierReport';

const EXAMPLE_PROMPTS = [
  "자신이 왕이라고 생각하는 고양이의 하루",
  "커피 마시는 법을 배우려는 로봇",
  "물건을 아주 약간 축축하게 만드는 초능력을 가진 히어로",
  "피자가 먹고 싶어서 지구에 온 외계인 관광객"
];

function App() {
  const [prompt, setPrompt] = useState('');
  const [stage, setStage] = useState<WorkflowStage>(WorkflowStage.IDLE);
  const [error, setError] = useState<string | null>(null);
  
  // Data States
  const [scenario, setScenario] = useState<CartoonScenario | null>(null);
  const [panels, setPanels] = useState<GeneratedPanel[]>([]);
  const [verification, setVerification] = useState<VerificationResult | null>(null);

  const startWorkflow = async () => {
    if (!prompt.trim()) return;
    
    // Reset state
    setError(null);
    setScenario(null);
    setPanels([]);
    setVerification(null);
    setStage(WorkflowStage.SCENARIO_GENERATING);

    try {
      // --- Layer 1: Scenario Creation ---
      const scenarioData = await generateScenario(prompt);
      setScenario(scenarioData);
      setStage(WorkflowStage.SCENARIO_COMPLETE);

      // --- Layer 2: Image Generation ---
      setStage(WorkflowStage.IMAGES_GENERATING);
      
      // Initialize panels with loading state
      const initialPanels: GeneratedPanel[] = scenarioData.panels.map(p => ({
        id: p.id,
        imageUrl: '',
        promptUsed: p.description,
        loading: true
      }));
      setPanels(initialPanels);

      // Sequential Generation with Retry Logic
      const generatedImages: string[] = [];
      const generatedImagesMap = new Map<number, string>();
      
      for (const panel of scenarioData.panels) {
        let success = false;
        let attempts = 0;
        const maxAttempts = 2;

        while (!success && attempts < maxAttempts) {
          attempts++;
          try {
            const base64Image = await generatePanelImage(
              panel.description,
              scenarioData.characterDescription,
              scenarioData.artStyle
            );
            
            generatedImagesMap.set(panel.id, base64Image);
            generatedImages.push(base64Image);
            
            // Update state immediately for visual feedback
            setPanels(prev => prev.map(p => 
              p.id === panel.id ? { ...p, imageUrl: base64Image, loading: false } : p
            ));
            
            success = true;
          } catch (e: any) {
            console.warn(`Attempt ${attempts} failed for panel ${panel.id}:`, e);
            if (attempts === maxAttempts) {
              throw new Error(`${panel.id}번 컷 생성 실패 (시도 ${maxAttempts}회). 오류: ${e.message}`);
            }
            await new Promise(resolve => setTimeout(resolve, 1500));
          }
        }
      }

      setStage(WorkflowStage.IMAGES_COMPLETE);

      // --- Layer 3: Verification ---
      setStage(WorkflowStage.VERIFYING);
      
      // Need correct order of images for verification
      const orderedImages = scenarioData.panels.map(p => generatedImagesMap.get(p.id) || "");
      
      const verifyResult = await verifyCartoon(orderedImages, scenarioData);
      setVerification(verifyResult);

      // --- Layer 4: Correction (Agent 4) ---
      // Identify panels that need correction
      const panelsToCorrect = verifyResult.panelFeedback.filter(pf => !pf.consistent);

      if (panelsToCorrect.length > 0) {
        setStage(WorkflowStage.CORRECTING);
        
        // Process corrections sequentially
        for (const badPanel of panelsToCorrect) {
          const panelScenario = scenarioData.panels.find(p => p.id === badPanel.panelId);
          
          if (panelScenario) {
            // Set panel to loading state again
            setPanels(prev => prev.map(p => 
              p.id === badPanel.panelId ? { ...p, loading: true } : p
            ));

            try {
              // Agent 4 attempts to fix it
              const correctedImage = await regeneratePanelImage(
                panelScenario.description,
                scenarioData.characterDescription,
                scenarioData.artStyle,
                badPanel.comment // The feedback from Agent 3
              );

              // Update with corrected image
              setPanels(prev => prev.map(p => 
                p.id === badPanel.panelId ? { 
                  ...p, 
                  imageUrl: correctedImage, 
                  loading: false,
                  isCorrected: true 
                } : p
              ));

            } catch (e) {
              console.error(`Correction failed for panel ${badPanel.panelId}`, e);
              // Revert loading state if correction fails (keep original image)
              setPanels(prev => prev.map(p => 
                p.id === badPanel.panelId ? { ...p, loading: false } : p
              ));
            }
          }
        }
      }

      setStage(WorkflowStage.COMPLETE);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "작업 중 예기치 않은 오류가 발생했습니다.");
      // Stop loading indicators
      setPanels(prev => prev.map(p => ({ ...p, loading: false })));
      setStage(WorkflowStage.IDLE);
    }
  };

  const isProcessing = stage !== WorkflowStage.IDLE && stage !== WorkflowStage.COMPLETE;

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <header className="text-center mb-12">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight sm:text-5xl mb-4">
            ToonFlow <span className="text-indigo-600">AI</span>
          </h1>
          <p className="max-w-2xl mx-auto text-xl text-slate-500">
            4단계 LLM 워크플로우: 시나리오 → 그림 생성 → 검증 → 수정
          </p>
        </header>

        <StepIndicator stage={stage} />

        {/* Input Section */}
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-8 mb-8">
          <label htmlFor="prompt" className="block text-sm font-medium text-slate-700 mb-2">
            어떤 웹툰을 만들고 싶으신가요?
          </label>
          <div className="flex gap-4">
            <input
              type="text"
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="예: 파티에서 친구를 사귀려고 노력하는 소심한 유령..."
              disabled={isProcessing}
              className="flex-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-3 border"
            />
            <button
              onClick={startWorkflow}
              disabled={isProcessing || !prompt.trim()}
              className={`inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg shadow-sm text-white 
                ${isProcessing ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500'}
              `}
            >
              {isProcessing ? '생성하기' : '만화 만들기'}
            </button>
          </div>
          
          <div className="mt-4">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">추천 예시:</span>
            <div className="flex flex-wrap gap-2 mt-2">
              {EXAMPLE_PROMPTS.map((p, i) => (
                <button
                  key={i}
                  onClick={() => setPrompt(p)}
                  disabled={isProcessing}
                  className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 py-1 px-3 rounded-full transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="rounded-md bg-red-50 p-4 mb-8 border border-red-200">
            <div className="flex">
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">오류</h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>{error}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Layer 1 Output */}
        {scenario && <ScenarioView scenario={scenario} />}

        {/* Layer 2 Output (Updated by Layer 4) */}
        {panels.length > 0 && <CartoonGrid panels={panels} />}

        {/* Layer 3 Output */}
        {verification && <VerifierReport result={verification} />}
        
      </div>
    </div>
  );
}

export default App;