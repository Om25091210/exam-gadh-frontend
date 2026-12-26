'use client';
import { useI18n } from '@eg/i18n';
import { Suspense } from 'react';
import { LegalShell } from './legal-view';

const MAIL = 'examgadh0@gmail.com';

function Body() {
  const { b } = useI18n();
  const steps = [
    b('Open the ExamGadh app and go to the Me tab.', 'ExamGadh ऐप खोलें और Me टैब में जाएँ।'),
    b('Tap Account, then Delete account, and confirm.', 'Account दबाएँ, फिर Delete account और पुष्टि करें।'),
    b('Your profile, progress, bookmarks and doubts are removed.', 'आपकी प्रोफ़ाइल, प्रगति, बुकमार्क और संदेह हटा दिए जाते हैं।'),
  ];
  return (
    <LegalShell title={b('Delete your account', 'अपना खाता हटाएँ')} intro={b('You can delete your ExamGadh account and its data yourself, or ask us to do it.', 'आप अपना ExamGadh खाता और उसका डेटा खुद हटा सकते हैं, या हमसे हटवा सकते हैं।')} active="delete">
      <section className="rounded-3xl bg-white p-5 shadow-card">
        <h2 className="text-xl font-extrabold">{b('In the app (fastest)', 'ऐप में (सबसे तेज़)')}</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-6 text-ink-700">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      </section>
      <section className="rounded-3xl bg-white p-5 shadow-card">
        <h2 className="text-xl font-extrabold">{b('Cannot open the app?', 'ऐप नहीं खुल रहा?')}</h2>
        <p className="mt-2 text-ink-700">{b(`E-mail ${MAIL} from the Google address you used to sign in, with the subject “Delete my account”. We delete the account within 7 days and confirm by e-mail.`, `जिस Google पते से साइन-इन किया था उससे ${MAIL} पर “Delete my account” विषय के साथ ई-मेल करें। हम 7 दिन में खाता हटाकर ई-मेल से पुष्टि करेंगे।`)}</p>
      </section>
      <section className="rounded-3xl bg-white p-5 shadow-card">
        <h2 className="text-xl font-extrabold">{b('What is deleted and what is kept', 'क्या हटता है और क्या रखा जाता है')}</h2>
        <p className="mt-2 text-ink-700">{b('Deleted: your profile, learning activity, bookmarks, doubts and notification token. Kept for the period the law requires: payment and invoice records, with your name and learning data detached where possible.', 'हटता है: आपकी प्रोफ़ाइल, पढ़ाई की गतिविधि, बुकमार्क, संदेह और नोटिफिकेशन टोकन। कानून द्वारा तय अवधि तक रखे जाते हैं: भुगतान और बिल के रिकॉर्ड, जहाँ संभव हो आपके नाम और पढ़ाई के डेटा से अलग करके।')}</p>
      </section>
    </LegalShell>
  );
}

export function DeleteAccountView() {
  return <Suspense><Body /></Suspense>;
}
