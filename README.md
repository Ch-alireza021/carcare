# CarCare

سامانه شخصی مدیریت خودرو، دوزبانه (فارسی / English).

سند کامل پلن و تصمیم‌ها: [CarCare-PLAN.md](./CarCare-PLAN.md)

## اجرای محلی در ویندوز

با Node.js نسخهٔ 22 LTS یا جدیدتر، در PowerShell و از ریشهٔ پروژه اجرا کنید.

```powershell
npm.cmd ci
npm.cmd run dev
```

آدرس `http://localhost:3000` را باز کنید. مسیرهای `/fa` و `/en` نسخهٔ فارسی و انگلیسی‌اند. فاز صفر برای اجرا به متغیر محیطی یا دیتابیس نیاز ندارد. فرم‌های ورود و ثبت‌نام پیش‌نمایش‌اند و اتصال به احراز هویت در فاز یک انجام می‌شود.

برای بررسی تغییرات، فرمان‌های زیر را اجرا کنید.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

مسیرهای App Router در `app/`، قابلیت‌ها در `features/`، اجزای مشترک در `components/` و متن‌های ترجمه در `messages/` قرار دارند. API آزمایشی سلامت برنامه در `/api/health` در دسترس است.

## راه‌اندازی دیتابیس

در PostgreSQL یک دیتابیس به نام `carcare` بسازید، یا یک دیتابیس توسعه در Neon آماده کنید. فایل `.env.example` را به `.env.local` کپی کنید و `DATABASE_URL` را با رشتهٔ اتصال همان دیتابیس پر کنید. برای Neon می‌توانید آدرس اتصال مستقیم را در `DATABASE_MIGRATION_URL` بگذارید تا مایگریشن‌ها از اتصال مستقیم استفاده کنند.

```powershell
npm.cmd run db:migrate
npm.cmd run db:check
```

آزمون `npm.cmd run db:test` مایگریشن‌ها و قیود مالکیت را روی یک PostgreSQL موقت درون‌پردازه‌ای با PGlite بررسی می‌کند و به رشتهٔ اتصال نیاز ندارد.

اسکیما در `server/db/schema.ts` و مایگریشن‌های نسخه‌بندی‌شده در `drizzle/` قرار دارند. مایگریشن اولیه همچنین کاتالوگ تخصص مکانیک‌ها و انواع سرویس را بارگذاری می‌کند. مبلغ‌ها به ریال و به‌صورت عدد صحیح ذخیره می‌شوند. پس از تغییر اسکیما، مایگریشن را با `npm.cmd run db:generate -- --name <description>` بسازید و SQL تولیدشده را همراه تغییر اسکیما کامیت کنید.

میزبان کد: GitHub
استک نهایی: Next.js (UI + Node.js API) + PostgreSQL
