import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Calculator,
  FileText,
  FolderOpen,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";

type DirectoryCardProps = {
  name: string;
  description: string;
  href?: string;
  action: string;
  category?: boolean;
  children?: ReactNode;
};

function directoryIcon(name: string, category: boolean) {
  if (/gst|tax|itr|tds/i.test(name)) return ReceiptText;
  if (/company|business|llp|firm/i.test(name)) return Building2;
  if (/account|bookkeep|payroll/i.test(name)) return Calculator;
  if (/trademark|licen[cs]|compliance/i.test(name)) return ShieldCheck;
  return category ? FolderOpen : FileText;
}

export function DirectoryCard({
  name,
  description,
  href,
  action,
  category = false,
  children,
}: DirectoryCardProps) {
  const Icon = directoryIcon(name, category);
  return (
    <article className="group relative flex min-w-0 flex-col rounded-2xl border bg-card p-6 text-card-foreground transition-[box-shadow,border-color] hover:border-emerald-600/50 hover:shadow-[0_10px_36px_#063e2d0d] focus-within:ring-2 focus-within:ring-emerald-600">
      <div className="mb-5 flex items-start justify-between gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          <Icon size={22} aria-hidden />
        </span>
        {children}
      </div>
      <h3 className="text-xl font-semibold tracking-tight [overflow-wrap:anywhere]">
        {href ? (
          <Link
            className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none"
            href={href}
          >
            {name}
          </Link>
        ) : (
          name
        )}
      </h3>
      <p className="mt-2 mb-6 line-clamp-3 text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere]">
        {description}
      </p>
      <span className="mt-auto flex items-center justify-between gap-2 border-t pt-4 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
        {action}
        <ArrowUpRight
          aria-hidden
          size={18}
          className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
        />
      </span>
    </article>
  );
}
