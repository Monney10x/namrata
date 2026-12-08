import type { UiLang } from "@/components/live-translator";

export interface SiteCopy {
  nav: { href: string; label: string }[];
  ribbon: string[];
  hero: {
    badge: string;
    titleTop: string;
    titleItalic: string;
    titleBottom: string;
    descPrefix: string;
    descMiddle: string;
    descHighlight: string;
    descSuffix: string;
    ctaPlans: string;
    ctaCall: string;
    ctaVoice: string;
    hoursBadgeTop: string;
    hoursBadgeBottom: string;
    pillPeaceful: string;
    pillZones: string;
  };
  facilities: {
    eyebrow: string;
    titleItalic: string;
    titleRest: string;
    checkAvail: string;
    items: {
      title: string;
      detail: string;
      actionLabel: string;
      href: string;
    }[];
  };
  director: {
    eyebrow: string;
    titlePrefix: string;
    titleItalic: string;
    role: string;
    name: string;
    subtitle: string;
    bio: string;
  };
  about: {
    eyebrow: string;
    titlePrefix: string;
    titleItalic: string;
    body: string;
    tags: string[];
    metrics: { value: string; label: string }[];
    cta: string;
  };
  essentials: {
    eyebrow: string;
    titleItalic: string;
    titleBottom: string;
    items: { stat: string; label: string }[];
  };
  spaces: {
    eyebrow: string;
    titlePrefix: string;
    titleItalic: string;
    viewPoster: string;
    items: { tags: string[]; title: string; caption: string }[];
    posterCaption: string;
  };
  routine: {
    eyebrow: string;
    titleStart: string;
    titleItalic: string;
    titleEnd: string;
    scheduleTitle: string;
    scheduleSub: string;
    schedule: { time: string; title: string; desc: string }[];
    rulesTitle: string;
    rulesSub: string;
    rules: { tag: string; title: string; desc: string }[];
  };
  plans: {
    eyebrow: string;
    titlePrefix: string;
    titleItalic: string;
    askFee: string;
    items: {
      id: string;
      name: string;
      badge: string;
      headline: string;
      sub: string;
      highlighted: boolean;
      cta: string;
      features: string[];
    }[];
    footnote: string;
  };
  contact: {
    eyebrow: string;
    titleStart: string;
    titleItalic: string;
    titleEnd: string;
    desc: string;
    hoursLine: string;
    examsLine: string;
    whatsappBtn: string;
    mapsBtn: string;
    instaBtn: string;
    voiceHelpBtn: string;
    formName: string;
    formNamePh: string;
    formPhone: string;
    formPhonePh: string;
    formCourse: string;
    courses: string[];
    formPlan: string;
    formNote: string;
    formNotePh: string;
    submitBtn: string;
    savedTitle: string;
    savedDesc: string;
    sendWa: string;
    errName: string;
    errPhone: string;
  };
  faq: {
    eyebrow: string;
    titlePrefix: string;
    titleItalic: string;
    items: { q: string; a: string }[];
  };
  footer: {
    headingStart: string;
    headingItalic: string;
    headingEnd: string;
    callBtn: string;
    blurb: string;
    navTitle: string;
    contactTitle: string;
    hoursDaily: string;
    quickTitle: string;
    quickDesc: string;
    quickWa: string;
    rights: string;
    motto: string;
  };
  topbar: {
    whatsapp: string;
    call: string;
    translateShort: string;
    loaderLabel: string;
  };
  notice: {
    label: string;
    defaultText: string;
    dismissLabel: string;
  };
}

