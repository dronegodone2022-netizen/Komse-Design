import React from 'react';
import { HERO_IMAGE } from '../data/products';
import { ShieldCheck, CreditCard, Globe, Crown } from 'lucide-react';
import { useLanguage } from '../lib/language';

interface HeroSectionProps {
  onGetInTouch: () => void;
  onBrowseShop: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onGetInTouch,
  onBrowseShop,
}) => {
  const { language, t } = useLanguage();
  return (
    <section className="relative bg-[#F7F6F4] text-stone-900 overflow-hidden">
      {/* Main Hero Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 md:px-4 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Copy & Actions */}
        <div className="w-full lg:col-span-6 space-y-6 z-10 md:text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-[#C5A059]/10 border border-[#C5A059]/30 text-[#9A7B3E] text-[10px] sm:text-xs font-bold px-3.5 py-1.5 rounded-full uppercase tracking-wider">
              <span>{t('EST. 2012')}</span>
              <span>•</span>
              <span>{t('FROM SIERRA LEONE TO THE WORLD')}</span>
            </div>

            <h1 className="w-full text-4xl sm:text-5xl lg:text-5xl xl:text-6xl font-black tracking-tight text-stone-900 leading-[1.08] uppercase">
              {language === 'fr' ? (
                t('WHERE SIERRA LEONEAN HERITAGE MEETS CONTEMPORARY DESIGN.')
              ) : (
                <>
                  {t('WHERE')} <br className="md:hidden lg:block" />
                  {t('SIERRA LEONEAN')} <br className="md:hidden lg:block" />
                  <span className="text-[#C5A059]">{t('HERITAGE')}</span> {t('MEETS')} <br className="md:hidden lg:block" />
                  {t('CONTEMPORARY')} <br className="md:hidden lg:block" />
                  {t('DESIGN.')}
                </>
              )}
            </h1>

            <p className="w-full text-stone-700 text-base sm:text-lg md:mx-auto lg:mx-0 leading-relaxed font-normal">
              {t('An international clothing and lifestyle brand created to bring Sierra Leonean culture to the world through authentic, comfortable streetwear.')}
            </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
            <button
              onClick={onGetInTouch}
              className="w-full sm:w-auto bg-stone-950 hover:bg-black text-white text-xs sm:text-sm font-bold tracking-widest uppercase px-8 py-4 rounded-xs shadow-md hover:shadow-xl transition-all cursor-pointer transform active:scale-98"
            >
              {t('GET IN TOUCH')}
            </button>
            <button
              onClick={onBrowseShop}
              className="w-full sm:w-auto bg-stone-200/80 hover:bg-stone-300/80 text-stone-900 text-xs sm:text-sm font-bold tracking-widest uppercase px-8 py-4 rounded-xs border border-stone-300 transition-all cursor-pointer"
            >
              {t('BROWSE SHOP')}
            </button>
          </div>
        </div>

        {/* Right Editorial Model Photo */}
        <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
          <div className="relative w-full max-w-lg md:max-w-none rounded-xl overflow-hidden shadow-2xl border border-stone-300/50 bg-stone-200">
            <img
              src={HERO_IMAGE}
              alt={t('KOMSE DESIGN Sierra Leonean Heritage Contemporary Fashion')}
              className="w-full h-[420px] sm:h-[520px] object-cover object-top hover:scale-102 transition-transform duration-700"
              referrerPolicy="no-referrer"
            />
            {/* Subtle Overlay Badge */}
            <div className="absolute bottom-4 left-4 bg-stone-900/90 backdrop-blur-md text-white text-xs px-3.5 py-2 rounded-md flex items-center gap-2 border border-[#C5A059]/40 shadow-xl">
              <span className="w-2 h-2 rounded-full bg-[#C5A059] animate-pulse" />
              <span className="font-bold tracking-wider text-[11px] uppercase">{t('Wear Your Identity. Represent Your Culture.')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Trust & Value Proposition Row */}
      <div className="bg-[#1C1C1C] text-white py-6 border-t border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left divider-x divide-stone-800">
          {/* Pillar 1 */}
          <div className="flex items-center gap-3.5 justify-center md:justify-start px-2">
            <div className="p-2.5 rounded-lg bg-stone-800/80 text-[#C5A059] shrink-0 border border-stone-700/50">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold tracking-wide text-stone-100">{t('Premium Quality')}</h4>
              <p className="text-xs text-stone-400">{t('Finest materials')}</p>
            </div>
          </div>

          {/* Pillar 2 */}
          <div className="flex items-center gap-3.5 justify-center md:justify-start px-2">
            <div className="p-2.5 rounded-lg bg-stone-800/80 text-[#C5A059] shrink-0 border border-stone-700/50">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold tracking-wide text-stone-100">{t('Secure Payments')}</h4>
              <p className="text-xs text-stone-400">{t('100% safe & secure')}</p>
            </div>
          </div>

          {/* Pillar 3 */}
          <div className="flex items-center gap-3.5 justify-center md:justify-start px-2">
            <div className="p-2.5 rounded-lg bg-stone-800/80 text-[#C5A059] shrink-0 border border-stone-700/50">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold tracking-wide text-stone-100">{t('Worldwide Shipping')}</h4>
              <p className="text-xs text-stone-400">{t('Fast & reliable delivery')}</p>
            </div>
          </div>

          {/* Pillar 4 */}
          <div className="flex items-center gap-3.5 justify-center md:justify-start px-2">
            <div className="p-2.5 rounded-lg bg-stone-800/80 text-[#C5A059] shrink-0 border border-stone-700/50">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold tracking-wide text-stone-100">{t('Made with Pride')}</h4>
              <p className="text-xs text-stone-400">{t('Sierra Leonean owned')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
