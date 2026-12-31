import Link from "next/link";

const linkStyle = "inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-3 text-sm font-semibold hover:bg-slate-50";

type PageAction = { label: string } & ({ href: string } | { onClick: () => void });

function PageControl({ action }: { action: PageAction }) {
  return "href" in action
    ? <Link href={action.href} className={linkStyle}>{action.label}</Link>
    : <button type="button" onClick={action.onClick} className={linkStyle}>{action.label}</button>;
}

export function ListPagination({ label, status, previous, next }: {
  label: string;
  status: string;
  previous?: PageAction;
  next?: PageAction;
}) {
  if (!previous && !next) return null;

  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-2">
      {previous && <PageControl action={previous} />}
      <span className="px-2 text-sm text-slate-600">{status}</span>
      {next && <PageControl action={next} />}
    </nav>
  );
}
