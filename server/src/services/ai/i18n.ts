export type ChatLanguage = 'en' | 'hi' | 'hinglish'

export function detectLanguage(text: string): ChatLanguage {
  if (/[ऀ-ॿ]/.test(text)) return 'hi'
  const hinglishWords = /\b(kab|kaise|kitna|kitni|mera|meri|paisa|rupaye|emi|dena|hai|kya|nahi|bhai)\b/i
  if (hinglishWords.test(text)) return 'hinglish'
  return 'en'
}

const strings: Record<string, Record<ChatLanguage, string>> = {
  greeting: {
    en: "Hi! I'm the TechvUnex assistant. How can I help today?",
    hi: 'नमस्ते! मैं TechvUnex सहायक हूँ। मैं आपकी कैसे मदद कर सकता हूँ?',
    hinglish: 'Namaste! Main TechvUnex assistant hoon. Aapki kaise help kar sakta hoon?',
  },
  noData: {
    en: "I don't have enough information to answer that precisely — please check the relevant page, or ask your officer/support team.",
    hi: 'मेरे पास इसका सटीक उत्तर देने के लिए पर्याप्त जानकारी नहीं है — कृपया संबंधित पेज देखें या सहायता टीम से पूछें।',
    hinglish: 'Mere paas iska exact jawab dene ke liye enough info nahi hai — please related page check karein ya support team se poochein.',
  },
  fallback: {
    en: "I can help with products, EMI estimates, eligibility and your account details. Try asking about your loan status, EMI, or outstanding balance.",
    hi: 'मैं उत्पादों, ईएमआई अनुमान, पात्रता और आपके खाते के विवरण में मदद कर सकता हूँ। अपनी लोन स्थिति, ईएमआई या बकाया राशि के बारे में पूछें।',
    hinglish: 'Main products, EMI estimate, eligibility aur aapke account details mein help kar sakta hoon. Apni loan status, EMI ya outstanding balance ke baare mein poochein.',
  },
}

export function t(key: keyof typeof strings, language: ChatLanguage): string {
  return strings[key]?.[language] ?? strings[key]!.en
}
