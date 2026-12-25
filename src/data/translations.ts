export type Language = 'en' | 'hi'

export const translations = {
  nav: {
    home: { en: 'Home', hi: 'होम' },
    about: { en: 'About Us', hi: 'हमारे बारे में' },
    products: { en: 'Loan Products', hi: 'लोन उत्पाद' },
    emiCalculator: { en: 'EMI Calculator', hi: 'ईएमआई कैलकुलेटर' },
    eligibility: { en: 'Eligibility Checker', hi: 'पात्रता जांच' },
    branches: { en: 'Branch Locator', hi: 'शाखा खोजें' },
    careers: { en: 'Careers', hi: 'करियर' },
    contact: { en: 'Contact Us', hi: 'संपर्क करें' },
    login: { en: 'Login', hi: 'लॉगिन' },
    applyNow: { en: 'Apply Now', hi: 'अभी आवेदन करें' },
  },
  footer: {
    tagline: {
      en: 'Responsible microfinance for individuals, small businesses and farming communities across India.',
      hi: 'भारत भर के व्यक्तियों, छोटे व्यवसायों और किसान समुदायों के लिए जिम्मेदार माइक्रोफाइनेंस।',
    },
    quickLinks: { en: 'Quick Links', hi: 'त्वरित लिंक' },
    products: { en: 'Products', hi: 'उत्पाद' },
    company: { en: 'Company', hi: 'कंपनी' },
    contactUs: { en: 'Contact Us', hi: 'संपर्क करें' },
    rights: {
      en: 'All rights reserved.',
      hi: 'सर्वाधिकार सुरक्षित।',
    },
    demoNotice: {
      en: 'Demo presentation site. Not a real lending platform.',
      hi: 'डेमो प्रस्तुति साइट। यह वास्तविक ऋण प्लेटफ़ॉर्म नहीं है।',
    },
  },
  common: {
    learnMore: { en: 'Learn More', hi: 'और जानें' },
    viewDetails: { en: 'View Details', hi: 'विवरण देखें' },
    getStarted: { en: 'Get Started', hi: 'शुरू करें' },
    backToProducts: { en: 'Back to Products', hi: 'उत्पादों पर वापस जाएँ' },
    disclaimer: { en: 'Disclaimer', hi: 'अस्वीकरण' },
  },
} as const
