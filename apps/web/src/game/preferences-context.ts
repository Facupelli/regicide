import { createContext, useContext } from 'react';

type Setting = { enabled: boolean; toggle: () => void };
export const Preferences = createContext<{
  previews: Setting;
  reduced: Setting;
  systemReduced: boolean;
} | null>(null);

export function usePreferences() {
  const value = useContext(Preferences);
  if (!value) {
    throw new Error('Missing PreferenceProvider');
  }
  return value;
}
