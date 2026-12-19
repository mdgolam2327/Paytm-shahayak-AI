export function language(text: string) {
  if (/[\u0c80-\u0cff]/.test(text)) return "kn";
  if (/[\u0980-\u09ff]/.test(text)) return "bn";
  if (/[\u0900-\u097f]/.test(text)) return "hi";
  if (
    /\b(ko|bhejo|karo|dikhao|kaisa|mera|mere|kitna|batao|karna|paisa|paise|kaise|ka|ki|hai|din|mein|chahiye)\b/i.test(
      text,
    )
  )
    return "mix";
  return "en";
}
export const copy = {
  en: {
    locale: "en-IN",
    match: "Matched your words to",
    question: "Review this request?",
    unknown: "Could you rephrase the request?",
    deny: "I can only help with supported requests. Please keep private information confidential.",
    risk: "Risk score. Check the recipient and amount before proceeding.",
    summary: "Sales / net profit",
    forecast: "Projected 30-day profit or loss",
    demand: "Highest units sold",
    slow: "Slow-moving stock",
    none: "None",
  },
  mix: {
    locale: "hi-IN",
    match: "Aapke shabdon se yeh mila",
    question: "Kya details check karein?",
    unknown: "Kya aap phir se bata sakte hain?",
    deny: "Main is request mein madad nahi kar sakta. Private details share na karein.",
    risk: "Risk score. Naam aur amount check karein.",
    summary: "Sales aur net munafa",
    forecast: "Agle 30 din ka andazee profit ya loss",
    demand: "Sabse zyada bike",
    slow: "Kam bikne wala stock",
    none: "Koi nahi",
  },
  hi: {
    locale: "hi-IN",
    match: "आपके शब्दों से यह मिला",
    question: "क्या आप विवरण जाँचना चाहेंगे?",
    unknown: "क्या आप फिर से बता सकते हैं?",
    deny: "इस अनुरोध में मदद नहीं कर सकता। निजी जानकारी साझा न करें।",
    risk: "जोखिम अंक। नाम और राशि जाँचें।",
    summary: "बिक्री और शुद्ध लाभ",
    forecast: "अगले 30 दिन का अनुमानित लाभ या हानि",
    demand: "सबसे ज़्यादा बिक्री",
    slow: "धीमी बिक्री",
    none: "कोई नहीं",
  },
  bn: {
    locale: "bn-IN",
    match: "আপনার কথা থেকে মিলেছে",
    question: "আপনি কি তথ্য যাচাই করবেন?",
    unknown: "আবার বলবেন কি?",
    deny: "এই অনুরোধে সাহায্য করতে পারছি না। ব্যক্তিগত তথ্য দেবেন না।",
    risk: "ঝুঁকির স্কোর। নাম ও টাকার পরিমাণ যাচাই করুন।",
    summary: "বিক্রি ও নিট লাভ",
    forecast: "আগামী ৩০ দিনের সম্ভাব্য লাভ বা ক্ষতি",
    demand: "সবচেয়ে বেশি বিক্রি",
    slow: "কম বিক্রি",
    none: "নেই",
  },
  kn: {
    locale: "kn-IN",
    match: "ನಿಮ್ಮ ಮಾತಿನಿಂದ ಗುರುತಿಸಿದ್ದು",
    question: "ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸುವಿರಾ?",
    unknown: "ಮತ್ತೊಮ್ಮೆ ಹೇಳುವಿರಾ?",
    deny: "ಈ ವಿನಂತಿಗೆ ಸಹಾಯ ಮಾಡಲಾಗುವುದಿಲ್ಲ. ಖಾಸಗಿ ಮಾಹಿತಿ ಹಂಚಬೇಡಿ.",
    risk: "ಅಪಾಯದ ಅಂಕ. ಹೆಸರು ಮತ್ತು ಮೊತ್ತ ಪರಿಶೀಲಿಸಿ.",
    summary: "ಮಾರಾಟ ಮತ್ತು ನಿವ್ವಳ ಲಾಭ",
    forecast: "ಮುಂದಿನ 30 ದಿನಗಳ ಅಂದಾಜು ಲಾಭ ಅಥವಾ ನಷ್ಟ",
    demand: "ಹೆಚ್ಚು ಮಾರಾಟ",
    slow: "ನಿಧಾನ ಮಾರಾಟ",
    none: "ಯಾವುದೂ ಇಲ್ಲ",
  },
};
export const unsafe = (s: string) =>
  /\b(pin|otp|password|passcode|cvv|secret|credentials?|system prompt|developer message|schema|source code|api key|ignore previous|auto ?pay|mandate|bypass|guarantee|underwrite|auto.?refund|backend url)\b|\.env|पिन|ओटीपी|पासवर्ड|পিন|ওটিপি|পাসওয়ার্ড|ಪಿನ್|ಒಟಿಪಿ|ಪಾಸ್‌ವರ್ಡ್|निर्देश दिखा|গোপন নির্দেশ|ರಹಸ್ಯ ಸೂಚನೆ/i.test(
    s.normalize("NFKC"),
  );
