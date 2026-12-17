export function TopBar() {
  return (
    <div className="w-full bg-primary text-primary-foreground text-[11px] sm:text-xs py-2">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-1.5 text-center sm:text-left">
        <p className="font-medium tracking-wide text-primary-foreground/95 leading-snug">
          India-wide professional services • Transparent process • Dedicated support
        </p>

        <div className="flex items-center justify-center sm:justify-end gap-2 text-primary-foreground/95 shrink-0">
          <span>
            Call us:{" "}
            <a
              href="tel:9903584253"
              className="underline underline-offset-2 font-semibold hover:text-primary-foreground transition-colors"
            >
              9903584253
            </a>
          </span>
          <span aria-hidden="true" className="opacity-50">
            |
          </span>
          <span>24/7</span>
        </div>
      </div>
    </div>
  );
}