import type { Metadata } from 'next';
import { DeleteAccountView } from '@/components/delete-account-view';

export const metadata: Metadata = { title: 'Delete your ExamGadh account', description: 'How to delete your ExamGadh account and data, in the app or by e-mail.', alternates: { canonical: '/delete-account' } };

export default function Page() {
  return <DeleteAccountView />;
}
