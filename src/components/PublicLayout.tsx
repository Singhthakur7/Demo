import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Phone, Mail, MessageCircle, X } from 'lucide-react';
import { type SiteSettings } from '../types/memorial';

interface PublicLayoutProps {
  settings: SiteSettings;
  children: React.ReactNode;
  onSelectFilterTab?: (tab: 'all' | 'today' | 'tributes') => void;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  settings,
  children,
  onSelectFilterTab,
}) => {
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavFilter = (tab: 'all' | 'today' | 'tributes') => {
    if (location.pathname !== '/') {
      navigate(`/?tab=${tab}`);
    } else if (onSelectFilterTab) {
      onSelectFilterTab(tab);
    }
  };

  const cleanWhatsApp = (settings.contactWhatsApp || '').replace(/[^0-9]/g, '');

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      {/* Strictly 3-Zone Top Bar Contract — Zero Admin/Backend links anywhere */}
      <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-xs border-b border-[#E5DEC9]">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8 px-4 sm:px-6 py-4">
          {/* Zone 1: Single brand wordmark */}
          <Link
            to="/"
            onClick={() => onSelectFilterTab?.('all')}
            className="flex items-center gap-2.5 text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917] font-serif-editorial whitespace-nowrap shrink-0"
          >
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.portalName}
                referrerPolicy="no-referrer"
                className="w-7 h-7 object-contain rounded-xs"
              />
            ) : null}
            <span>{settings.portalName || 'Eternal Remembrance'}</span>
          </Link>

          {/* Zone 2: 4 concise single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]">
            <button
              type="button"
              onClick={() => handleNavFilter('all')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Obituaries
            </button>
            <button
              type="button"
              onClick={() => handleNavFilter('today')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Today’s Services
            </button>
            <button
              type="button"
              onClick={() => handleNavFilter('tributes')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Recent Tributes
            </button>
            <button
              type="button"
              onClick={() => setContactModalOpen(true)}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Family Assistance
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setContactModalOpen(true)}
              className="px-4 py-2 text-xs font-medium text-[#FBF9F5] bg-[#1C1917] rounded-lg hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Submit Obituary
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Dignified Editorial Footer (No Admin Links) */}
      <footer className="bg-[#F4EFE4] border-t border-[#E5DEC9] mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#E5DEC9]">
            <div className="md:col-span-6">
              <div className="text-2xl font-bold text-[#1C1917] font-serif-editorial">
                {settings.portalName || 'Eternal Remembrance'}
              </div>
              <p className="text-sm text-[#57534E] mt-2 max-w-md leading-relaxed">
                {settings.tagline}
              </p>
            </div>

            <div className="md:col-span-3 space-y-2">
              <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-semibold">
                Memorial Directory
              </div>
              <ul className="space-y-1.5 text-xs text-[#44403C]">
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavFilter('all')}
                    className="hover:text-[#1C1917] transition-colors cursor-pointer"
                  >
                    All Obituaries
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavFilter('today')}
                    className="hover:text-[#1C1917] transition-colors cursor-pointer"
                  >
                    Today’s Funeral Services
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavFilter('tributes')}
                    className="hover:text-[#1C1917] transition-colors cursor-pointer"
                  >
                    Recent Condolences & Tributes
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2">
              <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-semibold">
                Obituary Desk & Support
              </div>
              <div className="space-y-1.5 text-xs text-[#44403C]">
                {settings.contactPhone && <p>Phone: {settings.contactPhone}</p>}
                {settings.contactEmail && <p>Email: {settings.contactEmail}</p>}
                {cleanWhatsApp && (
                  <p>
                    <a
                      href={`https://wa.me/${cleanWhatsApp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#8C6D32] hover:underline font-medium"
                    >
                      Connect via WhatsApp Desk
                    </a>
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#78716C]">
            <p>{settings.footerCopyright}</p>
            <p className="font-serif-editorial italic text-sm text-[#57534E]">
              “Forever remembered, forever cherished in peace.”
            </p>
          </div>
        </div>
      </footer>

      {/* Family Assistance / Submit Obituary Inquiry Modal */}
      {contactModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FBF9F5] border border-[#D8C39A] rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E5DEC9]">
              <div>
                <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-medium">
                  24/7 Memorial Publication Desk
                </div>
                <h3 className="text-xl font-semibold text-[#1C1917] font-serif-editorial mt-0.5">
                  Publish an Obituary or Memorial Page
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                className="p-1.5 text-[#78716C] hover:text-[#1C1917] rounded-lg cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#57534E] leading-relaxed mt-4">
              To publish an obituary announcement, funeral schedule, or dedicated online
              memorial page with an automated tribute poster, please reach out to our
              memorial publication desk via WhatsApp, phone, or email:
            </p>

            <div className="mt-5 space-y-2.5">
              {cleanWhatsApp && (
                <a
                  href={`https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(
                    `Hello ${settings.portalName}, we would like to publish an obituary and online memorial page.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#15803D] text-white text-xs font-medium rounded-lg hover:bg-[#166534] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Details on WhatsApp
                </a>
              )}

              {settings.contactPhone && (
                <a
                  href={`tel:${settings.contactPhone}`}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-[#D6CEBE] text-[#1C1917] text-xs font-medium rounded-lg hover:bg-[#F4EFE4] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#8C6D32]" />
                  Call Desk: {settings.contactPhone}
                </a>
              )}

              {settings.contactEmail && (
                <a
                  href={`mailto:${settings.contactEmail}?subject=${encodeURIComponent(
                    'Obituary Publication Request'
                  )}`}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-[#D6CEBE] text-[#1C1917] text-xs font-medium rounded-lg hover:bg-[#F4EFE4] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#8C6D32]" />
                  Email: {settings.contactEmail}
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
