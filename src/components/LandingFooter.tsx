import React from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';

const MAP_DIRECTIONS_URL = 'https://maps.app.goo.gl/sZxdqoLe1oTRJTYd9';

export function LandingFooter() {
  return (
    <footer className="bg-brand-950 text-brand-100">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo variant="dark" layout="horizontal" height={32} />
            <p className="text-xs leading-relaxed text-brand-200/90">
              Domestic parcel booking, COD remittance tracking, and multi-carrier dispatch software
              operating from Saki Naka, Andheri East, Mumbai.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Shipping</h3>
            <ul className="mt-3 space-y-2 text-xs text-brand-200">
              <li><Link href="/services" className="hover:text-white">All Courier Services</Link></li>
              <li><Link href="/services#tiers" className="hover:text-white">By Road, Air &amp; Premium</Link></li>
              <li><Link href="/services#transit-times" className="hover:text-white">Transit Timelines</Link></li>
              <li><Link href="/#packing-guide" className="hover:text-white">Packing &amp; Safety Rules</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Tools</h3>
            <ul className="mt-3 space-y-2 text-xs text-brand-200">
              <li><Link href="/rates" className="hover:text-white">Shipping Rate Calculator</Link></li>
              <li><Link href="/track" className="hover:text-white">Track Parcel (AWB)</Link></li>
              <li><Link href="/login" className="hover:text-white">Seller Login</Link></li>
              <li><Link href="/register" className="hover:text-white">Create Business Account</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Dispatch Hub</h3>
            <ul className="mt-3 space-y-2 text-xs text-brand-200">
              <li>Saki Naka, Andheri East</li>
              <li>Mumbai, Maharashtra 400072</li>
              <li>Mon–Sat: 10:00 AM – 10:00 PM</li>
              <li className="flex flex-wrap gap-x-3 gap-y-1">
                <Link href="/contact" className="text-cyanbrand-400 underline underline-offset-2 hover:text-white">
                  Contact Page
                </Link>
                <a
                  href={MAP_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyanbrand-400 underline underline-offset-2 hover:text-white"
                >
                  Google Maps
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-brand-300 sm:flex-row">
          <span>© {new Date().getFullYear()} Speed Express (speedxpress.in). All rights reserved.</span>
          <span>speedexpress072@gmail.com</span>
        </div>
      </div>
    </footer>
  );
}
