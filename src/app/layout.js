import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import { ToastProvider } from '@/components/ToastProvider';
import Navbar from '@/components/Navbar';

export const metadata = {
  title: 'Locum — Professional Shift Replacement Marketplace',
  description: 'Find and post shift replacements for doctors, nurses, lawyers, and other professionals. Connect with qualified professionals instantly.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <ToastProvider>
            <Navbar />
            <main>{children}</main>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
