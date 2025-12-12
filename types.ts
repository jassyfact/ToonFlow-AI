export interface CartoonScenario {
  title: string;
  artStyle: string;
  characterDescription: string;
  panels: [
    { id: 1; description: string },
    { id: 2; description: string },
    { id: 3; description: string },
    { id: 4; description: string }
  ];
}

export interface GeneratedPanel {
  id: number;
  imageUrl: string; // Base64 data URL
  promptUsed: string;
  loading: boolean;
  isCorrected?: boolean;
}

export interface VerificationResult {
  overallConsistency: 'PASS' | 'FAIL' | 'WARN';
  score: number; // 0-100
  analysis: string;
  panelFeedback: {
    panelId: number;
    consistent: boolean;
    comment: string;
  }[];
}

export enum WorkflowStage {
  IDLE = 'IDLE',
  SCENARIO_GENERATING = 'SCENARIO_GENERATING',
  SCENARIO_COMPLETE = 'SCENARIO_COMPLETE',
  IMAGES_GENERATING = 'IMAGES_GENERATING',
  IMAGES_COMPLETE = 'IMAGES_COMPLETE',
  VERIFYING = 'VERIFYING',
  CORRECTING = 'CORRECTING',
  COMPLETE = 'COMPLETE',
}
