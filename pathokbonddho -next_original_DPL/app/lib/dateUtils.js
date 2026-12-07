const BENGALI_MONTHS = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
];

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export const convertToBengaliDigits = (number) => {
    if (number === null || number === undefined) return '';
    return number.toString().split('').map(digit => BENGALI_DIGITS[parseInt(digit)] || digit).join('');
};

export const formatBengaliDate = (dateStr, includeTime = false) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);

    // Check if date is valid
    if (isNaN(date.getTime())) return '';

    // Always format in Asia/Dhaka so SSR (UTC) and browser match identically (prevents React #418 hydration errors)
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Dhaka',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date);

    const getPart = (type) => parts.find(p => p.type === type)?.value || '';
    const dayNum = parseInt(getPart('day'), 10);
    const monthNum = parseInt(getPart('month'), 10) - 1;
    const yearStr = getPart('year');

    const day = convertToBengaliDigits(dayNum);
    const month = BENGALI_MONTHS[monthNum] || '';
    const year = convertToBengaliDigits(yearStr);

    let formattedDate = `${day} ${month}, ${year}`;

    if (includeTime) {
        const hours = getPart('hour').padStart(2, '0');
        const minutes = getPart('minute').padStart(2, '0');
        const formattedHours = convertToBengaliDigits(hours);
        const formattedMinutes = convertToBengaliDigits(minutes);
        formattedDate += ` | ${formattedHours}:${formattedMinutes}`;
    }

    return formattedDate;
};
