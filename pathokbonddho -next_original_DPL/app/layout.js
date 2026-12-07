import './globals.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import 'animate.css/animate.min.css';
import { AuthProvider } from './providers/AuthProvider';
import { MenuProvider } from './providers/MenuProvider';
import { SettingsProvider } from './providers/SettingsProvider';
import { ThemeProvider } from './providers/ThemeProvider';
import { Toaster } from 'sonner';
import PopupAd from './components/PopupAd';
import Script from 'next/script';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

async function fetchWithTimeout(url, options = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function getSiteSettings() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  try {
    const res = await fetchWithTimeout(`${API_URL}/designs?search=site-settings`, {
      next: { revalidate: 3600 },
      cache: 'force-cache'
    });
    const data = res.ok ? await res.json() : null;
    const designs = data?.designs || data || [];
    const siteSettings = designs.find(d => d.slug === 'site-settings');
    return siteSettings?.design_data || {};
  } catch (err) {
    return {};
  }
}

export async function generateMetadata() {
  const settings = await getSiteSettings();
  const siteName = settings?.siteNameBn || 'পাঠকবন্ধু';
  const faviconPath = settings?.favicon;

  // Ensure favicon is a valid file path, not a data URL
  const isValidPath = faviconPath && !faviconPath.startsWith('data:');
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || '';

  let faviconUrl = undefined;
  if (isValidPath) {
    let localExists = true;
    const normalizedPath = faviconPath.replace(/^\/+/, '');
    if (normalizedPath.startsWith('uploads/')) {
      localExists = fs.existsSync(path.join(process.cwd(), normalizedPath));
    }
    if (localExists) {
      faviconUrl = faviconPath.startsWith('http') ? faviconPath : `${baseUrl}${faviconPath}`;
    }
  }

  return {
    title: `${siteName} - সংবাদ পোর্টাল`,
    description: settings?.seo?.description || 'স্বাধীন, সত্য ও বস্তুনিষ্ঠ সংবাদ মাধ্যম',
    ...(faviconUrl ? { icons: { icon: faviconUrl } } : {})
  };
}

export default function RootLayout({ children }) {
  return (
    <html lang="bn" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('app-theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var theme = saved || (prefersDark ? 'dark' : 'light');
                  document.documentElement.setAttribute('data-bs-theme', theme);
                  document.documentElement.setAttribute('data-theme', theme);
                  document.documentElement.classList.add(theme);
                } catch(e) {}
              })();
            `,
          }}
        />
        {/* Google tag (gtag.js) */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-0TFVFXRWKF"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-0TFVFXRWKF');
          `}
        </Script>
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider>
          <AuthProvider>
            <MenuProvider>
              <SettingsProvider>
                {children}
                <PopupAd />
                <Toaster position="top-right" richColors closeButton duration={3000} />
              </SettingsProvider>
            </MenuProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
