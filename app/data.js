export const languageProfiles = {
  en: { label: 'English', native: 'Tiếng Anh', accent: '#738d78', system: 'CEFR' },
  'zh-Hans': { label: '中文 · 简体', native: 'Trung giản thể', accent: '#cf8765', system: 'HSK' },
  ja: { label: '日本語', native: 'Tiếng Nhật', accent: '#8d83a3', system: 'JLPT' },
  vi: { label: 'Tiếng Việt', native: 'Tiếng Việt', accent: '#c29a5d', system: 'KNLTV-DNNN' }
};

export const samples = [];

export const languageNames = Object.fromEntries(Object.entries(languageProfiles).map(([id,p])=>[id,p.label]));
export const topicNames = { 'daily-life':'Đời sống', nature:'Thiên nhiên', school:'Trường học', morning:'Buổi sáng' };
