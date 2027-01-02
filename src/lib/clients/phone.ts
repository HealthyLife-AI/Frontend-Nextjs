/**
 * Where a patient's number can be from: the calling code of each country, then the time zones of a clinic there, which
 * say which country to start with. The first group is in the order nutritionists reach for it, the others go by name.
 */
const COUNTRIES = {
  region: {
    PS: ["+970", "Asia/Gaza", "Asia/Hebron", "Asia/Jerusalem"],
    IL: ["+972"],
    JO: ["+962", "Asia/Amman"],
    SA: ["+966", "Asia/Riyadh"],
    AE: ["+971", "Asia/Dubai"],
    KW: ["+965", "Asia/Kuwait"],
    QA: ["+974", "Asia/Qatar"],
    BH: ["+973", "Asia/Bahrain"],
    OM: ["+968", "Asia/Muscat"],
    YE: ["+967", "Asia/Aden"],
    LB: ["+961", "Asia/Beirut"],
    SY: ["+963", "Asia/Damascus"],
    IQ: ["+964", "Asia/Baghdad"],
    EG: ["+20", "Africa/Cairo"],
    LY: ["+218", "Africa/Tripoli"],
    TN: ["+216", "Africa/Tunis"],
    DZ: ["+213", "Africa/Algiers"],
    MA: ["+212", "Africa/Casablanca"],
    SD: ["+249", "Africa/Khartoum"],
    MR: ["+222", "Africa/Nouakchott"],
    SO: ["+252", "Africa/Mogadishu"],
    TR: ["+90", "Europe/Istanbul"],
  },
  europe: {
    AL: ["+355", "Europe/Tirane"],
    AT: ["+43", "Europe/Vienna"],
    BA: ["+387", "Europe/Sarajevo"],
    BE: ["+32", "Europe/Brussels"],
    BG: ["+359", "Europe/Sofia"],
    CH: ["+41", "Europe/Zurich"],
    CY: ["+357", "Asia/Nicosia"],
    CZ: ["+420", "Europe/Prague"],
    DE: ["+49", "Europe/Berlin"],
    DK: ["+45", "Europe/Copenhagen"],
    EE: ["+372", "Europe/Tallinn"],
    ES: ["+34", "Europe/Madrid", "Atlantic/Canary"],
    FI: ["+358", "Europe/Helsinki"],
    FR: ["+33", "Europe/Paris"],
    GB: ["+44", "Europe/London"],
    GR: ["+30", "Europe/Athens"],
    HR: ["+385", "Europe/Zagreb"],
    HU: ["+36", "Europe/Budapest"],
    IE: ["+353", "Europe/Dublin"],
    IS: ["+354", "Atlantic/Reykjavik"],
    IT: ["+39", "Europe/Rome"],
    LT: ["+370", "Europe/Vilnius"],
    LU: ["+352", "Europe/Luxembourg"],
    LV: ["+371", "Europe/Riga"],
    MD: ["+373", "Europe/Chisinau"],
    ME: ["+382", "Europe/Podgorica"],
    MK: ["+389", "Europe/Skopje"],
    MT: ["+356", "Europe/Malta"],
    NL: ["+31", "Europe/Amsterdam"],
    NO: ["+47", "Europe/Oslo"],
    PL: ["+48", "Europe/Warsaw"],
    PT: ["+351", "Europe/Lisbon"],
    RO: ["+40", "Europe/Bucharest"],
    RS: ["+381", "Europe/Belgrade"],
    SE: ["+46", "Europe/Stockholm"],
    SI: ["+386", "Europe/Ljubljana"],
    SK: ["+421", "Europe/Bratislava"],
    UA: ["+380", "Europe/Kyiv", "Europe/Kiev"],
    XK: ["+383"],
  },
  elsewhere: {
    AU: ["+61", "Australia/Sydney", "Australia/Melbourne", "Australia/Brisbane", "Australia/Adelaide", "Australia/Perth"],
    BD: ["+880", "Asia/Dhaka"],
    BR: ["+55", "America/Sao_Paulo"],
    CA: ["+1", "America/Toronto", "America/Winnipeg", "America/Edmonton", "America/Vancouver", "America/Halifax"],
    ID: ["+62", "Asia/Jakarta"],
    IN: ["+91", "Asia/Kolkata", "Asia/Calcutta"],
    KE: ["+254", "Africa/Nairobi"],
    MX: ["+52", "America/Mexico_City"],
    MY: ["+60", "Asia/Kuala_Lumpur"],
    NG: ["+234", "Africa/Lagos"],
    NZ: ["+64", "Pacific/Auckland"],
    PH: ["+63", "Asia/Manila"],
    PK: ["+92", "Asia/Karachi"],
    SG: ["+65", "Asia/Singapore"],
    US: ["+1", "America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles"],
    ZA: ["+27", "Africa/Johannesburg"],
  },
} satisfies Record<string, Record<string, readonly [code: `+${number}`, ...zones: string[]]>>;

