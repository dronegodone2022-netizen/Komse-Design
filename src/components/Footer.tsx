import React from 'react';
import { ActiveTab, ProductCategory } from '../types';
import { Truck, RotateCcw, CreditCard, Headphones } from 'lucide-react';
import { VisaLogo, MastercardLogo, PaypalLogo, ApplePayLogo } from './PaymentLogos';
import komseLogoImg from '../assets/images/komse_official_logo.jpg';
import { useLanguage } from '../lib/language';

interface FooterProps {
  onTabChange: (tab: ActiveTab) => void;
  onSelectCategory: (category: ProductCategory) => void;
  onOpenContact: () => void;
  onOpenAbout: () => void;
  onOpenFAQ: (category?: string) => void;
  onOpenPrivacy?: () => void;
  onOpenTerms?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onTabChange,
  onSelectCategory,
  onOpenContact,
  onOpenAbout,
  onOpenFAQ,
  onOpenPrivacy,
  onOpenTerms,
}) => {
  const { t } = useLanguage();
  return (
    <footer className="bg-[#FAF9F6] text-stone-800 border-t border-stone-200">
      {/* Top Guarantees Bar */}
      <div className="border-b border-stone-200 bg-[#F4F2EE] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-xs text-stone-700">
          <button
            onClick={() => onOpenFAQ('shipping')}
            className="flex items-center gap-3 text-left hover:opacity-80 cursor-pointer"
          >
            <div className="p-2 rounded-full bg-white text-[#C5A059] shadow-xs">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold block text-stone-900">{t('Free Shipping')}</span>
              <span>{t('In France on orders over €100')}</span>
            </div>
          </button>

          <button
            onClick={() => onOpenFAQ('returns')}
            className="flex items-center gap-3 text-left hover:opacity-80 cursor-pointer"
          >
            <div className="p-2 rounded-full bg-white text-[#C5A059] shadow-xs">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold block text-stone-900">{t('Easy Returns')}</span>
              <span>{t('14-day returns')}</span>
            </div>
          </button>

          <button
            onClick={() => onOpenFAQ('all')}
            className="flex items-center gap-3 text-left hover:opacity-80 cursor-pointer"
          >
            <div className="p-2 rounded-full bg-white text-[#C5A059] shadow-xs">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold block text-stone-900">{t('Secure Payment')}</span>
              <span>{t('Protected by Stripe')}</span>
            </div>
          </button>

          <button
            onClick={onOpenContact}
            className="flex items-center gap-3 text-left hover:opacity-80 cursor-pointer"
          >
            <div className="p-2 rounded-full bg-white text-[#C5A059] shadow-xs">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold block text-stone-900">{t('Customer Support')}</span>
              <span>{t("We're here to help")}</span>
            </div>
          </button>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 grid grid-cols-2 sm:grid-cols-1 md:grid-cols-12 gap-8 text-xs text-stone-600">
        {/* Brand Column */}
        <div className="col-span-2 sm:col-span-1 md:col-span-4 space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={komseLogoImg}
              alt={t('KOMSE Logo')}
              className="h-16 w-auto mix-blend-multiply"
            />
          </div>

          <p className="leading-relaxed text-stone-600 max-w-sm text-xs">
            {t('KOMSE DESIGN is an international Sierra Leonean clothing and lifestyle brand founded in 2012. Our mission is to bring Sierra Leonean culture to the world through fashion.')}
          </p>
          <div className="pt-1">
            <span className="text-[10px] font-black tracking-widest text-[#C5A059] uppercase block">
              {t('WEAR YOUR IDENTITY. REPRESENT YOUR CULTURE.')}
            </span>
          </div>
        </div>

        {/* Shop Column */}
        <div className="md:col-span-2 space-y-3">
          <h4 className="font-bold text-stone-900 uppercase tracking-wider text-xs">{t('SHOP')}</h4>
          <ul className="space-y-2">
            <li>
              <button onClick={() => onTabChange('shop')} className="hover:text-stone-900 cursor-pointer">
                {t('All Products')}
              </button>
            </li>
            <li>
              <button onClick={() => onSelectCategory('Jersey T-Shirts')} className="hover:text-stone-900 cursor-pointer">
                {t('T-Shirts')}
              </button>
            </li>
            <li>
              <button onClick={() => onSelectCategory('Shirts')} className="hover:text-stone-900 cursor-pointer">
                {t('Shirts')}
              </button>
            </li>
            <li>
              <button onClick={() => onSelectCategory('Sweaters')} className="hover:text-stone-900 cursor-pointer">
                {t('Hoodies')}
              </button>
            </li>
            <li>
              <button onClick={() => onSelectCategory('Jackets')} className="hover:text-stone-900 cursor-pointer">
                {t('Jackets')}
              </button>
            </li>
            <li>
              <button onClick={() => onSelectCategory('Caps')} className="hover:text-stone-900 cursor-pointer">
                {t('Caps')}
              </button>
            </li>
            <li>
              <button onClick={() => onSelectCategory('Accessories')} className="hover:text-stone-900 cursor-pointer">
                {t('Accessories')}
              </button>
            </li>
          </ul>
        </div>

        {/* Customer Care Column */}
        <div className="md:col-span-3 space-y-3">
          <h4 className="font-bold text-stone-900 uppercase tracking-wider text-xs">{t('CUSTOMER CARE')}</h4>
          <ul className="space-y-2">
            <li>
              <button onClick={() => onOpenFAQ('shipping')} className="hover:text-stone-900 text-left cursor-pointer">
                {t('Shipping & Delivery')}
              </button>
            </li>
            <li>
              <button onClick={() => onOpenFAQ('returns')} className="hover:text-stone-900 text-left cursor-pointer">
                {t('Returns & Refunds')}
              </button>
            </li>
            <li>
              <button onClick={() => onOpenFAQ('sizing')} className="hover:text-stone-900 text-left cursor-pointer">
                {t('Size Guide')}
              </button>
            </li>
            <li>
              <button onClick={() => onOpenFAQ('custom')} className="hover:text-stone-900 text-left cursor-pointer">
                {t('Custom Orders')}
              </button>
            </li>
            <li>
              <button onClick={() => onOpenFAQ('all')} className="hover:text-stone-900 text-left cursor-pointer font-semibold text-stone-900">
                {t('FAQ & Help Center')}
              </button>
            </li>
            <li>
              <button onClick={onOpenContact} className="hover:text-stone-900 text-left cursor-pointer">
                {t('Contact Us')}
              </button>
            </li>
          </ul>
        </div>

        {/* Company & Payment Methods Column */}
        <div className="col-span-2 grid grid-cols-2 gap-4 sm:col-span-1 sm:block sm:space-y-4 md:col-span-3">
          <div className="space-y-2">
            <h4 className="font-bold text-stone-900 uppercase tracking-wider text-xs">{t('COMPANY')}</h4>
            <ul className="space-y-2">
              <li><button onClick={onOpenAbout} className="hover:text-stone-900 text-left cursor-pointer">{t('About Us')}</button></li>
              <li><button onClick={() => onOpenFAQ('all')} className="hover:text-stone-900 text-left cursor-pointer">{t('FAQ')}</button></li>
              <li>
                <button
                  onClick={onOpenPrivacy}
                  className="hover:text-stone-900 text-left cursor-pointer transition-colors"
                >
                  {t('Privacy Policy')}
                </button>
              </li>
              <li>
                <button
                  onClick={onOpenTerms}
                  className="hover:text-stone-900 text-left cursor-pointer transition-colors"
                >
                  {t('Terms & Conditions')}
                </button>
              </li>
            </ul>
          </div>

          
          <div className="pt-2">
            <span className="font-bold text-stone-900 uppercase tracking-wider block mb-2 text-[11px]">
              {t('PAYMENT METHODS')}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <div title="VISA" className="bg-white px-2 py-1.5 rounded border border-stone-200/90 shadow-2xs flex items-center justify-center h-7 hover:border-stone-400 transition-colors">
                <VisaLogo className="h-3 w-auto" />
              </div>
              <div title="Mastercard" className="bg-white px-2 py-1.5 rounded border border-stone-200/90 shadow-2xs flex items-center justify-center h-7 hover:border-stone-400 transition-colors">
                <MastercardLogo className="h-3.5 w-auto" />
              </div>
              <div title="PayPal" className="bg-white px-2 py-1.5 rounded border border-stone-200/90 shadow-2xs flex items-center justify-center h-7 hover:border-stone-400 transition-colors">
                <PaypalLogo className="h-3.5 w-auto" />
              </div>
              <div title="Apple Pay" className="bg-white px-2 py-1.5 rounded border border-stone-200/90 shadow-2xs flex items-center justify-center h-7 text-stone-900 hover:border-stone-400 transition-colors">
                <ApplePayLogo className="h-3.5 w-auto" />
              </div>
            </div>
            <p className="text-[10px] text-stone-400 mt-1">{t('Secure payments powered by Stripe')}</p>
          </div>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="bg-[#121212] text-stone-400 text-[11px] py-4 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>{t('© 2026 KOMSE DESIGN. All rights reserved.')}</span>
          <span className="font-bold tracking-widest text-[#C5A059] uppercase text-[10px]">{t('FROM SIERRA LEONE TO THE WORLD')}</span>
        </div>
      </div>
    </footer>
  );
};
