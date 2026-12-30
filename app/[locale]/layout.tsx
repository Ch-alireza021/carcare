import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { RegisterWorker } from "@/features/pwa/register-worker";
import "@fontsource-variable/inter";
import "@fontsource-variable/vazirmatn";
import "../globals.css";

export const metadata: Metadata = {
  title: "CarCare",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/carcare-192.png", apple: "/icons/carcare-192.png" },
};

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
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
        <RegisterWorker />
      </body>
    </html>
  );
}
