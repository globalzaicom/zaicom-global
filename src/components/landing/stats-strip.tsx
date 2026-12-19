import { STATS } from "./data";

export function StatsStrip() {
  return (
    <section aria-label="Service overview" className="border-y bg-background">
      <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-6 px-4 py-7 sm:px-6 md:grid-cols-4 lg:px-8">
        {STATS.map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end px-3 even:border-l sm:px-6 md:border-l md:first:border-0 md:first:pl-0"
          >
            <dt className="mt-1 text-xs leading-5 text-muted-foreground lg:text-sm">
              {label}
            </dt>
            <dd className="text-lg font-semibold tracking-tight text-emerald-900 lg:text-2xl dark:text-emerald-300">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
