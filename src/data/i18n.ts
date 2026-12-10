export type LanguageCode = 'en' | 'hi' | 'kn' | 'ta' | 'te';

export const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
];

export const SOS_TRANSLATIONS: Record<
  LanguageCode,
  {
    title: string;
    subtitle: string;
    sendSos: string;
    detectGps: string;
    category: string;
    peopleCount: string;
    vulnerableCount: string;
    voiceInput: string;
    listening: string;
    notesPlaceholder: string;
    lowBandwidth: string;
    simulateOffline: string;
    liveTracker: string;
    nameLabel: string;
    phoneLabel: string;
    photoLabel: string;
    queuedOfflineMsg: string;
    categories: Record<'water' | 'food' | 'medical' | 'rescue' | 'shelter', string>;
  }
> = {
  en: {
    title: 'Citizen Emergency SOS Portal',
    subtitle: 'Works offline. Your request is triaged immediately by our Swarm AI.',
    sendSos: 'SEND EMERGENCY SOS',
    detectGps: 'Auto-Detect GPS',
    category: 'Emergency Category',
    peopleCount: 'People Affected',
    vulnerableCount: 'Elderly / Children / Injured',
    voiceInput: 'Speak Situation (Voice)',
    listening: 'Listening...',
    notesPlaceholder: 'Describe immediate danger, landmark, or medical need...',
    lowBandwidth: 'Low-Bandwidth Mode',
    simulateOffline: 'Test Offline Queue',
    liveTracker: 'Live Relief Tracker',
    nameLabel: 'Your Name',
    phoneLabel: 'Phone Number',
    photoLabel: 'Optional Scene Photo',
    queuedOfflineMsg: 'Saved offline in IndexedDB. Will auto-sync when network returns.',
    categories: {
      water: 'Drinking Water',
      food: 'Food Rations',
      medical: 'Medical Aid',
      rescue: 'Flood / Rescue',
      shelter: 'Safe Shelter',
    },
  },
  hi: {
    title: 'नागरिक आपातकालीन SOS पोर्टल',
    subtitle: 'ऑफ़लाइन भी काम करता है। स्वार्म AI तुरंत आपकी सहायता भेजता है।',
    sendSos: 'आपातकालीन SOS भेजें',
    detectGps: 'GPS स्थान पहचानें',
    category: 'आपातकाल श्रेणी',
    peopleCount: 'प्रभावित लोगों की संख्या',
    vulnerableCount: 'बुजुर्ग / बच्चे / घायल',
    voiceInput: 'बोलकर विवरण दें',
    listening: 'सुन रहा है...',
    notesPlaceholder: 'स्थिति, नजदीकी स्थान या चिकित्सा आवश्यकता लिखें...',
    lowBandwidth: 'लो-बैंडविड्थ मोड',
    simulateOffline: 'ऑफ़लाइन कतार परीक्षण',
    liveTracker: 'लाइव सहायता ट्रैकर',
    nameLabel: 'आपका नाम',
    phoneLabel: 'फ़ोन नंबर',
    photoLabel: 'वैकल्पिक फ़ोटो',
    queuedOfflineMsg: 'ऑफ़लाइन सहेजा गया। नेटवर्क आते ही स्वतः सिंक होगा।',
    categories: {
      water: 'पीने का पानी',
      food: 'भोजन राशन',
      medical: 'चिकित्सा सहायता',
      rescue: 'बाढ़ / बचाव',
      shelter: 'सुरक्षित आश्रय',
    },
  },
  kn: {
    title: 'ನಾಗರಿಕ ತುರ್ತು SOS ಪೋರ್ಟಲ್',
    subtitle: 'ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿಯೂ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ. ನಮ್ಮ AI ತಂಡ ತಕ್ಷಣ ಸ್ಪಂದಿಸುತ್ತದೆ.',
    sendSos: 'ತುರ್ತು SOS ಕಳುಹಿಸಿ',
    detectGps: 'GPS ಸ್ಥಳ ಪತ್ತೆಹಚ್ಚಿ',
    category: 'ತುರ್ತು ವಿಭಾಗ',
    peopleCount: 'ಸಂಕಷ್ಟದಲ್ಲಿರುವ ಜನರು',
    vulnerableCount: 'ವೃದ್ಧರು / ಮಕ್ಕಳು / ಗಾಯಾಳುಗಳು',
    voiceInput: 'ಧ್ವನಿ ಮೂಲಕ ತಿಳಿಸಿ',
    listening: 'ಆಲಿಸುತ್ತಿದೆ...',
    notesPlaceholder: 'ಪ್ರಸ್ತುತ ಪರಿಸ್ಥಿತಿ, ಗುರುತು ಅಥವಾ ವೈದ್ಯಕೀಯ ಅಗತ್ಯವನ್ನು ವಿವರಿಸಿ...',
    lowBandwidth: 'ಕಡಿಮೆ ಬ್ಯಾಂಡ್‌ವಿಡ್ತ್ ಮೋಡ್',
    simulateOffline: 'ಆಫ್‌ಲೈನ್ ಸರದಿ ಪರೀಕ್ಷಿಸಿ',
    liveTracker: 'ನೇರ ಸಹಾಯ ಟ್ರ್ಯಾಕರ್',
    nameLabel: 'ನಿಮ್ಮ ಹೆಸರು',
    phoneLabel: 'ದೂರವಾಣಿ ಸಂಖ್ಯೆ',
    photoLabel: 'ಐಚ್ಛಿಕ ಫೋಟೋ',
    queuedOfflineMsg: 'ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ. ನೆಟ್‌ವರ್ಕ್ ಬಂದಾಗ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸಿಂಕ್ ಆಗುತ್ತದೆ.',
    categories: {
      water: 'ಕುಡಿಯುವ ನೀರು',
      food: 'ಆಹಾರ ಸಾಮಗ್ರಿ',
      medical: 'ವೈದ್ಯಕೀಯ ನೆರವು',
      rescue: 'ಪ್ರವಾಹ / ರಕ್ಷಣೆ',
      shelter: 'ಸುರಕ್ಷಿತ ಆಶ್ರಯ',
    },
  },
  ta: {
    title: 'குடிமக்கள் அவசர SOS தளம்',
    subtitle: 'ஆஃப்லைனிலும் இயங்கும். எங்கள் AI குழு உடனடியாக உதவும்.',
    sendSos: 'அவசர SOS அனுப்புக',
    detectGps: 'GPS இடத்தைக் கண்டறி',
    category: 'அவசர வகை',
    peopleCount: 'பாதிக்கப்பட்டோர் எண்ணிக்கை',
    vulnerableCount: 'முதியோர் / குழந்தைகள் / காயம்',
    voiceInput: 'குரல் மூலம் பதிவு செய்க',
    listening: 'கேட்கிறது...',
    notesPlaceholder: 'அருகிலுள்ள அடையாளம் அல்லது மருத்துவ தேவையை குறிப்பிடவும்...',
    lowBandwidth: 'குறைந்த அலைவரிசை முறை',
    simulateOffline: 'ஆஃப்லைன் வரிசை சோதனை',
    liveTracker: 'நேரடி உதவி கண்காணிப்பு',
    nameLabel: 'உங்கள் பெயர்',
    phoneLabel: 'தொலைபேசி எண்',
    photoLabel: 'விருப்பப் புகைப்படம்',
    queuedOfflineMsg: 'ஆஃப்லைனில் சேமிக்கப்பட்டது. இணையம் வந்ததும் தானாக அனுப்பப்படும்.',
    categories: {
      water: 'குடிநீர்',
      food: 'உணவு பொருட்கள்',
      medical: 'மருத்துவ உதவி',
      rescue: 'மீட்பு உதவி',
      shelter: 'பாதுகாப்பு முகாம்',
    },
  },
  te: {
    title: 'పౌర అత్యవసర SOS పోర్టల్',
    subtitle: 'ఆఫ్‌లైన్‌లో కూడా పనిచేస్తుంది. మా AI బృందం వెంటనే స్పందిస్తుంది.',
    sendSos: 'అత్యవసర SOS పంపండి',
    detectGps: 'GPS స్థానం గుర్తించు',
    category: 'అత్యవసర విభాగం',
    peopleCount: 'బాధితుల సంఖ్య',
    vulnerableCount: 'వృద్ధులు / పిల్లలు / గాయపడినవారు',
    voiceInput: 'వాయిస్ ద్వారా చెప్పండి',
    listening: 'వింటోంది...',
    notesPlaceholder: 'సమీప గుర్తు లేదా వైద్య అవసరాన్ని వివరించండి...',
    lowBandwidth: 'తక్కువ బ్యాండ్‌విడ్త్ మోడ్',
    simulateOffline: 'ఆఫ్‌లైన్ క్యూ పరీక్ష',
    liveTracker: 'లైవ్ సహాయ ట్రాకర్',
    nameLabel: 'మీ పేరు',
    phoneLabel: 'ఫోన్ నంబర్',
    photoLabel: 'ఐచ్ఛిక ఫోటో',
    queuedOfflineMsg: 'ఆఫ్‌లైన్‌లో సేవ్ చేయబడింది. నెట్‌వర్క్ వచ్చిన వెంటనే సింక్ అవుతుంది.',
    categories: {
      water: 'త్రాగునీరు',
      food: 'ఆహార ప్యాకెట్లు',
      medical: 'వైద్య సహాయం',
      rescue: 'వరద / రక్షణ',
      shelter: 'సురక్షిత ఆశ్రయం',
    },
  },
};

