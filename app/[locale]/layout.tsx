import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ActionToastProvider } from "@/components/action-toast";
import { routing } from "@/i18n/routing";
import { RegisterWorker } from "@/features/pwa/register-worker";
import { siteName } from "@/features/navigation/site-name";
import "@fontsource-variable/inter";
import "@fontsource-variable/vazirmatn";
import "../globals.css";

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: siteName(locale),
    manifest: "/manifest.webmanifest",
    icons: { icon: "/icons/carcare-192.png", apple: "/icons/carcare-192.png" },
  };
}

export const viewport: Viewport = { themeColor: "#181b20", viewportFit: "cover" };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);

  return (
    <html lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
      <body>
        <NextIntlClientProvider><ActionToastProvider>{children}</ActionToastProvider></NextIntlClientProvider>
        <RegisterWorker />
      </body>
    </html>
  );
}
