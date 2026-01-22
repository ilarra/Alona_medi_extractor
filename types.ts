
export interface ScheduleEntry {
  sport: string;
  category: string;
  division: string;
  day: string;
  date: string; // Expected format: YYYY-MM-DD
  time: string;
  home_team_name: string;
  away_team_name: string;
  opponent: string;
  location: string;
  homeAway: 'Home' | 'Away';
}

export enum ProcessStatus {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}
