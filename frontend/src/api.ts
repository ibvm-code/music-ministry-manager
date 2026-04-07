import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

export default api;

export interface WorshipService {
  id: number;
  date_time: string;
  name: string;
  description?: string;
}

export interface LineupEntry {
  musician_name: string;
  instrument_name: string;
}

export interface RepertoireEntry {
  song_title: string;
  dropbox_link: string;
  audio_link: string;
  local_audio_path?: string;
  display_order: number;
}

export interface WorshipServiceDetail {
  service: WorshipService;
  lineup: LineupEntry[];
  repertoire: RepertoireEntry[];
}
