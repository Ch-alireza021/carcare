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

میزبان کد: GitHub
استک نهایی: Next.js (UI + Node.js API) + PostgreSQL
