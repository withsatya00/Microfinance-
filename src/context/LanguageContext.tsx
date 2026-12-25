import { createContext, useContext, useState, type ReactNode } from 'react'
import { translations, type Language } from '../data/translations'

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  toggleLanguage: () => void
  t: (namespace: keyof typeof translations, key: string) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

const STORAGE_KEY = 'techvunex_demo_language'

function readStoredLanguage(): Language {
  if (typeof window === 'undefined') return 'en'
  const stored = window.localStorage.getItem(STORAGE_KEY)
  return stored === 'hi' ? 'hi' : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readStoredLanguage)

  const setLanguage = (next: Language) => {
    setLanguageState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // localStorage unavailable (private mode) - safe to ignore for this demo
    }
  }

  const toggleLanguage = () => setLanguage(language === 'en' ? 'hi' : 'en')

  const t = (namespace: keyof typeof translations, key: string): string => {
    const group = translations[namespace] as Record<string, Record<Language, string>>
    return group[key]?.[language] ?? key
  }

  const value = { language, setLanguage, toggleLanguage, t }

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