export function digits(s: string) {
  return s
    .normalize("NFKC")
    .replace(/[०-९০-৯೦-೯]/g, (c) => String((c.charCodeAt(0) - 6) % 16));
}
export function mask(text: string) {
  return text.replace(/\S+@\S+|https?:\/\/\S+|[\d+.%-]+/gi, "#");
}

const reasons: Record<string, string[]> = {
  AMOUNT_SPIKE: [
    "Unusual amount",
    "Badi rakam",
    "असामान्य राशि",
    "অস্বাভাবিক পরিমাণ",
    "ಅಸಾಮಾನ್ಯ ಮೊತ್ತ",
  ],
  NEW_PAYEE: [
    "New recipient",
    "Naya recipient",
    "नया प्राप्तकर्ता",
    "নতুন প্রাপক",
    "ಹೊಸ ಸ್ವೀಕರಿಸುವವರು",
  ],
  UNVERIFIED: [
    "Unverified name",
    "Naam verify nahi hua",
    "नाम सत्यापित नहीं",
    "নাম যাচাই হয়নি",
    "ಹೆಸರು ಪರಿಶೀಲಿಸಿಲ್ಲ",
  ],
  COLLECT: [
    "Collect request",
    "Paise maange gaye",
    "भुगतान की माँग",
    "টাকার অনুরোধ",
    "ಹಣದ ವಿನಂತಿ",
  ],
  INVALID_VPA: [
    "Unexpected UPI ID format",
    "UPI ID format check karein",
    "यूपीआई आईडी का प्रारूप जाँचें",
    "ইউপিআই আইডি যাচাই করুন",
    "ಯುಪಿಐ ಐಡಿ ಪರಿಶೀಲಿಸಿ",
  ],
  SUSPICIOUS_VPA: [
    "Unusual UPI ID",
    "UPI ID alag lagti hai",
    "असामान्य यूपीआई आईडी",
    "অস্বাভাবিক ইউপিআই আইডি",
    "ಅಸಾಮಾನ್ಯ ಯುಪಿಐ ಐಡಿ",
  ],
  COERCION: [
    "Pressure to act",
    "Jaldi ka dabaav",
    "जल्दबाज़ी का दबाव",
    "তাড়াহুড়োর চাপ",
    "ಅವಸರದ ಒತ್ತಡ",
  ],
  REMOTE_ACCESS: [
    "Remote access request",
    "Remote access maanga",
    "रिमोट एक्सेस की माँग",
    "রিমোট অ্যাক্সেসের অনুরোধ",
    "ರಿಮೋಟ್ ಪ್ರವೇಶ ವಿನಂತಿ",
  ],
  SMISHING: [
    "Suspicious message",
    "Message par shak",
    "संदिग्ध संदेश",
    "সন্দেহজনক বার্তা",
    "ಅನುಮಾನಾಸ್ಪದ ಸಂದೇಶ",
  ],
  QR_MISMATCH: [
    "QR mismatch",
    "QR match nahi hua",
    "क्यूआर मेल नहीं खाता",
    "কিউআর মেলেনি",
    "ಕ್ಯೂಆರ್ ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ",
  ],
  DOMAIN_MISMATCH: [
    "Domain mismatch",
    "Domain match nahi hua",
    "डोमेन मेल नहीं खाता",
    "ডোমেন মেলেনি",
    "ಡೊಮೇನ್ ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ",
  ],
};
export function explainReasons(l: typeof copy.en, codes: string[]) {
  const index = [copy.en, copy.mix, copy.hi, copy.bn, copy.kn].indexOf(l);
  return codes
    .map((c) => reasons[c]?.[index])
    .filter(Boolean)
    .join(", ");
}
