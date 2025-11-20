export interface WeightEntry {
  date: string;
  weight: number;
}

export enum FastingStatus {
  FASTING = 'FASTING',
  EATING = 'EATING',
}

export interface FastingState {
  status: FastingStatus;
  startTime: number | null; // Timestamp
  endTime: number | null;   // Timestamp (projected)
  history: { start: number; end: number; durationMinutes: number }[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface UserProfile {
  name: string;
  currentWeight: number;
  targetWeight: number;
  height: number; // cm
  age: number;
  gender: 'male' | 'female' | 'other';
  fastingGoal: number; // Hours of fasting (e.g., 16, 18, 20)
}