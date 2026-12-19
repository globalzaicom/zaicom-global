import { Phone, MapPin } from "lucide-react";
import { phone } from "./brand";

export function TopBar() {
  return (
    <div className="bg-[#093b32] text-emerald-50">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-xs sm:px-6 lg:px-8">
        <span className="flex items-center gap-2">
          <MapPin size={14} aria-hidden />
          Serving all of India
        </span>
        <a
          href={phone.href}
          className="flex items-center gap-2 font-medium hover:underline"
        >
          <Phone size={13} aria-hidden />
          {phone.label}
        </a>
      </div>
    </div>
  );
}
