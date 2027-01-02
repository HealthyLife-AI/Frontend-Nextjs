/**
 * A wa.me link that opens the chat with the patient directly when their
 * phone is in international format (+970599123456), else the contact picker.
 * The text is the only place a generated password may appear in a URL.
 */
export function whatsappHref(phone: string | null | undefined, text: string): string {
  const query = `?text=${encodeURIComponent(text)}`;
  const international = phone?.replace(/[\s-]/g, "");

  return international && /^\+[1-9]\d{7,14}$/.test(international) ? `https://wa.me/${international.slice(1)}${query}` : `https://wa.me/${query}`;
}

/** Optional link to the patient app; the message drops that line when it isn't configured. */
export const PATIENT_APP_URL = process.env.NEXT_PUBLIC_PATIENT_APP_URL?.trim() || null;

/** The alert types a nutritionist follows up with the patient by message. */
type FollowUpAlert = "no_log" | "calories_exceeded" | "measurement_overdue" | "milestone";

const FOLLOW_UPS: Record<"ar" | "en", Record<FollowUpAlert, string>> = {
  ar: {
    no_log: "لاحظت أنك لم تسجّل وجباتك في الأيام الماضية. هل كل شيء بخير؟ إن واجهتك صعوبة أخبرني لأساعدك.",
    calories_exceeded: "لاحظت أن سعراتك زادت عن هدفك في الأيام الماضية. لا تقلق، دعنا نراجع معًا ما يناسبك أكثر.",
    measurement_overdue: "حان موعد تسجيل قياساتك الجديدة. هل تستطيع إضافتها في التطبيق هذا الأسبوع؟",
    milestone: "أحسنت! لقد حققت إنجازًا جميلًا في رحلتك. يسعدني التزامك، واصل هكذا.",
  },
  en: {
    no_log: "I noticed you haven't logged your meals in the last few days. Is everything all right? If something is making it difficult, tell me and I'll help.",
    calories_exceeded: "I noticed your calories have been over your target in the last few days. Don't worry, let's look together at what would suit you better.",
    measurement_overdue: "it's time for your new measurements. Could you add them in the app this week?",
    milestone: "well done! You've reached a lovely milestone. I'm really pleased with how you're keeping it up. Carry on like this.",
  },
};

/**
 * A2: the prefilled message for an adherence alert, addressed to the patient by first name. The patient reads it, so an
 * English dashboard still writes Arabic to someone whose name is in Arabic. Null for an alert that is not a follow-up
 * (a request, a check-in flag, a report). Gentle on purpose: it asks, never scolds.
 */
export function alertFollowUpText(type: string, patientName: string, locale: string): string | null {
  const name = patientName.trim().split(/\s+/)[0] ?? "";
  const lang = locale === "en" && !/[\u0600-\u06FF]/.test(name) ? "en" : "ar";
  if (!(type in FOLLOW_UPS[lang])) return null;

  const hello = `${lang === "ar" ? "مرحبًا" : "Hello"} ${name}`.trim();
  return `${hello}${lang === "ar" ? "،" : ","} ${FOLLOW_UPS[lang][type as FollowUpAlert]}`;
}

/** The wa.me link for that message, or null when the patient has no phone (or the alert is not a follow-up). */
export function alertFollowUpHref(type: string, patientName: string, phone: string | null | undefined, locale: string): string | null {
  const text = alertFollowUpText(type, patientName, locale);

  return text && phone?.trim() ? whatsappHref(phone, text) : null;
}