export const SITE_COPY: Record<UiLang, SiteCopy> = {
  en: {
    nav: [
      { href: "#home", label: "Home" },
      { href: "#facilities", label: "Facilities" },
      { href: "#about", label: "About" },
      { href: "#spaces", label: "Spaces" },
      { href: "#plans", label: "Plans" },
      { href: "#contact", label: "Contact" },
    ],
    ribbon: [
      "High Speed WiFi",
      "CCTV Security",
      "AC & Non AC Rows",
      "Private Desk Lamps",
      "6 AM to 11 PM Open",
      "Peaceful Study Hall",
    ],
    hero: {
      badge: "Admission Open in Jamui",
      titleTop: "A Peaceful",
      titleItalic: "Study Hall",
      titleBottom: "Built for Serious Focus",
      descPrefix: "Near MBS Mall Jhajha Bus Stand Jamui",
      descMiddle: " step into quiet private desks with bright lamp lighting high speed WiFi 24/7 CCTV safety and comfortable ",
      descHighlight: "AC & Non AC",
      descSuffix: " seating",
      ctaPlans: "Explore Seat Plans",
      ctaCall: "Call",
      ctaVoice: "Voice Translate",
      hoursBadgeTop: "6 AM to 11 PM",
      hoursBadgeBottom: "Open Daily",
      pillPeaceful: "Peaceful Environment",
      pillZones: "AC & Non AC Rows",
    },
    facilities: {
      eyebrow: "Facilities",
      titleItalic: "Facilities",
      titleRest: "We Provide",
      checkAvail: "Check Availability",
      items: [
        {
          title: "High Speed WiFi",
          detail: "Stable broadband across every row for online classes mock tests and PDF notes",
          actionLabel: "Check desk speed",
          href: "#contact",
        },
        {
          title: "CCTV & Discipline",
          detail: "Round the clock camera coverage and a calm hall where students study without disturbance",
          actionLabel: "Read house rules",
          href: "#routine",
        },
        {
          title: "AC & Non AC Rows",
          detail: "Choose air conditioned comfort or airy non AC seating with bright individual lamps",
          actionLabel: "Explore seat plans",
          href: "#plans",
        },
      ],
    },
    director: {
      eyebrow: "Our Leadership",
      titlePrefix: "Meet Our",
      titleItalic: "Director",
      role: "Director – Namrata Study Library",
      name: "Niraj Kumar",
      subtitle: "Law Student | Aspiring Legal Professional",
      bio: "Guiding a focused, disciplined, and peaceful study environment at Namrata Study Library for every board and competitive exam aspirant in Jamui.",
    },
    about: {
      eyebrow: "About the Hall",
      titlePrefix: "Why",
      titleItalic: "Namrata Study Library?",
      body: "Located near MBS Mall at Jhajha Bus Stand in Jamui Namrata Study Library was created for giving board and competitive exam students a calm disciplined desk from early morning to late night Sit for ten minutes at the front desk first and keep your seat only when the hall feels right",
      tags: ["UPSC / BPSC", "Board Exams", "SSC & Railway", "WiFi & CCTV"],
      metrics: [
        { value: "6 to 11", label: "AM to PM Daily Hours" },
        { value: "2 Zones", label: "AC & Non AC Rows" },
        { value: "10 Min", label: "Free Trial Sit In" },
      ],
      cta: "Visit Front Desk",
    },
    essentials: {
      eyebrow: "Inside Every Row",
      titleItalic: "Exploring What Powers",
      titleBottom: "Long Study Hours",
      items: [
        { stat: "Fast", label: "Hall WiFi" },
        { stat: "24/7", label: "CCTV Watch" },
        { stat: "2 Zones", label: "AC & Non AC" },
        { stat: "Bright", label: "Desk Light" },
        { stat: "Clean", label: "RO Water" },
        { stat: "Zero", label: "Hall Noise" },
      ],
    },
    spaces: {
      eyebrow: "Look Inside",
      titlePrefix: "Our",
      titleItalic: "Study Spaces",
      viewPoster: "View Admission Poster",
      items: [
        {
          tags: ["Quiet Row", "Individual Carrels", "Bright Lights"],
          title: "Main Reading Hall Individual Study Cubicles",
          caption: "Main study hall with dedicated partitions and comfortable seating",
        },
        {
          tags: ["Front Desk", "Admission", "Seat Check"],
          title: "Reception Desk Admission & Seat Allocation",
          caption: "Front desk reception near MBS Mall Jhajha Bus Stand Jamui",
        },
        {
          tags: ["Private Desk", "Study Lamp", "Power Socket"],
          title: "Dedicated Carrel Personal Lamp & Privacy Divider",
          caption: "Wide desk space with focused lamp lighting for long revision sessions",
        },
        {
          tags: ["Evening Shift", "Air Conditioned", "Calm Zone"],
          title: "Evening & Late Study Zone Calm Atmosphere",
          caption: "Clean evening aisles open until 11 PM for late night preparation",
        },
      ],
      posterCaption: "Official Admission Notice Study Focus Discipline",
    },
    routine: {
      eyebrow: "Discipline & Timings",
      titleStart: "Daily",
      titleItalic: "Routine & Library",
      titleEnd: "Rules",
      scheduleTitle: "Daily Hall Schedule",
      scheduleSub: "Open 6:00 AM to 11:00 PM every day",
      schedule: [
        { time: "6:00 AM", title: "Doors Open & Hall Prep", desc: "Lights on fresh water filled and desks wiped clean before early morning students arrive" },
        { time: "8:00 AM", title: "Morning Focus Shift", desc: "School board and competitive exam students settle into quiet uninterrupted study" },
        { time: "2:00 PM", title: "Afternoon Deep Work", desc: "Calm afternoon hours suited for full mock tests answer writing and revision" },
        { time: "11:00 PM", title: "Closing Bell", desc: "Last desk lights turn off at 11 PM so the hall rests ready for 6 AM the next day" },
      ],
      rulesTitle: "House Rules",
      rulesSub: "Simple habits that keep every row quiet",
      rules: [
        { tag: "Seat Policy", title: "One Student One Desk", desc: "Monthly desks are never double booked and your books and spot stay reserved for you" },
        { tag: "Audio Discipline", title: "Phones Stay Silent", desc: "Voice calls happen outside the reading zone and inside only pages turn quietly" },
        { tag: "Cleanliness", title: "No Food at the Desk", desc: "Clean drinking water is available near the front desk so desks stay neat for study" },
        { tag: "Movement", title: "Calm Entry & Exit", desc: "Walk softly along the aisle during breaks so fellow students keep their focus" },
      ],
    },
    plans: {
      eyebrow: "Seat Options",
      titlePrefix: "Flexible",
      titleItalic: "Study Plans",
      askFee: "Ask Fee at Desk",
      items: [
        {
          id: "day",
          name: "Day Pass",
          badge: "Walk In",
          headline: "1 Day",
          sub: "Flexible Desk",
          highlighted: false,
          cta: "Enquire for Day Seat",
          features: [
            "Full day reading hall access",
            "High speed WiFi included",
            "Individual desk lighting & plug",
            "Clean RO drinking water",
            "Quote shared directly at desk",
          ],
        },
        {
          id: "month",
          name: "Monthly Seat",
          badge: "Most Popular",
          headline: "30 Days",
          sub: "Reserved Carrel",
          highlighted: true,
          cta: "Reserve Monthly Seat",
          features: [
            "Dedicated fixed personal desk",
            "Choice of AC or Non AC row",
            "6 AM to 11 PM hall access",
            "Keep study books neatly on desk",
            "Best monthly value at front desk",
          ],
        },
        {
          id: "season",
          name: "Exam Season",
          badge: "Long Term",
          headline: "90 Days",
          sub: "Exam Cycle",
          highlighted: false,
          cta: "Reserve Exam Seat",
          features: [
            "Priority quiet row placement",
            "Unbroken 3 month seat hold",
            "Full WiFi & 24/7 CCTV watch",
            "Ideal for UPSC BPSC & SSC",
            "Discounted quarterly desk rate",
          ],
        },
      ],
      footnote: "Exact seat fees depend on AC or Non AC row and are shared transparently at the front desk or on WhatsApp",
    },
    contact: {
      eyebrow: "Visit or Enquire",
      titleStart: "Let’s Reserve",
      titleItalic: "Your Study",
      titleEnd: "Seat Today",
      desc: "Walk in for a free 10 minute trial sit in or call ahead and we will keep a desk ready for you to inspect",
      hoursLine: "6:00 AM to 11:00 PM Open All Week",
      examsLine: "Boards School & Competitive Exams",
      whatsappBtn: "WhatsApp Us",
      mapsBtn: "Google Maps",
      instaBtn: "Instagram",
      voiceHelpBtn: "Live Voice Help",
      formName: "Your Name *",
      formNamePh: "Rahul Kumar",
      formPhone: "Mobile Number *",
      formPhonePh: "10 digit number",
      formCourse: "Preparing For *",
      courses: [
        "Competitive exams (UPSC BPSC SSC)",
        "Board exams (10th & 12th)",
        "Railway Police & Banking",
        "College & Self Study",
      ],
      formPlan: "Seat Plan *",
      formNote: "Preferred Row or Question",
      formNotePh: "Mention AC or Non AC preference or when you plan to visit",
      submitBtn: "Submit Seat Enquiry",
      savedTitle: "Seat note saved for",
      savedDesc: "Show this at the desk when you walk in or send it directly on WhatsApp",
      sendWa: "Send on WhatsApp",
      errName: "Please enter your full name so we can reserve a seat preview for you",
      errPhone: "Please enter a valid 10 digit Indian mobile number",
    },
    faq: {
      eyebrow: "FAQs",
      titlePrefix: "Questions?",
      titleItalic: "Look here",
      items: [
        {
          q: "Can I visit and try a desk before taking admission?",
          a: "Yes walk in near MBS Mall Jhajha Bus Stand and sit at an open desk for ten minutes first Take a seat only if the lighting chair and silence feel right for your study",
        },
        {
          q: "Do you offer both AC and Non AC seating rows?",
          a: "Yes both AC and ventilated Non AC rows are open daily You can pick whichever row fits your comfort and budget when confirming your shift at the front desk",
        },
        {
          q: "What are the daily opening and closing timings?",
          a: "Namrata Study Library opens at 6:00 AM every morning and stays open until 11:00 PM at night giving early risers and late evening learners full flexibility",
        },
        {
          q: "Are WiFi CCTV and power sockets available at the desk?",
          a: "Every study zone is covered by high speed hall WiFi and CCTV cameras and study carrels are equipped with bright lighting and charging access for laptops or tablets",
        },
        {
          q: "How are monthly seat fees decided?",
          a: "Fees depend on whether you select an AC or Non AC row and your chosen shift duration Call or WhatsApp us or visit the front desk for exact current seat rates",
        },
      ],
    },
    footer: {
      headingStart: "Let’s",
      headingItalic: "Connect",
      headingEnd: "there",
      callBtn: "Call for Admission",
      blurb: "Quiet private desks bright lighting WiFi CCTV and AC & Non AC comfort in the heart of Jamui",
      navTitle: "Navigation",
      contactTitle: "Contact",
      hoursDaily: "6:00 AM to 11:00 PM Daily",
      quickTitle: "Quick Visit",
      quickDesc: "Message us on WhatsApp before visiting to check AC or Non AC seat availability",
      quickWa: "Message on WhatsApp",
      rights: "Namrata Study Library Jamui All Rights Reserved",
      motto: "Study Focus Discipline",
    },
    topbar: {
      whatsapp: "WhatsApp",
      call: "Call",
      translateShort: "Voice",
      loaderLabel: "Loading",
    },
    notice: {
      label: "Notice",
      defaultText: "Admission Open · AC & Non-AC Seats Available · Free 10-Min Trial Visit Daily",
      dismissLabel: "Dismiss notice",
    },
  },
  hi: {
    nav: [
      { href: "#home", label: "होम" },
      { href: "#facilities", label: "सुविधाएं" },
      { href: "#about", label: "परिचय" },
      { href: "#spaces", label: "स्टडी हॉल" },
      { href: "#plans", label: "प्लान्स" },
      { href: "#contact", label: "संपर्क" },
    ],
    ribbon: [
      "तेज़ वाईफाई",
      "सीसीटीवी सुरक्षा",
      "AC और Non AC सीटें",
      "अलग डेस्क लैंप",
      "सुबह 6 से रात 11 बजे",
      "शांत पढ़ाई का माहौल",
    ],
    hero: {
      badge: "जमुई में प्रवेश शुरू",
      titleTop: "एक शांत",
      titleItalic: "स्टडी हॉल",
      titleBottom: "गंभीर पढ़ाई के लिए",
      descPrefix: "एमबीएस मॉल झाझा बस स्टैंड जमुई के पास",
      descMiddle: " शांत निजी डेस्क तेज डेस्क लाइट हाई स्पीड वाईफाई 24/7 सीसीटीवी सुरक्षा और आरामदायक ",
      descHighlight: "AC और Non AC",
      descSuffix: " सीटिंग का अनुभव करें",
      ctaPlans: "सीट प्लान देखें",
      ctaCall: "कॉल करें",
      ctaVoice: "आवाज़ अनुवाद",
      hoursBadgeTop: "सुबह 6 से रात 11",
      hoursBadgeBottom: "प्रतिदिन खुला",
      pillPeaceful: "शांत वातावरण",
      pillZones: "AC और Non AC ज़ोन",
    },
    facilities: {
      eyebrow: "सुविधाएं",
      titleItalic: "हमारी प्रमुख",
      titleRest: "सुविधाएं",
      checkAvail: "सीट उपलब्धता देखें",
      items: [
        {
          title: "हाई स्पीड वाईफाई",
          detail: "ऑनलाइन क्लास मॉक टेस्ट और PDF नोट्स के लिए हर कतार में स्थिर ब्रॉडबैंड इंटरनेट",
          actionLabel: "डेस्क स्पीड पूछें",
          href: "#contact",
        },
        {
          title: "सीसीटीवी और अनुशासन",
          detail: "24 घंटे कैमरा निगरानी और शांत माहौल ताकि छात्र बिना किसी शोर के पढ़ाई कर सकें",
          actionLabel: "हॉल नियम पढ़ें",
          href: "#routine",
        },
        {
          title: "AC और Non AC कतारें",
          detail: "अपनी पसंद के अनुसार वातानुकूलित या हवादार Non AC सीट और निजी लैंप चुनें",
          actionLabel: "सीट प्लान देखें",
          href: "#plans",
        },
      ],
    },
    director: {
      eyebrow: "हमारा नेतृत्व",
      titlePrefix: "हमारे",
      titleItalic: "निदेशक से मिलें",
      role: "निदेशक – नम्रता स्टडी लाइब्रेरी",
      name: "नीरज कुमार",
      subtitle: "लॉ स्टूडेंट | भावी विधिक पेशेवर",
      bio: "जमुई में बोर्ड और प्रतियोगी परीक्षाओं की तैयारी करने वाले हर छात्र के लिए शांत, अनुशासित और एकाग्र अध्ययन का माहौल बनाने के लिए समर्पित।",
    },
    about: {
      eyebrow: "लाइब्रेरी परिचय",
      titlePrefix: "क्यों चुनें",
      titleItalic: "नम्रता स्टडी लाइब्रेरी?",
      body: "जमुई के झाझा बस स्टैंड स्थित एमबीएस मॉल के पास नम्रता स्टडी लाइब्रेरी को बोर्ड और प्रतियोगी परीक्षाओं की तैयारी करने वाले छात्रों के लिए बनाया गया है पहले दस मिनट डेस्क पर बैठकर माहौल जांचें और पसंद आने पर ही सीट पक्की करें",
      tags: ["UPSC / BPSC", "बोर्ड परीक्षा", "SSC और रेलवे", "वाईफाई और CCTV"],
      metrics: [
        { value: "6 से 11", label: "सुबह से रात समय" },
        { value: "2 ज़ोन", label: "AC और Non AC" },
        { value: "10 मिनट", label: "फ्री ट्रायल सिटिंग" },
      ],
      cta: "रिसेप्शन पर मिलें",
    },
    essentials: {
      eyebrow: "हर कतार में शामिल",
      titleItalic: "लगातार लंबी पढ़ाई",
      titleBottom: "के लिए जरूरी सुविधाएं",
      items: [
        { stat: "तेज़", label: "हॉल वाईफाई" },
        { stat: "24/7", label: "CCTV निगरानी" },
        { stat: "2 ज़ोन", label: "AC और Non AC" },
        { stat: "उजाला", label: "निजी डेस्क लाइट" },
        { stat: "शुद्ध", label: "RO पानी" },
        { stat: "शून्य", label: "हॉल शोर" },
      ],
    },
    spaces: {
      eyebrow: "अंदर की झलक",
      titlePrefix: "हमारा",
      titleItalic: "स्टडी स्पेस",
      viewPoster: "प्रवेश पोस्टर देखें",
      items: [
        {
          tags: ["शांत कतार", "निजी केबिन", "तेज़ रोशनी"],
          title: "मुख्य रीडिंग हॉल और निजी स्टडी केबिन",
          caption: "अलग पार्टीशन और आरामदायक कुर्सी के साथ मुख्य अध्ययन कक्ष",
        },
        {
          tags: ["फ्रंट डेस्क", "एडमिशन", "सीट चयन"],
          title: "रिसेप्शन डेस्क प्रवेश और सीट आवंटन",
          caption: "एमबीएस मॉल झाझा बस स्टैंड जमुई के पास फ्रंट डेस्क",
        },
        {
          tags: ["प्राइवेट डेस्क", "स्टडी लैंप", "चार्जिंग पॉइंट"],
          title: "पर्सनल लैंप और प्राइवेसी डिवाइडर डेस्क",
          caption: "लंबे रिवीजन और लैपटॉप पढ़ाई के लिए चौड़ा निजी डेस्क",
        },
        {
          tags: ["शाम की शिफ्ट", "एयर कंडीशन", "शांत ज़ोन"],
          title: "शाम और देर रात पढ़ाई का शांत माहौल",
          caption: "रात 11 बजे तक खुली साफ सुथरी और सुरक्षित कतारें",
        },
      ],
      posterCaption: "आधिकारिक प्रवेश सूचना पढ़ाई एकाग्रता अनुशासन",
    },
    routine: {
      eyebrow: "अनुशासन और समय",
      titleStart: "दैनिक",
      titleItalic: "समय सारिणी और",
      titleEnd: "नियम",
      scheduleTitle: "दैनिक हॉल समय",
      scheduleSub: "प्रतिदिन सुबह 6:00 से रात 11:00 बजे तक खुला",
      schedule: [
        { time: "6:00 AM", title: "हॉल खुलना और सफाई", desc: "सुबह छात्रों के आने से पहले सभी डेस्क साफ और ताज़ा RO पानी तैयार" },
        { time: "8:00 AM", title: "सुबह की मुख्य शिफ्ट", desc: "स्कूल बोर्ड और प्रतियोगी परीक्षा के छात्र शांत पढ़ाई में जुटते हैं" },
        { time: "2:00 PM", title: "दोपहर गहन अध्ययन", desc: "मॉक टेस्ट उत्तर लेखन और रिवीजन के लिए शांत दोपहर का समय" },
        { time: "11:00 PM", title: "हॉल बंद समय", desc: "रात 11 बजे डेस्क बंद होकर अगले दिन सुबह 6 बजे के लिए तैयार होते हैं" },
      ],
      rulesTitle: "लाइब्रेरी नियम",
      rulesSub: "सरल आदतें जो हर कतार को शांत रखती हैं",
      rules: [
        { tag: "सीट नीति", title: "एक छात्र एक डेस्क", desc: "मासिक सीट कभी डबल बुक नहीं होती और आपकी जगह सुरक्षित रहती है" },
        { tag: "ध्वनि नियम", title: "फोन साइलेंट रखें", desc: "कॉल रीडिंग हॉल के बाहर करें ताकि अंदर केवल पन्ने पलटने की आवाज़ रहे" },
        { tag: "स्वच्छता", title: "डेस्क पर भोजन नहीं", desc: "डेस्क साफ रखने के लिए फ्रंट डेस्क के पास शुद्ध पीने का पानी उपलब्ध है" },
        { tag: "आवाजाही", title: "शांत प्रवेश और निकास", desc: "ब्रेक के दौरान गलियारे में धीरे चलें ताकि साथियों की एकाग्रता बनी रहे" },
      ],
    },
    plans: {
      eyebrow: "सीट विकल्प",
      titlePrefix: "सुविधाजनक",
      titleItalic: "स्टडी प्लान्स",
      askFee: "डेस्क पर शुल्क पूछें",
      items: [
        {
          id: "day",
          name: "डे पास",
          badge: "वॉक इन",
          headline: "1 दिन",
          sub: "लचीला डेस्क",
          highlighted: false,
          cta: "डे सीट की जानकारी लें",
          features: [
            "पूरे दिन रीडिंग हॉल एक्सेस",
            "हाई स्पीड वाईफाई शामिल",
            "निजी डेस्क लाइट और प्लग",
            "शुद्ध RO पीने का पानी",
            "डेस्क पर सीधे शुल्क जानकारी",
          ],
        },
        {
          id: "month",
          name: "मासिक सीट",
          badge: "सबसे लोकप्रिय",
          headline: "30 दिन",
          sub: "आरक्षित केबिन",
          highlighted: true,
          cta: "मासिक सीट बुक करें",
          features: [
            "स्थायी निजी फिक्स्ड डेस्क",
            "AC या Non AC चुनने का विकल्प",
            "सुबह 6 से रात 11 बजे तक प्रवेश",
            "किताबें डेस्क पर सुरक्षित रखें",
            "फ्रंट डेस्क पर सबसे बेहतर मासिक प्लान",
          ],
        },
        {
          id: "season",
          name: "परीक्षा सत्र",
          badge: "दीर्घकालिक",
          headline: "90 दिन",
          sub: "एग्जाम साइकिल",
          highlighted: false,
          cta: "एग्जाम सीट बुक करें",
          features: [
            "शांत कतार में प्राथमिकता सीट",
            "लगातार 3 महीने सीट आरक्षित",
            "फुल वाईफाई और 24/7 CCTV सुरक्षा",
            "UPSC BPSC और SSC के लिए श्रेष्ठ",
            "तिमाही प्लान पर विशेष छूट",
          ],
        },
      ],
      footnote: "सटीक शुल्क AC या Non AC कतार और शिफ्ट पर निर्भर करता है जिसे फ्रंट डेस्क या व्हाट्सएप पर बताया जाता है",
    },
    contact: {
      eyebrow: "आएं या संपर्क करें",
      titleStart: "आज ही अपनी",
      titleItalic: "स्टडी सीट",
      titleEnd: "आरक्षित करें",
      desc: "10 मिनट के मुफ्त ट्रायल के लिए सीधे आएं या पहले कॉल करें हम आपके देखने के लिए डेस्क तैयार रखेंगे",
      hoursLine: "सुबह 6:00 से रात 11:00 बजे पूरे सप्ताह खुला",
      examsLine: "बोर्ड स्कूल और प्रतियोगी परीक्षाएं",
      whatsappBtn: "व्हाट्सएप करें",
      mapsBtn: "गूगल मैप्स",
      instaBtn: "इंस्टाग्राम",
      voiceHelpBtn: "आवाज़ अनुवाद सहायता",
      formName: "आपका नाम *",
      formNamePh: "राहुल कुमार",
      formPhone: "मोबाइल नंबर *",
      formPhonePh: "10 अंकों का नंबर",
      formCourse: "तैयारी का विषय *",
      courses: [
        "प्रतियोगी परीक्षा (UPSC BPSC SSC)",
        "बोर्ड परीक्षा (10वीं और 12वीं)",
        "रेलवे पुलिस और बैंकिंग",
        "कॉलेज और सेल्फ स्टडी",
      ],
      formPlan: "सीट प्लान *",
      formNote: "पसंदीदा कतार या प्रश्न",
      formNotePh: "AC या Non AC पसंद या आने का समय लिखें",
      submitBtn: "सीट पूछताछ भेजें",
      savedTitle: "सीट नोट सुरक्षित हो गया",
      savedDesc: "आने पर यह रिसेप्शन पर दिखाएं या सीधे व्हाट्सएप पर भेजें",
      sendWa: "व्हाट्सएप पर भेजें",
      errName: "कृपया अपना पूरा नाम लिखें ताकि हम सीट प्रीव्यू रख सकें",
      errPhone: "कृपया सही 10 अंकों का भारतीय मोबाइल नंबर डालें",
    },
    faq: {
      eyebrow: "सामान्य प्रश्न",
      titlePrefix: "सवाल हैं?",
      titleItalic: "यहाँ देखें",
      items: [
        {
          q: "क्या मैं एडमिशन लेने से पहले सीट पर बैठकर देख सकता हूँ?",
          a: "जी हाँ एमबीएस मॉल झाझा बस स्टैंड के पास आकर पहले 10 मिनट खाली डेस्क पर बैठकर देख लें रोशनी कुर्सी और शांति पसंद आने पर ही एडमिशन लें",
        },
        {
          q: "क्या यहाँ AC और Non AC दोनों तरह की सीटें उपलब्ध हैं?",
          a: "जी हाँ दोनों AC और हवादार Non AC कतारें प्रतिदिन खुली रहती हैं आप फ्रंट डेस्क पर अपनी सुविधा और बजट के अनुसार सीट चुन सकते हैं",
        },
        {
          q: "लाइब्रेरी खुलने और बंद होने का समय क्या है?",
          a: "नम्रता स्टडी लाइब्रेरी हर सुबह 6:00 बजे खुलती है और रात 11:00 बजे तक खुली रहती है",
        },
        {
          q: "क्या डेस्क पर वाईफाई CCTV और चार्जिंग सुविधा मिलती है?",
          a: "हर स्टडी ज़ोन हाई स्पीड वाईफाई और CCTV से जुड़ा है और हर केबिन में डेस्क लाइट व लैपटॉप मोबाइल चार्जिंग सॉकेट मौजूद है",
        },
        {
          q: "मासिक सीट शुल्क कैसे तय होता है?",
          a: "शुल्क AC या Non AC कतार और आपकी शिफ्ट पर निर्भर करता है सटीक दर जानने के लिए कॉल व्हाट्सएप या फ्रंट डेस्क पर संपर्क करें",
        },
      ],
    },
    footer: {
      headingStart: "आइए",
      headingItalic: "जुड़ें",
      headingEnd: "हमसे",
      callBtn: "एडमिशन के लिए कॉल करें",
      blurb: "जमुई के बीचोबीच शांत निजी डेस्क तेज रोशनी वाईफाई CCTV और AC व Non AC की सुविधा",
      navTitle: "नेविगेशन",
      contactTitle: "संपर्क",
      hoursDaily: "सुबह 6:00 से रात 11:00 प्रतिदिन",
      quickTitle: "त्वरित विज़िट",
      quickDesc: "आने से पहले AC या Non AC सीट की उपलब्धता जानने के लिए व्हाट्सएप पर संदेश भेजें",
      quickWa: "व्हाट्सएप पर संदेश भेजें",
      rights: "नम्रता स्टडी लाइब्रेरी जमुई सर्वाधिकार सुरक्षित",
      motto: "अध्ययन एकाग्रता अनुशासन",
    },
    topbar: {
      whatsapp: "व्हाट्सएप",
      call: "कॉल",
      translateShort: "अनुवाद",
      loaderLabel: "लोडिंग",
    },
    notice: {
      label: "सूचना",
      defaultText: "एडमिशन शुरू · AC व Non-AC सीट उपलब्ध · प्रतिदिन 10 मिनट का फ्री ट्रायल",
      dismissLabel: "सूचना बंद करें",
    },
  },
};