export type CountryGroup = keyof typeof COUNTRIES;
export type PhoneCountry = { country: string; code: string; name: string };

const GROUPS = Object.keys(COUNTRIES) as CountryGroup[];
const BY_COUNTRY: Record<string, readonly string[]> = Object.assign({}, ...Object.values(COUNTRIES));

export function callingCode(country: string): string {
  return BY_COUNTRY[country][0];
}

/**
 * The country a new patient's number starts with: the nutritionist's own, or the one their clinic's time zone is in
 * when nobody has set theirs (the server then says PS), or PS.
 */
export function defaultCountry(user: { country?: string; timezone?: string | null } | null): string {
  if (user?.country && user.country !== "PS" && user.country in BY_COUNTRY) return user.country;

  return Object.keys(BY_COUNTRY).find((country) => user?.timezone && BY_COUNTRY[country].includes(user.timezone)) ?? "PS";
}

/** Every country to pick from, named in `locale`; the group of the one picked already is first. */
export function countryGroups(locale: string, picked: string): { group: CountryGroup; countries: PhoneCountry[] }[] {
  const names = new Intl.DisplayNames([locale], { type: "region" });

  return GROUPS.map((group) => {
    const countries = Object.keys(COUNTRIES[group]).map((country) => ({ country, code: callingCode(country), name: names.of(country) ?? country }));
    if (group !== "region") countries.sort((a, b) => a.name.localeCompare(b.name, locale));
    return { group, countries };
  }).sort((a, b) => Number(picked in COUNTRIES[b.group]) - Number(picked in COUNTRIES[a.group]));
}

/** What a number looks like there. The leading 0 may be typed or not. */
export function localPhoneExample(country: string): string {
  return { KW: "9123 4567", GB: "07700 900123" }[country] ?? "599 123 456";
}

/**
 * PS and "0599 123-456" → "+970599123456": the 0 that a number starts with
 * at home is dropped (in Hungary, 06).
 *
 * A number pasted in full — "+967771234567" or "00967771234567", the
 * shape WhatsApp and contact lists hand out — keeps its own country code
 * and the picker is ignored, instead of being prefixed a second time
 * into "+967967771234567".
 *
 * Bare digits are always treated as local, never as a country code the
 * person happened to type: with the US picked, "1234567890" is a Californian
 * subscriber number, not country code 1 followed by "234567890".
 */
export function internationalPhone(country: string, local: string): string {
  const eastern = "٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹";
  const typed = local.replace(/[٠-٩۰-۹]/g, (d) => String(eastern.indexOf(d) % 10)).trim();
  const digits = typed.replace(/[^\d]/g, "");

  if (typed.startsWith("+")) return `+${digits}`;
  if (digits.startsWith("00")) return `+${digits.slice(2)}`;

  return `${callingCode(country)}${digits.replace(country === "HU" ? /^06/ : /^0+/, "")}`;
}
