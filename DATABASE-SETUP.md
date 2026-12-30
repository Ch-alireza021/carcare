# راه‌اندازی دیتابیس CarCare

## توسعهٔ محلی

به Node.js و PostgreSQL نیاز دارید. در این ورک‌اسپیس، کانتینر `carcare-postgres` روی `127.0.0.1:5434` تنظیم شده و رشته‌های اتصال در `.env.local` قرار دارند. برای استفاده از همین دیتابیس، اگر کانتینر متوقف است آن را با `docker start carcare-postgres` روشن کنید.

برای نصب تازه، یکی از این دو روش را انتخاب کنید.

- در PostgreSQL نصب‌شده، یک کاربر با رمز و دو دیتابیس خالی به نام‌های `carcare` و `carcare_e2e` بسازید و مالکیت هر دو را به همان کاربر بدهید. پورت پیش‌فرض PostgreSQL برابر ۵۴۳۲ است.
- با Docker و یک رمز تازهٔ محلی، کانتینر زیر را روی پورت ۵۴۳۴ بسازید. پس از آماده‌شدن PostgreSQL، دیتابیس آزمون را هم ایجاد کنید.

```powershell
$dbPassword = node -p "require('node:crypto').randomBytes(24).toString('hex')"
docker run -d --name carcare-postgres -p 127.0.0.1:5434:5432 -v carcare-pgdata:/var/lib/postgresql/data -e POSTGRES_USER=carcare -e POSTGRES_DB=carcare -e "POSTGRES_PASSWORD=$dbPassword" postgres:16
docker exec carcare-postgres pg_isready -h 127.0.0.1 -U carcare
docker exec carcare-postgres createdb -U carcare carcare_e2e
```

از `.env.example` یک کپی به نام `.env.local` بگیرید. مقدار `DATABASE_URL` باید به دیتابیس برنامه و `E2E_DATABASE_URL` به دیتابیس مجزای Playwright اشاره کند. در روش Docker از همان `$dbPassword` و پورت ۵۴۳۴ استفاده کنید. برای رمزهای دارای نویسه‌های خاص، بخش رمز را در رشتهٔ اتصال URL-encode کنید.

```dotenv
DATABASE_URL=postgresql://carcare:<password>@127.0.0.1:5434/carcare
E2E_DATABASE_URL=postgresql://carcare:<password>@127.0.0.1:5434/carcare_e2e
```

```powershell
npm.cmd ci
npm.cmd run db:migrate
npm.cmd run db:check
npm.cmd run db:test
npm.cmd run dev
```

مایگریشن‌ها جدول‌ها و کاتالوگ‌های اولیه را ایجاد می‌کنند. حساب دموی این ورک‌اسپیس در دیتابیس محلی قبلی ثبت شده و مشخصاتش در `.env.demo.local` است. در دیتابیس تازه می‌توانید از [صفحهٔ ثبت‌نام محلی](http://127.0.0.1:3000/fa/register) حساب بسازید.

## محیط دمو با Neon

رشتهٔ اتصال اپ را در `DATABASE_URL` تنظیم کنید. اگر رشتهٔ اتصال اپ از pooler استفاده می‌کند، آدرس مستقیم همان دیتابیس را در `DATABASE_MIGRATION_URL` قرار دهید. قبل از استفاده از اپ، `npm.cmd run db:migrate` را در محیطی اجرا کنید که این متغیرها به دیتابیس دمو اشاره دارند.

## تغییر اسکیما

مدل‌ها در `server/db/schema.ts` تعریف شده‌اند. بعد از هر تغییر، مایگریشن را تولید و بررسی کنید و فایل‌های SQL و metadata آن را همراه تغییر اسکیما کامیت کنید.

```powershell
npm.cmd run db:generate -- --name describe_change
npm.cmd run db:check
npm.cmd run db:test
```
