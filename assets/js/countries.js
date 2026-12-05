/* ==========================================================================
   Belgrave Estates — Country Flags, Dial Codes & Telephone Formatting
   ========================================================================== */

(function (global) {
  'use strict';

  const Gatehouse = (global.Gatehouse = global.Gatehouse || {});

  const COUNTRIES = [
    {
      iso: 'NG',
      name: 'Nigeria',
      dial: '+234',
      placeholder: '803 123 4567',
      flag: '<svg viewBox="0 0 24 16"><rect width="8" height="16" fill="#008751"/><rect x="8" width="8" height="16" fill="#FFFFFF"/><rect x="16" width="8" height="16" fill="#008751"/></svg>',
    },
    {
      iso: 'CA',
      name: 'Canada',
      dial: '+1',
      placeholder: '416 555 0198',
      flag: '<svg viewBox="0 0 24 16"><rect width="6" height="16" fill="#D80621"/><rect x="6" width="12" height="16" fill="#FFFFFF"/><rect x="18" width="6" height="16" fill="#D80621"/><path d="M12 3.5l1 2.5 2-.5-.8 2 1.8.8-2 1.2.4 1.5-2.4-.5v2h-0v-2l-2.4.5.4-1.5-2-1.2 1.8-.8-.8-2 2 .5z" fill="#D80621"/></svg>',
    },
    {
      iso: 'US',
      name: 'United States',
      dial: '+1',
      placeholder: '555 234 8910',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="16" fill="#B22234"/><path d="M0 2h24M0 5h24M0 8h24M0 11h24M0 14h24" stroke="#FFF" stroke-width="1.2"/><rect width="10.5" height="8.5" fill="#3C3B6E"/><circle cx="3" cy="2.5" r=".6" fill="#FFF"/><circle cx="5.5" cy="2.5" r=".6" fill="#FFF"/><circle cx="8" cy="2.5" r=".6" fill="#FFF"/><circle cx="4.2" cy="4.5" r=".6" fill="#FFF"/><circle cx="6.8" cy="4.5" r=".6" fill="#FFF"/><circle cx="3" cy="6.5" r=".6" fill="#FFF"/><circle cx="5.5" cy="6.5" r=".6" fill="#FFF"/><circle cx="8" cy="6.5" r=".6" fill="#FFF"/></svg>',
    },
    {
      iso: 'GB',
      name: 'United Kingdom',
      dial: '+44',
      placeholder: '7700 900123',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="16" fill="#012169"/><path d="M0 0l24 16M24 0L0 16" stroke="#FFF" stroke-width="3"/><path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" stroke-width="1.4"/><path d="M12 0v16M0 8h24" stroke="#FFF" stroke-width="4.5"/><path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="2.5"/></svg>',
    },
    {
      iso: 'GH',
      name: 'Ghana',
      dial: '+233',
      placeholder: '24 123 4567',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="5.4" fill="#CF0921"/><rect y="5.3" width="24" height="5.4" fill="#FCD116"/><rect y="10.6" width="24" height="5.4" fill="#006B3F"/><path d="M12 5.6l.8 2.2h2.3l-1.8 1.3.7 2.2-2-1.4-2 1.4.7-2.2-1.8-1.3h2.3z" fill="#000"/></svg>',
    },
    {
      iso: 'ZA',
      name: 'South Africa',
      dial: '+27',
      placeholder: '82 123 4567',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="8" fill="#E03C31"/><rect y="8" width="24" height="8" fill="#001489"/><path d="M0 0l10 8-10 8" fill="#007749"/><path d="M0 2.5L7.5 8 0 13.5" fill="#FFB81C"/><path d="M0 4.2L5 8 0 11.8" fill="#000"/><path d="M10 8h14" stroke="#007749" stroke-width="3"/></svg>',
    },
    {
      iso: 'KE',
      name: 'Kenya',
      dial: '+254',
      placeholder: '712 345678',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="5" fill="#000"/><rect y="5.5" width="24" height="5" fill="#BB0000"/><rect y="11" width="24" height="5" fill="#006600"/><path d="M0 5.2h24M0 10.8h24" stroke="#FFF" stroke-width=".8"/><ellipse cx="12" cy="8" rx="2.2" ry="4.2" fill="#BB0000" stroke="#FFF" stroke-width=".6"/></svg>',
    },
    {
      iso: 'FR',
      name: 'France',
      dial: '+33',
      placeholder: '6 12 34 56 78',
      flag: '<svg viewBox="0 0 24 16"><rect width="8" height="16" fill="#002395"/><rect x="8" width="8" height="16" fill="#FFF"/><rect x="16" width="8" height="16" fill="#ED2939"/></svg>',
    },
    {
      iso: 'DE',
      name: 'Germany',
      dial: '+49',
      placeholder: '151 23456789',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="5.4" fill="#000"/><rect y="5.3" width="24" height="5.4" fill="#DD0000"/><rect y="10.6" width="24" height="5.4" fill="#FFCE00"/></svg>',
    },
    {
      iso: 'IE',
      name: 'Ireland',
      dial: '+353',
      placeholder: '85 123 4567',
      flag: '<svg viewBox="0 0 24 16"><rect width="8" height="16" fill="#169B62"/><rect x="8" width="8" height="16" fill="#FFF"/><rect x="16" width="8" height="16" fill="#FF883E"/></svg>',
    },
    {
      iso: 'IT',
      name: 'Italy',
      dial: '+39',
      placeholder: '312 345 6789',
      flag: '<svg viewBox="0 0 24 16"><rect width="8" height="16" fill="#009246"/><rect x="8" width="8" height="16" fill="#FFF"/><rect x="16" width="8" height="16" fill="#CE2B37"/></svg>',
    },
    {
      iso: 'ES',
      name: 'Spain',
      dial: '+34',
      placeholder: '612 34 56 78',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="4" fill="#AA151B"/><rect y="4" width="24" height="8" fill="#F1BF00"/><rect y="12" width="24" height="4" fill="#AA151B"/></svg>',
    },
    {
      iso: 'NL',
      name: 'Netherlands',
      dial: '+31',
      placeholder: '6 12345678',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="5.4" fill="#AE1C28"/><rect y="5.3" width="24" height="5.4" fill="#FFF"/><rect y="10.6" width="24" height="5.4" fill="#21468B"/></svg>',
    },
    {
      iso: 'AE',
      name: 'United Arab Emirates',
      dial: '+971',
      placeholder: '50 123 4567',
      flag: '<svg viewBox="0 0 24 16"><rect x="6" width="18" height="5.4" fill="#00732F"/><rect x="6" y="5.3" width="18" height="5.4" fill="#FFF"/><rect x="6" y="10.6" width="18" height="5.4" fill="#000"/><rect width="6.5" height="16" fill="#FF0000"/></svg>',
    },
    {
      iso: 'IN',
      name: 'India',
      dial: '+91',
      placeholder: '98765 43210',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="5.4" fill="#FF9933"/><rect y="5.3" width="24" height="5.4" fill="#FFF"/><rect y="10.6" width="24" height="5.4" fill="#138808"/><circle cx="12" cy="8" r="2" fill="none" stroke="#000080" stroke-width=".9"/></svg>',
    },
    {
      iso: 'AU',
      name: 'Australia',
      dial: '+61',
      placeholder: '412 345 678',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="16" fill="#00008B"/><path d="M0 0l10 8M10 0L0 8" stroke="#FFF" stroke-width="1.4"/><path d="M5 0v8M0 4h10" stroke="#FFF" stroke-width="2.2"/><path d="M5 0v8M0 4h10" stroke="#FF0000" stroke-width="1.2"/><circle cx="18" cy="4" r="1" fill="#FFF"/><circle cx="20" cy="8" r="1" fill="#FFF"/><circle cx="17" cy="12" r="1" fill="#FFF"/><circle cx="5" cy="12" r="1.3" fill="#FFF"/></svg>',
    },
    {
      iso: 'BR',
      name: 'Brazil',
      dial: '+55',
      placeholder: '11 91234 5678',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="16" fill="#009C3B"/><polygon points="12,2 22,8 12,14 2,8" fill="#FFDF00"/><circle cx="12" cy="8" r="3.2" fill="#002776"/></svg>',
    },
    {
      iso: 'JM',
      name: 'Jamaica',
      dial: '+1876',
      placeholder: '555 0192',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="16" fill="#009B3A"/><polygon points="0,0 10,8 0,16" fill="#000"/><polygon points="24,0 14,8 24,16" fill="#000"/><path d="M0 0l24 16M24 0L0 16" stroke="#FED100" stroke-width="2.2"/></svg>',
    },
    {
      iso: 'CN',
      name: 'China',
      dial: '+86',
      placeholder: '138 0013 8000',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="16" fill="#DE2910"/><circle cx="4.5" cy="4.5" r="1.7" fill="#FFDE00"/><circle cx="8" cy="2.5" r=".6" fill="#FFDE00"/><circle cx="9.2" cy="4.2" r=".6" fill="#FFDE00"/><circle cx="9" cy="6.2" r=".6" fill="#FFDE00"/><circle cx="7.5" cy="7.5" r=".6" fill="#FFDE00"/></svg>',
    },
    {
      iso: 'JP',
      name: 'Japan',
      dial: '+81',
      placeholder: '90 1234 5678',
      flag: '<svg viewBox="0 0 24 16"><rect width="24" height="16" fill="#FFF"/><circle cx="12" cy="8" r="4.2" fill="#BC002D"/></svg>',
    },
  ];

  function cleanDigits(str) {
    return String(str || '').replace(/\D/g, '');
  }

  function getCountryByIso(iso) {
    return COUNTRIES.find((c) => c.iso === iso) || COUNTRIES[0];
  }

  function detectCountryFromPhone(phoneStr, fallbackIso = 'NG') {
    const raw = String(phoneStr || '').trim();
    if (!raw.startsWith('+')) return getCountryByIso(fallbackIso);
    const sorted = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length);
    const digits = cleanDigits(raw);
    const matched = sorted.find((c) => digits.startsWith(cleanDigits(c.dial)));
    return matched || getCountryByIso(fallbackIso);
  }

  function formatInternationalPhone(country, rawInput) {
    const trimmed = String(rawInput || '').trim();
    const dialDigits = cleanDigits(country.dial);
    let digits = cleanDigits(trimmed);

    if (trimmed.startsWith('+') && digits.startsWith(dialDigits)) {
      digits = digits.slice(dialDigits.length);
    } else if (!trimmed.startsWith('+') && digits.length > 10 && digits.startsWith(dialDigits)) {
      digits = digits.slice(dialDigits.length);
    }

    if (digits.startsWith('0') && digits.length >= 9) {
      digits = digits.slice(1);
    }

    return {
      formatted: `${country.dial} ${digits}`,
      localDigits: digits,
    };
  }

  function extractLocalPhone(pass) {
    const country = getCountryByIso(pass.countryIso || detectCountryFromPhone(pass.visitorPhone).iso);
    const dialDigits = cleanDigits(country.dial);
    const allDigits = cleanDigits(pass.visitorPhone);
    const local = allDigits.startsWith(dialDigits) ? allDigits.slice(dialDigits.length) : allDigits;
    return { country, local };
  }

  Gatehouse.countries = {
    LIST: COUNTRIES,
    cleanDigits,
    getCountryByIso,
    detectCountryFromPhone,
    formatInternationalPhone,
    extractLocalPhone,
  };
})(window);
