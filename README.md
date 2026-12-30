# CarCare

سامانه شخصی مدیریت خودرو، دوزبانه (فارسی / English).

سند کامل پلن و تصمیم‌ها: [CarCare-PLAN.md](./CarCare-PLAN.md)

## اجرای محلی در ویندوز

با Node.js نسخهٔ 22 LTS یا جدیدتر، در PowerShell و از ریشهٔ پروژه اجرا کنید.

```powershell
npm.cmd ci
npm.cmd run dev
```

آدرس `http://localhost:3000` را باز کنید. مسیرهای `/fa` و `/en` نسخهٔ فارسی و انگلیسی‌اند. حساب کاربری و بخش‌های خصوصی به اتصال PostgreSQL نیاز دارند.

برای بررسی تغییرات، فرمان‌های زیر را اجرا کنید.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

مسیرهای App Router در `app/`، قابلیت‌ها در `features/`، اجزای مشترک در `components/` و متن‌های ترجمه در `messages/` قرار دارند. API آزمایشی سلامت برنامه در `/api/health` در دسترس است.

## راه‌اندازی دیتابیس

[راهنمای مستقل راه‌اندازی دیتابیس](./DATABASE-SETUP.md) شامل PostgreSQL محلی، Docker، Neon و دیتابیس جداگانهٔ Playwright است.

در PostgreSQL یک دیتابیس به نام `carcare` بسازید، یا یک دیتابیس توسعه در Neon آماده کنید. فایل `.env.example` را به `.env.local` کپی کنید و `DATABASE_URL` را با رشتهٔ اتصال همان دیتابیس پر کنید. برای Neon می‌توانید آدرس اتصال مستقیم را در `DATABASE_MIGRATION_URL` بگذارید تا مایگریشن‌ها از اتصال مستقیم استفاده کنند.

```powershell
npm.cmd run db:migrate
npm.cmd run db:check
```

آزمون `npm.cmd run db:test` مایگریشن‌ها و قیود مالکیت را روی یک PostgreSQL موقت درون‌پردازه‌ای با PGlite بررسی می‌کند و به رشتهٔ اتصال نیاز ندارد.

## آزمون مرورگر

`E2E_DATABASE_URL` را به یک دیتابیس مخصوص تست تنظیم کنید. Playwright مایگریشن‌ها را روی همین دیتابیس اجرا می‌کند و سرور تست جداگانه را بالا می‌آورد.

```powershell
npx.cmd playwright install chromium
npm.cmd run build
npm.cmd run test:e2e
```

برای اجرای آزمون‌ها با Edge نصب‌شده، پیش از فرمان تست `$env:PLAYWRIGHT_CHANNEL = 'msedge'` را تنظیم کنید. اگر پورت ۳۱۰۰ اشغال است، پورت آزاد را با `E2E_PORT` مشخص کنید.

برای فعال کردن عکس خودرو در توسعه، یک Vercel Blob خصوصی متصل کنید و `BLOB_READ_WRITE_TOKEN` را در `.env.local` قرار دهید. عکس پس از ایجاد خودرو در صفحهٔ جزئیات بارگذاری می‌شود و فقط از مسیر احراز هویت‌شده به مالک نمایش داده می‌شود.

اسکیما در `server/db/schema.ts` و مایگریشن‌های نسخه‌بندی‌شده در `drizzle/` قرار دارند. مایگریشن اولیه همچنین کاتالوگ تخصص مکانیک‌ها و انواع سرویس را بارگذاری می‌کند. مبلغ‌ها به ریال و به‌صورت عدد صحیح ذخیره می‌شوند. پس از تغییر اسکیما، مایگریشن را با `npm.cmd run db:generate -- --name <description>` بسازید و SQL تولیدشده را همراه تغییر اسکیما کامیت کنید.

میزبان کد: GitHub
استک نهایی: Next.js (UI + Node.js API) + PostgreSQL
