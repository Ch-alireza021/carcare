import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { ExpenseBook } from "@/features/expenses/expense-book";

export default async function ExpensesPage({ params, searchParams }: PageProps<"/[locale]/expenses">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const nav = await getTranslations("nav");
  const filters = {
    vehicle: typeof search.vehicle === "string" ? search.vehicle : undefined,
    category: typeof search.category === "string" ? search.category : undefined,
    period: typeof search.period === "string" ? search.period : undefined,
  };
  return <div className="space-y-5"><PageHeading>{nav("expenses")}</PageHeading><ExpenseBook userId={user.id} filters={filters} search={search} /></div>;
}
