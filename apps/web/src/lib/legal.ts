export interface Bi {
  en: string;
  hi: string;
}

export interface LegalSection {
  h: Bi;
  p: Bi[];
}
export interface LegalDoc {
  slug: string;
  title: Bi;
  intro: Bi;
  sections: LegalSection[];
}

const CONTACT = 'examgadh0@gmail.com';
const bi = (en: string, hi: string): Bi => ({ en, hi });

/** Last time the wording was reviewed. Shown on every page; change it when the text changes. */
export const LEGAL_UPDATED = '26 December 2026';

export const LEGAL: LegalDoc[] = [
  {
    slug: 'privacy',
    title: bi('Privacy Policy', 'गोपनीयता नीति'),
    intro: bi('ExamGadh helps students prepare for CGPSC, Vyapam and other competitive exams. This policy explains what we collect, why, and the choices you have. We collect only what the app needs to work.', 'ExamGadh छात्रों को CGPSC, व्यापम और अन्य प्रतियोगी परीक्षाओं की तैयारी में मदद करता है। यह नीति बताती है कि हम क्या जानकारी लेते हैं, क्यों लेते हैं और आपके पास क्या विकल्प हैं। हम केवल उतनी ही जानकारी लेते हैं जितनी ऐप चलाने के लिए ज़रूरी है।'),
    sections: [
      { h: bi('What we collect', 'हम क्या जानकारी लेते हैं'), p: [
        bi('Account: your name, e-mail address and profile picture from your Google account when you sign in with Google. We never see your Google password.', 'खाता: Google से साइन-इन करने पर आपका नाम, ई-मेल और प्रोफ़ाइल फोटो। हमें आपका Google पासवर्ड कभी नहीं दिखता।'),
        bi('Profile: the exam you are preparing for, your language, and optionally your district.', 'प्रोफ़ाइल: आप किस परीक्षा की तैयारी कर रहे हैं, आपकी भाषा और वैकल्पिक रूप से आपका ज़िला।'),
        bi('Learning activity: tests you attempt, your answers, scores, ranks, bookmarks, notes you read, battle results and doubts you ask (including any picture you attach to a doubt).', 'पढ़ाई की गतिविधि: आपके दिए टेस्ट, उत्तर, स्कोर, रैंक, बुकमार्क, पढ़े गए नोट्स, बैटल के नतीजे और आपके पूछे संदेह (संदेह के साथ जोड़ी गई फोटो सहित)।'),
        bi('Payments: when you buy a plan or a test, the payment is handled by Razorpay. We receive the order and payment status and amount. We never receive or store your card, UPI PIN or bank details.', 'भुगतान: प्लान या टेस्ट खरीदने पर भुगतान Razorpay संभालता है। हमें ऑर्डर, भुगतान की स्थिति और राशि मिलती है। आपके कार्ड, UPI पिन या बैंक की जानकारी हमें कभी नहीं मिलती और हम उसे सहेजते नहीं।'),
        bi('Device: a notification token so we can send you reminders and results, your app version and basic crash information.', 'डिवाइस: रिमाइंडर और रिज़ल्ट भेजने के लिए नोटिफिकेशन टोकन, ऐप का वर्ज़न और बुनियादी क्रैश जानकारी।'),
        bi('Help requests: what you write when you contact us through the Help Center.', 'हेल्प अनुरोध: हेल्प सेंटर से हमें संपर्क करते समय आप जो लिखते हैं।'),
      ] },
      { h: bi('How we use it', 'हम इसका उपयोग कैसे करते हैं'), p: [
        bi('To run the app: sign you in, show tests, scores, leaderboards and notes for your exam, and save your progress.', 'ऐप चलाने के लिए: साइन-इन कराना, आपकी परीक्षा के टेस्ट, स्कोर, लीडरबोर्ड और नोट्स दिखाना और आपकी प्रगति सहेजना।'),
        bi('To send notifications you can turn off: daily quiz, live tests, new tests, results and answers to your doubts and help requests.', 'नोटिफिकेशन भेजने के लिए, जिन्हें आप बंद कर सकते हैं: डेली क्विज़, लाइव टेस्ट, नए टेस्ट, रिज़ल्ट और आपके संदेह तथा हेल्प अनुरोध के जवाब।'),
        bi('To process payments, prevent fraud and keep the service secure and reliable.', 'भुगतान संसाधित करने, धोखाधड़ी रोकने और सेवा को सुरक्षित व भरोसेमंद रखने के लिए।'),
        bi('To improve questions, notes and features using anonymous, combined statistics.', 'अनाम और संयुक्त आँकड़ों से प्रश्नों, नोट्स और सुविधाओं को बेहतर बनाने के लिए।'),
        bi('We do not sell your personal data and we do not show third-party advertising.', 'हम आपकी निजी जानकारी बेचते नहीं हैं और तीसरे पक्ष के विज्ञापन नहीं दिखाते।'),
      ] },
      { h: bi('Who we share it with', 'हम किसके साथ साझा करते हैं'), p: [
        bi('Service providers that help us run ExamGadh: Amazon Web Services (hosting and storage in India), Google (sign-in and push notifications through Firebase) and Razorpay (payments). They may use the data only to provide their service to us.', 'ExamGadh चलाने में मदद करने वाले सेवा प्रदाता: Amazon Web Services (भारत में होस्टिंग और स्टोरेज), Google (साइन-इन और Firebase से पुश नोटिफिकेशन) और Razorpay (भुगतान)। वे डेटा का उपयोग केवल हमारे लिए अपनी सेवा देने में कर सकते हैं।'),
        bi('Other students see only your name and score on leaderboards, and only if you keep “show me on leaderboards” switched on in your profile.', 'अन्य छात्र लीडरबोर्ड पर केवल आपका नाम और स्कोर देखते हैं, और केवल तब जब आपने प्रोफ़ाइल में “लीडरबोर्ड पर दिखाएँ” चालू रखा हो।'),
        bi('We may disclose information if the law or a court requires it.', 'कानून या अदालत की आवश्यकता होने पर हम जानकारी बता सकते हैं।'),
      ] },
      { h: bi('Security and storage', 'सुरक्षा और भंडारण'), p: [
        bi('Data travels over encrypted connections (HTTPS) and is stored on servers in India. Access is limited to the people who need it. Screenshots are blocked inside the app to protect test content.', 'डेटा एन्क्रिप्टेड कनेक्शन (HTTPS) से जाता है और भारत के सर्वरों पर सहेजा जाता है। पहुँच केवल ज़रूरतमंद लोगों तक सीमित है। टेस्ट की सामग्री की सुरक्षा के लिए ऐप के अंदर स्क्रीनशॉट बंद हैं।'),
        bi('We keep your data while your account is active. When you delete your account we remove your profile and learning data; some payment records are kept for the period the law requires for accounting.', 'आपका खाता चालू रहने तक हम डेटा रखते हैं। खाता हटाने पर हम आपकी प्रोफ़ाइल और पढ़ाई का डेटा हटा देते हैं; कुछ भुगतान रिकॉर्ड लेखा-जोखा के लिए कानून द्वारा तय अवधि तक रखे जाते हैं।'),
      ] },
      { h: bi('Your choices and rights', 'आपके विकल्प और अधिकार'), p: [
        bi('You can edit your profile, switch notifications off in your phone settings, hide yourself from leaderboards, export your data and delete your account from Me > Account in the app. You can also write to us and we will do it for you.', 'आप प्रोफ़ाइल बदल सकते हैं, फोन की सेटिंग में नोटिफिकेशन बंद कर सकते हैं, लीडरबोर्ड से खुद को छिपा सकते हैं, अपना डेटा निकाल सकते हैं और ऐप में Me > Account से खाता हटा सकते हैं। आप हमें लिख भी सकते हैं, हम आपके लिए यह कर देंगे।'),
        bi('See also: how to delete your account and data at /delete-account.', 'यह भी देखें: खाता और डेटा हटाने का तरीका /delete-account पर।'),
      ] },
      { h: bi('Children', 'बच्चे'), p: [
        bi('ExamGadh is meant for exam aspirants. If you are under 18, please use it with the knowledge of a parent or guardian. If you believe a child gave us data without consent, write to us and we will remove it.', 'ExamGadh परीक्षा की तैयारी करने वालों के लिए है। यदि आप 18 वर्ष से कम के हैं तो कृपया माता-पिता या अभिभावक की जानकारी में इसका उपयोग करें। यदि आपको लगता है कि किसी बच्चे ने बिना सहमति के हमें जानकारी दी है तो हमें लिखें, हम उसे हटा देंगे।'),
      ] },
      { h: bi('Changes and contact', 'बदलाव और संपर्क'), p: [
        bi(`We may update this policy; the date at the top shows the latest version and we will tell you in the app about important changes. Questions or requests: ${CONTACT}.`, `हम इस नीति को अपडेट कर सकते हैं; ऊपर की तारीख नवीनतम संस्करण दिखाती है और बड़े बदलावों की सूचना हम ऐप में देंगे। प्रश्न या अनुरोध: ${CONTACT}।`),
      ] },
    ],
  },
  {
    slug: 'terms',
    title: bi('Terms & Conditions', 'नियम और शर्तें'),
    intro: bi('By creating an account or using ExamGadh you agree to these terms. Please read them; they are written to be fair and simple.', 'खाता बनाकर या ExamGadh का उपयोग करके आप इन शर्तों से सहमत होते हैं। कृपया इन्हें पढ़ें; इन्हें सरल और निष्पक्ष रखा गया है।'),
    sections: [
      { h: bi('Your account', 'आपका खाता'), p: [
        bi('You sign in with Google. You are responsible for what happens under your account. One account is for one person, and only one phone stays signed in at a time.', 'आप Google से साइन-इन करते हैं। आपके खाते से जो होता है उसकी ज़िम्मेदारी आपकी है। एक खाता एक व्यक्ति के लिए है और एक समय में एक ही फोन साइन-इन रहता है।'),
        bi('Give correct information and do not use another person’s account.', 'सही जानकारी दें और किसी और के खाते का उपयोग न करें।'),
      ] },
      { h: bi('Using the app fairly', 'ऐप का उचित उपयोग'), p: [
        bi('Do not copy, record, screenshot, share or sell our questions, notes or tests. Do not use bots, scripts or cheating tools, share live-test answers, or try to break or overload the service.', 'हमारे प्रश्नों, नोट्स या टेस्ट की नकल, रिकॉर्डिंग, स्क्रीनशॉट, साझा करना या बेचना मना है। बॉट, स्क्रिप्ट या नकल के साधनों का उपयोग, लाइव टेस्ट के उत्तर साझा करना, या सेवा को तोड़ने या ओवरलोड करने की कोशिश भी मना है।'),
        bi('Be respectful in doubts and help requests. We may suspend accounts that break these rules.', 'संदेह और हेल्प अनुरोध में सम्मानजनक रहें। इन नियमों को तोड़ने वाले खाते हम निलंबित कर सकते हैं।'),
      ] },
      { h: bi('Content and accuracy', 'सामग्री और सटीकता'), p: [
        bi('ExamGadh is an independent preparation platform. We are not a government body and are not affiliated with CGPSC, Vyapam or any exam authority. We work hard to keep questions, answers, syllabus and dates correct, but cannot guarantee they are error-free or that any score or rank predicts your result. Always confirm dates and rules on the official notification.', 'ExamGadh एक स्वतंत्र तैयारी मंच है। हम कोई सरकारी संस्था नहीं हैं और CGPSC, व्यापम या किसी परीक्षा प्राधिकरण से संबद्ध नहीं हैं। हम प्रश्न, उत्तर, पाठ्यक्रम और तारीखें सही रखने का पूरा प्रयास करते हैं, पर इनके त्रुटिरहित होने या किसी स्कोर/रैंक से आपके परिणाम का अनुमान होने की गारंटी नहीं दे सकते। तारीखें और नियम हमेशा आधिकारिक अधिसूचना से जाँचें।'),
        bi('The content belongs to ExamGadh or its licensors. You get a personal, non-transferable licence to use it for your own preparation.', 'सामग्री ExamGadh या उसके लाइसेंसदाताओं की है। आपको इसे अपनी तैयारी के लिए उपयोग करने का व्यक्तिगत, अहस्तांतरणीय लाइसेंस मिलता है।'),
      ] },
      { h: bi('Plans, tests and payments', 'प्लान, टेस्ट और भुगतान'), p: [
        bi('Some features need a paid plan, and some special tests are sold separately at the price shown. A single test you buy is yours to take; a plan does not unlock a test that is sold separately. Prices are in Indian rupees and include applicable taxes.', 'कुछ सुविधाओं के लिए पेड प्लान चाहिए और कुछ विशेष टेस्ट दिखाई गई कीमत पर अलग से बिकते हैं। आपका खरीदा हुआ टेस्ट आपके लिए खुला रहता है; प्लान से अलग बिकने वाला टेस्ट नहीं खुलता। कीमतें भारतीय रुपये में हैं और लागू कर शामिल हैं।'),
        bi('Payments are processed securely by Razorpay. Refunds are covered in our Refund Policy.', 'भुगतान Razorpay द्वारा सुरक्षित रूप से संसाधित होते हैं। रिफंड की जानकारी हमारी रिफंड नीति में है।'),
      ] },
      { h: bi('Availability and liability', 'उपलब्धता और ज़िम्मेदारी'), p: [
        bi('We try to keep ExamGadh running at all times but it may be unavailable for maintenance or reasons beyond our control. To the extent the law allows, ExamGadh is not liable for indirect losses, and our total liability for any claim is limited to the amount you paid us in the last 12 months.', 'हम ExamGadh को हर समय चालू रखने का प्रयास करते हैं, पर रखरखाव या हमारे नियंत्रण से बाहर कारणों से यह अनुपलब्ध हो सकता है। कानून की अनुमति की सीमा तक ExamGadh अप्रत्यक्ष नुकसान के लिए ज़िम्मेदार नहीं है, और किसी भी दावे के लिए हमारी कुल ज़िम्मेदारी पिछले 12 महीनों में आपके द्वारा हमें दी गई राशि तक सीमित है।'),
      ] },
      { h: bi('Ending your account', 'खाता समाप्त करना'), p: [
        bi('You can delete your account at any time from Me > Account. We may suspend or close accounts that break these terms.', 'आप किसी भी समय Me > Account से अपना खाता हटा सकते हैं। इन शर्तों को तोड़ने पर हम खाते निलंबित या बंद कर सकते हैं।'),
      ] },
      { h: bi('Law and contact', 'कानून और संपर्क'), p: [
        bi(`These terms are governed by the laws of India and the courts of Chhattisgarh. We may update them and will tell you about important changes. Questions: ${CONTACT}.`, `ये शर्तें भारत के कानूनों और छत्तीसगढ़ के न्यायालयों के अधीन हैं। हम इन्हें अपडेट कर सकते हैं और बड़े बदलावों की सूचना देंगे। प्रश्न: ${CONTACT}।`),
      ] },
    ],
  },
  {
    slug: 'refund',
    title: bi('Refund & Cancellation Policy', 'रिफंड और रद्दीकरण नीति'),
    intro: bi('ExamGadh sells digital access (plans and individual tests). This is how refunds work.', 'ExamGadh डिजिटल एक्सेस (प्लान और अलग-अलग टेस्ट) बेचता है। रिफंड इस तरह काम करते हैं।'),
    sections: [
      { h: bi('When we refund', 'हम रिफंड कब करते हैं'), p: [
        bi('If you were charged twice for the same item, or money was deducted but the plan or test was not activated and we cannot activate it, we refund the full amount.', 'यदि एक ही चीज़ के लिए दो बार पैसे कटे, या पैसे कट गए पर प्लान/टेस्ट चालू नहीं हुआ और हम उसे चालू नहीं कर पाए, तो हम पूरी राशि लौटाते हैं।'),
        bi('If a problem on our side stops you from using what you paid for for a long time, write to us and we will make it right, with an extension or a refund.', 'यदि हमारी ओर की किसी समस्या से आप भुगतान की गई सेवा लंबे समय तक उपयोग नहीं कर पाए, तो हमें लिखें; हम इसे ठीक करेंगे, अवधि बढ़ाकर या रिफंड देकर।'),
      ] },
      { h: bi('When we do not', 'हम कब नहीं करते'), p: [
        bi('Once a plan or test is activated and used, it cannot be refunded because digital content cannot be returned. Please check the details before you pay.', 'एक बार प्लान या टेस्ट चालू होकर उपयोग हो जाए तो रिफंड नहीं होता, क्योंकि डिजिटल सामग्री लौटाई नहीं जा सकती। भुगतान से पहले विवरण जाँच लें।'),
      ] },
      { h: bi('How to ask', 'कैसे माँगें'), p: [
        bi(`Open Me > Help Center in the app and send a request with the payment ID, or e-mail ${CONTACT}. We reply within 2 working days. Approved refunds go back to the original payment method in 5–7 working days.`, `ऐप में Me > Help Center खोलकर पेमेंट ID के साथ अनुरोध भेजें, या ${CONTACT} पर ई-मेल करें। हम 2 कार्य-दिवस में जवाब देते हैं। स्वीकृत रिफंड 5–7 कार्य-दिवस में मूल भुगतान माध्यम में लौट जाते हैं।`),
        bi('Plans do not renew automatically. You are only charged when you choose to buy.', 'प्लान अपने-आप रिन्यू नहीं होते। पैसे केवल तभी कटते हैं जब आप खरीदना चुनते हैं।'),
      ] },
    ],
  },
  {
    slug: 'disclaimer',
    title: bi('Disclaimer', 'अस्वीकरण'),
    intro: bi('Please read this before relying on any content in ExamGadh.', 'ExamGadh की किसी भी सामग्री पर भरोसा करने से पहले कृपया इसे पढ़ें।'),
    sections: [
      { h: bi('Independent platform', 'स्वतंत्र मंच'), p: [
        bi('ExamGadh is a private study platform. It is not run by, endorsed by or connected with the Chhattisgarh Public Service Commission (CGPSC), the Chhattisgarh Professional Examination Board (Vyapam) or any government body. Names of exams are used only to say which exam the content is for.', 'ExamGadh एक निजी अध्ययन मंच है। इसे छत्तीसगढ़ लोक सेवा आयोग (CGPSC), छत्तीसगढ़ व्यावसायिक परीक्षा मंडल (व्यापम) या किसी सरकारी संस्था द्वारा संचालित, समर्थित या उनसे जुड़ा हुआ नहीं माना जाए। परीक्षाओं के नाम केवल यह बताने के लिए हैं कि सामग्री किस परीक्षा के लिए है।'),
      ] },
      { h: bi('Accuracy', 'सटीकता'), p: [
        bi('Mock tests, notes, current affairs, syllabus and previous papers are for practice. We check them carefully but mistakes can happen. Verify exam dates, syllabus and rules with the official notification. Scores and ranks in the app do not guarantee success in the real exam.', 'मॉक टेस्ट, नोट्स, करंट अफेयर्स, पाठ्यक्रम और पिछले वर्षों के पेपर अभ्यास के लिए हैं। हम इन्हें ध्यान से जाँचते हैं पर गलतियाँ हो सकती हैं। परीक्षा की तारीखें, पाठ्यक्रम और नियम आधिकारिक अधिसूचना से जाँचें। ऐप के स्कोर और रैंक असली परीक्षा में सफलता की गारंटी नहीं हैं।'),
        bi(`Found a mistake? Tell us from the question’s Report option or at ${CONTACT} and we will correct it.`, `कोई गलती मिली? प्रश्न के Report विकल्प से या ${CONTACT} पर बताएँ, हम सुधार देंगे।`),
      ] },
    ],
  },
];

export const legalDoc = (slug: string) => LEGAL.find((d) => d.slug === slug);
