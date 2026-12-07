export type SentimentType = "POSITIVE" | "NEUTRAL" | "NEGATIVE";

export interface AspectScore {
  aspectKey: string;
  displayName: string;
  score: number;
  sentiment: SentimentType;
  mentionCount: number;
  confidence: number;
}

export type SentimentLevel = "pos" | "neu" | "neg";

export interface SentimentMeta {
  level: SentimentLevel;
  label: string;
  textClass: string;
  bgSoftClass: string;
  borderClass?: string;
}