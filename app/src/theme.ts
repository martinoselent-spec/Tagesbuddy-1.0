import { useColorScheme } from 'react-native';

const hell = {
  hintergrund: '#F6F4F1',
  karte: '#FFFFFF',
  text: '#1F1E1C',
  leise: '#6B6862',
  linie: '#E7E3DD',
  akzent: '#C9653F', // Tagesbuddy-Orange
  akzentText: '#FFFFFF',
  dringend: '#B3261E',
  dringendHg: '#FCECEA',
  bald: '#8A5A00',
  baldHg: '#FFF4DB',
  spaeter: '#3F6B4E',
  spaeterHg: '#E8F3EC',
  warnHg: '#FFF7E6',
  warnRand: '#F0C36D',
};

const dunkel: typeof hell = {
  hintergrund: '#151413',
  karte: '#211F1D',
  text: '#F2EFEA',
  leise: '#A8A39B',
  linie: '#34312D',
  akzent: '#E0805A',
  akzentText: '#1A1918',
  dringend: '#FF8A80',
  dringendHg: '#3A1E1C',
  bald: '#F2C46B',
  baldHg: '#382D16',
  spaeter: '#8FD1A6',
  spaeterHg: '#1C3024',
  warnHg: '#33291A',
  warnRand: '#8C6A2E',
};

export type Farben = typeof hell;

export function useFarben(): Farben {
  return useColorScheme() === 'dark' ? dunkel : hell;
}
