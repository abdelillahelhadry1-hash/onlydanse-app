import Link from "next/link";

export default function Footer() {
  return (
    <footer className="w-full border-t border-white/10 mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <p className="text-base font-extrabold tracking-tight text-white">
            Only<span className="bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 bg-clip-text text-transparent">Danse</span>
          </p>
          <p className="mt-3 text-zinc-500">
            Discover dance events, classes, and festivals in your city.
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-zinc-200 mb-3">Explore</h3>
          <ul className="space-y-2 text-zinc-500">
            <li><Link href="/events" className="hover:text-white transition-colors">Events</Link></li>
            <li><Link href="/classes" className="hover:text-white transition-colors">Classes</Link></li>
            <li><Link href="/workshops" className="hover:text-white transition-colors">Workshops</Link></li>
            <li><Link href="/festivals" className="hover:text-white transition-colors">Festivals</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-zinc-200 mb-3">Company</h3>
          <ul className="space-y-2 text-zinc-500">
            <li><Link href="/about" className="hover:text-white transition-colors">About</Link></li>
            <li><Link href="/contact" className="hover:text-white transition-colors">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-zinc-200 mb-3">Legal</h3>
          <ul className="space-y-2 text-zinc-500">
            <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
            <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link href="/cookies" className="hover:text-white transition-colors">Cookie Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs text-zinc-600">
        © {new Date().getFullYear()} OnlyDanse. All rights reserved.
      </div>
    </footer>
  );
}
