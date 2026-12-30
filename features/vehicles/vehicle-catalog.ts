type CatalogName = readonly [en: string, fa: string, ...aliases: string[]];

// Common Iranian-market vehicles and international makes.
// Iranian lineups: https://www.autogathering.com/iran-khodro/ and https://actgroup.ir/saipa-group/
// International makes and models: https://vpic.nhtsa.dot.gov/api/
export const vehicleCatalog: Record<string, { name: CatalogName; models: readonly CatalogName[] }> = {
  ikco: { name: ["Iran Khodro", "ایران‌خودرو", "IKCO"], models: [
    ["Samand", "سمند"], ["Soren", "سورن"], ["Soren Plus", "سورن پلاس"], ["Dena", "دنا"],
    ["Dena Plus", "دنا پلاس"], ["Runna", "رانا", "Rana"], ["Runna Plus", "رانا پلاس"], ["Tara", "تارا"],
    ["Paykan", "پیکان"], ["Arisun", "آریسان"], ["Pars", "پارس", "پرشیا"],
  ] },
  saipa: { name: ["SAIPA", "سایپا"], models: [
    ["Pride", "پراید", "111", "131", "132", "141", "151"], ["Tiba", "تیبا"], ["Tiba 2", "تیبا ۲"],
    ["Saina", "ساینا"], ["Quick", "کوییک", "Quik", "کوئیک"], ["Shahin", "شاهین"],
    ["Atlas", "اطلس"], ["Sahand", "سهند"], ["Aria", "آریا"],
  ] },
  peugeot: { name: ["Peugeot", "پژو"], models: [
    ["206", "۲۰۶"], ["206 SD", "۲۰۶ صندوقدار"], ["207i", "۲۰۷", "207"], ["405", "۴۰۵"],
    ["Pars", "پارس", "پرشیا"], ["301", "۳۰۱"], ["2008", "۲۰۰۸"], ["508", "۵۰۸"],
  ] },
  renault: { name: ["Renault", "رنو"], models: [
    ["Logan", "تندر ۹۰", "L90", "ال ۹۰"], ["Sandero", "ساندرو"], ["Sandero Stepway", "ساندرو استپ‌وی"],
    ["Megane", "مگان"], ["Fluence", "فلوئنس"], ["Captur", "کپچر"], ["Duster", "داستر"],
    ["Koleos", "کولئوس"], ["Talisman", "تلیسمان"], ["5", "۵"],
  ] },
  parsKhodro: { name: ["Pars Khodro", "پارس‌خودرو"], models: [
    ["Pars Tondar", "پارس تندر"], ["Sahand", "سهند"],
  ] },
  bahman: { name: ["Bahman Motor", "بهمن موتور"], models: [
    ["Fidelity Prime", "فیدلیتی پرایم"], ["Fidelity Prestige", "فیدلیتی پرستیژ"],
    ["Dignity Prime", "دیگنیتی پرایم"], ["Dignity Prestige", "دیگنیتی پرستیژ"], ["Respect", "ریسپکت"],
    ["Inroads", "اینرودز"], ["Cara", "کارا"], ["G9", "جی ۹"],
  ] },
  kmc: { name: ["KMC", "کی‌ام‌سی", "Kerman Motor", "کرمان موتور"], models: [
    ["J7", "جی ۷"], ["A5", "ای ۵"], ["X5", "ایکس ۵"], ["T8", "تی ۸"], ["T9", "تی ۹"], ["Eagle", "ایگل"],
  ] },
  jac: { name: ["JAC", "جک"], models: [["J4", "جی ۴"], ["J5", "جی ۵"], ["S3", "اس ۳"], ["S5", "اس ۵"]] },
  mvm: { name: ["MVM", "ام‌وی‌ام", "Modiran Khodro", "مدیران خودرو"], models: [
    ["110", "۱۱۰"], ["315", "۳۱۵"], ["530", "۵۳۰"], ["550", "۵۵۰"], ["X22", "ایکس ۲۲"],
    ["X22 Pro", "ایکس ۲۲ پرو"], ["X33", "ایکس ۳۳"], ["X33 Cross", "ایکس ۳۳ کراس"], ["X55 Pro", "ایکس ۵۵ پرو"],
  ] },
  fownix: { name: ["Fownix", "فونیکس"], models: [
    ["Arrizo 6 Pro", "آریزو ۶ پرو"], ["Arrizo 8", "آریزو ۸"], ["Tiggo 7 Pro", "تیگو ۷ پرو"],
    ["Tiggo 7 Pro Max", "تیگو ۷ پرو مکس"], ["Tiggo 8 Pro", "تیگو ۸ پرو"], ["Tiggo 8 Pro Max", "تیگو ۸ پرو مکس"], ["FX", "اف ایکس"],
  ] },
  chery: { name: ["Chery", "چری"], models: [["Arrizo 5", "آریزو ۵"], ["Arrizo 6", "آریزو ۶"], ["Tiggo 5", "تیگو ۵"], ["Tiggo 7", "تیگو ۷"], ["Tiggo 8", "تیگو ۸"]] },
  haima: { name: ["Haima", "هایما"], models: [["S5", "اس ۵"], ["S7", "اس ۷"], ["8S", "۸ اس"], ["7X", "۷ ایکس"]] },
  brilliance: { name: ["Brilliance", "برلیانس"], models: [["H220", "اچ ۲۲۰"], ["H230", "اچ ۲۳۰"], ["H320", "اچ ۳۲۰"], ["H330", "اچ ۳۳۰"], ["C3 Cross", "سی ۳ کراس"]] },
  changan: { name: ["Changan", "چانگان"], models: [["CS35", "سی اس ۳۵"], ["CS35 Plus", "سی اس ۳۵ پلاس"], ["CS55 Plus", "سی اس ۵۵ پلاس"]] },
  dongfeng: { name: ["Dongfeng", "دانگ‌فنگ"], models: [["H30 Cross", "اچ ۳۰ کراس"], ["Shine Max", "شاین مکس"]] },
  lifan: { name: ["Lifan", "لیفان"], models: [["520", "۵۲۰"], ["620", "۶۲۰"], ["820", "۸۲۰"], ["X50", "ایکس ۵۰"], ["X60", "ایکس ۶۰"]] },
  toyota: { name: ["Toyota", "تویوتا"], models: [["Corolla", "کرولا"], ["Camry", "کمری"], ["Yaris", "یاریس"], ["Prius", "پریوس"], ["RAV4", "رافور"], ["C-HR", "سی اچ آر"], ["Highlander", "هایلندر"], ["Land Cruiser", "لندکروزر"], ["Prado", "پرادو"], ["Hilux", "هایلوکس"], ["Avalon", "آوالون"]] },
  hyundai: { name: ["Hyundai", "هیوندای"], models: [["Accent", "اکسنت"], ["Elantra", "النترا"], ["Sonata", "سوناتا"], ["Tucson", "توسان"], ["Santa Fe", "سانتافه"], ["Azera", "آزرا", "Grandeur"], ["Veloster", "ولوستر"], ["i20", "آی ۲۰"], ["i30", "آی ۳۰"], ["Kona", "کونا"], ["Genesis", "جنسیس"]] },
  kia: { name: ["Kia", "کیا"], models: [["Pride", "پراید"], ["Rio", "ریو"], ["Cerato", "سراتو", "Forte", "K3"], ["Optima", "اپتیما", "K5"], ["Sportage", "اسپورتیج"], ["Sorento", "سورنتو"], ["Picanto", "پیکانتو"], ["Mohave", "موهاوی"], ["Soul", "سول"], ["Seltos", "سلتوس"]] },
  nissan: { name: ["Nissan", "نیسان"], models: [["Patrol", "پاترول"], ["Maxima", "ماکسیما"], ["Teana", "تیانا"], ["Juke", "جوک"], ["Qashqai", "قشقایی"], ["X-Trail", "ایکس تریل"], ["Sunny", "سانی"], ["Altima", "آلتیما"], ["Murano", "مورانو"], ["Pickup", "پیکاپ"]] },
  mazda: { name: ["Mazda", "مزدا"], models: [["2", "۲"], ["3", "۳"], ["323", "۳۲۳"], ["6", "۶"], ["CX-3", "سی ایکس ۳"], ["CX-5", "سی ایکس ۵"], ["BT-50", "بی تی ۵۰"]] },
  honda: { name: ["Honda", "هوندا"], models: [["Civic", "سیویک"], ["Accord", "آکورد"], ["CR-V", "سی آر وی"], ["HR-V", "اچ آر وی"], ["City", "سیتی"], ["Fit", "فیت"]] },
  mitsubishi: { name: ["Mitsubishi", "میتسوبیشی"], models: [["Lancer", "لنسر"], ["Pajero", "پاجرو"], ["Outlander", "اوتلندر"], ["ASX", "ای اس ایکس"], ["Mirage", "میراژ"], ["Galant", "گالانت"], ["L200", "ال ۲۰۰"]] },
  suzuki: { name: ["Suzuki", "سوزوکی"], models: [["Grand Vitara", "گرند ویتارا", "ویتارا"], ["Kizashi", "کیزاشی"], ["Jimny", "جیمنی"], ["Swift", "سوئیفت"]] },
  lexus: { name: ["Lexus", "لکسوس"], models: [["ES", "ای اس"], ["IS", "آی اس"], ["GS", "جی اس"], ["LS", "ال اس"], ["NX", "ان ایکس"], ["RX", "آر ایکس"], ["LX", "ال ایکس"], ["UX", "یو ایکس"]] },
  bmw: { name: ["BMW", "بی‌ام‌و", "بی ام دبلیو"], models: [["1 Series", "سری ۱"], ["2 Series", "سری ۲"], ["3 Series", "سری ۳", "320i", "330i"], ["4 Series", "سری ۴"], ["5 Series", "سری ۵", "520i", "530i"], ["7 Series", "سری ۷"], ["X1", "ایکس ۱"], ["X3", "ایکس ۳"], ["X4", "ایکس ۴"], ["X5", "ایکس ۵"], ["X6", "ایکس ۶"], ["Z4", "زد ۴"]] },
  mercedes: { name: ["Mercedes-Benz", "مرسدس‌بنز", "بنز"], models: [["A-Class", "کلاس A"], ["C-Class", "کلاس C", "C200"], ["E-Class", "کلاس E", "E200"], ["S-Class", "کلاس S"], ["CLA", "سی ال ای"], ["CLS", "سی ال اس"], ["GLA", "جی ال ای"], ["GLC", "جی ال سی"], ["GLE", "جی ال ایی"]] },
  volkswagen: { name: ["Volkswagen", "فولکس‌واگن", "VW"], models: [["Golf", "گلف"], ["Polo", "پولو"], ["Passat", "پاسات"], ["Tiguan", "تیگوان"], ["Jetta", "جتا"], ["Beetle", "بیتل"], ["Touareg", "توآرگ"]] },
  audi: { name: ["Audi", "آئودی", "آودی"], models: [["A3", "ای ۳"], ["A4", "ای ۴"], ["A5", "ای ۵"], ["A6", "ای ۶"], ["Q3", "کیو ۳"], ["Q5", "کیو ۵"], ["Q7", "کیو ۷"], ["TT", "تی تی"]] },
  citroen: { name: ["Citroën", "سیتروئن"], models: [["Xantia", "زانتیا"], ["C3", "سی ۳"], ["C4", "سی ۴"], ["C5", "سی ۵"]] },
  porsche: { name: ["Porsche", "پورشه"], models: [["911", "۹۱۱"], ["Boxster", "باکستر"], ["Cayman", "کیمن"], ["Cayenne", "کاین"], ["Macan", "ماکان"], ["Panamera", "پانامرا"], ["Taycan", "تایکان"]] },
  ford: { name: ["Ford", "فورد"], models: [["Focus", "فوکوس"], ["Fiesta", "فیستا"], ["Mustang", "موستانگ"], ["Explorer", "اکسپلورر"], ["F-150", "اف ۱۵۰"], ["Ranger", "رنجر"]] },
  chevrolet: { name: ["Chevrolet", "شورولت", "Chevy"], models: [["Camaro", "کامارو"], ["Corvette", "کوروت"], ["Cruze", "کروز"], ["Malibu", "مالیبو"], ["Tahoe", "تاهو"], ["Impala", "ایمپالا"]] },
  volvo: { name: ["Volvo", "ولوو"], models: [["S60", "اس ۶۰"], ["S90", "اس ۹۰"], ["XC40", "ایکس سی ۴۰"], ["XC60", "ایکس سی ۶۰"], ["XC90", "ایکس سی ۹۰"]] },
  tesla: { name: ["Tesla", "تسلا"], models: [["Model 3", "مدل ۳"], ["Model Y", "مدل وای"], ["Model S", "مدل اس"], ["Model X", "مدل ایکس"], ["Cybertruck", "سایبرتراک"]] },
};

export function normalizeCatalogName(value: string) {
  return value.normalize("NFKD").toLowerCase()
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/ي/g, "ی").replace(/ك/g, "ک")
    .replace(/[^\p{L}\p{N}]/gu, "");
}
