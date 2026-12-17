import { STATS } from "./data";

export function StatsStrip() {
  return (
    <section className="w-full bg-background py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {STATS.map((stat) => (
            <div
              key={stat.value}
              className="rounded-2xl border border-border border-t-[3px] border-t-primary bg-card text-card-foreground px-5 py-4 sm:py-5 shadow-2xs"
            >
              <div className="text-base sm:text-lg font-bold text-foreground">
                {stat.value}
              </div>
              <div className="text-xs sm:text-[13px] text-muted-foreground mt-0.5">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}