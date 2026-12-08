import { useEffect, useState, type FormEvent } from "react";
import {
  AirVent,
  Armchair,
  ArrowRight,
  ArrowUpRight,
  Cctv,
  Check,
  Clock,
  Droplets,
  GraduationCap,
  Languages,
  Lightbulb,
  MapPin,
  Megaphone,
  Menu,
  Minus,
  Phone,
  Plus,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from "lucide-react";
import { LiveTranslator, type UiLang } from "@/components/live-translator";
import { LiquidText } from "@/components/liquid-text";
import { OrbitLoader } from "@/components/orbit-loader";
import { readPublicLibraryInfo } from "@/lib/library-desk-firebase";
import { SITE_COPY } from "@/lib/site-copy";
import {
  isSoundEnabled,
  playBubbleSound,
  playSuccessChime,
  playTapSound,
  setSoundEnabled,
  unlockSound,
} from "@/lib/sound-fx";

const DEFAULT_PLACE = "Near MBS Mall Jhajha Bus Stand Jamui Bihar";
const DEFAULT_PHONE = "9341377075";
const DEFAULT_PHONE_PRETTY = "93413 77075";
const MAP_URL = "https://maps.app.goo.gl/PGb2fobTKrXJexem6?g_st=iw";
const INSTAGRAM_URL = "https://www.instagram.com/namratalibrary/";

const FACILITY_ICONS = [Wifi, Cctv, AirVent] as const;
const ESSENTIAL_ICONS = [Wifi, Cctv, AirVent, Lightbulb, Droplets, VolumeX] as const;
const SPACE_IMAGES = [
  {
    src: "/library/real-hall-hd.jpg",
    alt: "Namrata Study Library main reading hall with individual cubicles",
  },
  {
    src: "/library/real-reception-hd.jpg",
    alt: "Namrata Library reception counter and wooden backdrop",
  },
  {
    src: "/library/desk.jpg",
    alt: "Private study desk with warm reading lamp and privacy partition",
  },
  {
    src: "/library/reception-clean.jpg",
    alt: "Evening study hall atmosphere with calm warm lighting",
  },
] as const;

const POSTER_IMAGE = {
  src: "/library/poster-hd.jpg",
  alt: "Namrata Study Library admission poster with Jamui address and contact details",
};

type Enquiry = {
  name: string;
  phone: string;
  course: string;
  plan: string;
  note: string;
};

const EMPTY_FORM: Enquiry = {
  name: "",
  phone: "",
  course: "Competitive exams (UPSC BPSC SSC)",
  plan: "month",
  note: "",
};

export function LibrarySite() {
  const [lang, setLang] = useState<UiLang>("en");
  const [translatorOpen, setTranslatorOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const [openFaq, setOpenFaq] = useState<number>(1);
  const [form, setForm] = useState<Enquiry>(EMPTY_FORM);
  const [error, setError] = useState("");
  const [sentEnquiry, setSentEnquiry] = useState<Enquiry | null>(null);
  const [loaderVisible, setLoaderVisible] = useState(true);
  const [loaderSliding, setLoaderSliding] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  const [phone, setPhone] = useState(DEFAULT_PHONE);
  const [phonePretty, setPhonePretty] = useState(DEFAULT_PHONE_PRETTY);
  const [place, setPlace] = useState(DEFAULT_PLACE);
  const [year, setYear] = useState(2026);
  const [noticeInfo, setNoticeInfo] = useState<{ text: string; active: boolean } | null>(null);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const t = SITE_COPY[lang];
  const liveNoticeText = noticeDismissed
    ? ""
    : noticeInfo !== null
      ? noticeInfo.active
        ? noticeInfo.text
        : ""
      : t.notice.defaultText;

  const allGalleryPhotos = [
    ...SPACE_IMAGES.map((img, i) => ({
      ...img,
      caption: t.spaces.items[i]?.caption ?? "",
    })),
    {
      ...POSTER_IMAGE,
      caption: t.spaces.posterCaption,
    },
  ];

  useEffect(() => {
    setYear(new Date().getFullYear());
    try {
      const savedLang = localStorage.getItem("namrata-lang");
      if (savedLang === "hi" || savedLang === "en") {
        setLang(savedLang);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    const unlock = () => {
      if (isSoundEnabled()) {
        unlockSound();
        playBubbleSound(1.05);
      }
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const seen = (() => {
      try {
        return window.sessionStorage.getItem("namrata-splash-seen") === "1";
      } catch {
        return false;
      }
    })();
    if (reduce || seen) {
      setLoaderVisible(false);
      return;
    }
    try {
      window.sessionStorage.setItem("namrata-splash-seen", "1");
    } catch {
      // ignore storage quota errors
    }
    const slideTimer = window.setTimeout(() => setLoaderSliding(true), 420);
    const hideTimer = window.setTimeout(() => setLoaderVisible(false), 900);
    return () => {
      window.clearTimeout(slideTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    readPublicLibraryInfo()
      .then((info) => {
        if (!info) return;
        const digits = info.phone?.replace(/\D/g, "").slice(-10);
        if (digits && /^[0-9]{10}$/.test(digits)) {
          setPhone(digits);
          setPhonePretty(`${digits.slice(0, 5)} ${digits.slice(5)}`);
        }
        if (info.place?.trim()) {
          setPlace(info.place.trim());
        }
        if (typeof info.noticeActive === "boolean") {
          setNoticeInfo({
            active: info.noticeActive,
            text: (info.noticeText ?? "").trim(),
          });
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (photoIndex === null) return;
    const total = SPACE_IMAGES.length + 1;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPhotoIndex(null);
      if (event.key === "ArrowRight") {
        setPhotoIndex((i) => (i === null ? null : (i + 1) % total));
      }
      if (event.key === "ArrowLeft") {
        setPhotoIndex((i) => (i === null ? null : (i + total - 1) % total));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [photoIndex]);

  function switchLanguage(next: UiLang) {
    playTapSound();
    setLang(next);
    setForm((prev) => ({
      ...prev,
      course: SITE_COPY[next].contact.courses[0],
    }));
    try {
      localStorage.setItem("namrata-lang", next);
    } catch {
      // Ignore storage access errors
    }
  }

  function toggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) {
      unlockSound();
      playBubbleSound(1.2);
    }
  }

  function openGalleryPhoto(index: number) {
    playTapSound();
    setPhotoIndex(index);
  }

  function selectPlanAndScroll(planId: string) {
    playTapSound();
    setForm((current) => ({ ...current, plan: planId }));
    setSentEnquiry(null);
    setError("");
    document.querySelector("#contact")?.scrollIntoView({ behavior: "smooth" });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const cleanName = form.name.trim();
    const cleanPhone = form.phone.replace(/\D/g, "").slice(-10);

    if (cleanName.length < 2) {
      setError(t.contact.errName);
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError(t.contact.errPhone);
      return;
    }

    const entry = { ...form, name: cleanName, phone: cleanPhone, at: new Date().toISOString() };
    try {
      const prev = JSON.parse(localStorage.getItem("namrata-enquiries") || "[]");
      localStorage.setItem("namrata-enquiries", JSON.stringify([entry, ...prev].slice(0, 20)));
    } catch {
      // Ignore storage quota errors cleanly
    }

    playSuccessChime();
    setError("");
    setSentEnquiry(entry);
    setForm({ ...EMPTY_FORM, course: t.contact.courses[0] });
  }

  const whatsappDirectUrl = `https://wa.me/91${phone}?text=${encodeURIComponent(
    "Namaste, mujhe Namrata Study Library (Jamui) mein seat ke baare mein jaankari chahiye.",
  )}`;

  const whatsappSubmittedUrl = sentEnquiry
    ? `https://wa.me/91${phone}?text=${encodeURIComponent(
        `Namaste, mera naam ${sentEnquiry.name} (${sentEnquiry.phone}) hai. Main ${sentEnquiry.course} ke liye ${
          t.plans.items.find((p) => p.id === sentEnquiry.plan)?.name ?? "Monthly"
        } seat dekhna chahta hoon.${sentEnquiry.note ? ` Note: ${sentEnquiry.note}` : ""}`,
      )}`
    : whatsappDirectUrl;

  return (
    <div className="font-site min-h-svh overflow-x-clip bg-white text-[#1b241b]">
      {loaderVisible ? (
        <div
          className={`fixed inset-0 z-50 border-b-4 border-amber bg-white shadow-[0_24px_60px_-15px_rgba(29,50,27,0.28)] transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] ${
            loaderSliding ? "-translate-y-full pointer-events-none" : "translate-y-0"
          }`}
        >
          <OrbitLoader label={t.topbar.loaderLabel} />
        </div>
      ) : null}

      <div
        className={
          loaderVisible
            ? `transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                loaderSliding ? "translate-y-0" : "translate-y-8"
              }`
            : undefined
        }
      >
      {/* Rounded Dark Forest Green Top Navbar */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
        <div
          className={`mx-auto max-w-6xl bg-forest px-4 py-2.5 text-white shadow-lg shadow-forest/15 transition-[border-radius] duration-200 sm:px-6 ${
            menuOpen ? "rounded-3xl" : "rounded-full"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <a href="#home" className="flex shrink-0 items-center gap-2.5">
              <span className="grid size-9 place-items-center overflow-hidden rounded-full bg-[#12110e] p-1 shadow-xs ring-1 ring-[#e5c779]/60">
                <img src="/namrata-logo-mark.png" alt="Namrata Library logo" className="size-full object-contain" />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-white">
                {lang === "hi" ? "नम्रता" : "Namrata"}
              </span>
            </a>

            <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary navigation">
              {t.nav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-sm font-medium text-white/85 transition-colors hover:text-amber"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundOn ? "Mute sound effects" : "Unmute sound effects"}
                title={soundOn ? "Sound On" : "Sound Off"}
                className="grid size-9 place-items-center rounded-full border border-white/20 text-white/90 transition-colors hover:border-amber hover:text-amber"
              >
                {soundOn ? <Volume2 className="size-4 text-amber" aria-hidden /> : <VolumeX className="size-4" aria-hidden />}
              </button>
              <a
                href={`tel:+91${phone}`}
                onClick={() => playTapSound()}
                className="press hidden items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-forest-deep shadow-xs transition-colors hover:bg-amber md:inline-flex"
              >
                <Phone className="size-3.5" aria-hidden />
                {phonePretty}
              </a>
              <button
                type="button"
                className="grid size-9 place-items-center rounded-full bg-white/10 text-white lg:hidden"
                aria-expanded={menuOpen}
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                onClick={() => {
                  playTapSound();
                  setMenuOpen((prev) => !prev);
                }}
              >
                {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Menu Drawer */}
          <div className={`menu-panel lg:hidden ${menuOpen ? "open" : ""}`}>
            <div>
              <nav className="mt-3 space-y-1 border-t border-white/15 pt-3 pb-2" aria-label="Mobile navigation">
                {t.nav.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10"
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                ))}
                <div className="flex items-center gap-2 pt-2">
                  <a
                    href={whatsappDirectUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 rounded-full border border-white/25 px-4 py-2.5 text-center text-xs font-semibold whitespace-nowrap text-white"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                    }}
                  >
                    {t.topbar.whatsapp}
                  </a>
                  <a
                    href={`tel:+91${phone}`}
                    className="flex-1 rounded-full bg-amber px-4 py-2.5 text-center text-xs font-bold whitespace-nowrap text-forest-deep"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                    }}
                  >
                    {t.topbar.call} {phonePretty}
                  </a>
                </div>
              </nav>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* HERO SECTION */}
        <section id="home" className="bg-white pt-6 pb-14 sm:pt-10 sm:pb-20">
          {liveNoticeText ? (
            <div className="mx-auto mb-6 max-w-6xl px-4 sm:mb-8 sm:px-6">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber/60 bg-soft px-3.5 py-2.5 sm:px-4 sm:py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-forest text-amber">
                    <Megaphone className="size-4" aria-hidden />
                  </span>
                  <p className="min-w-0 text-xs leading-snug font-medium text-[#1b241b] sm:text-sm">
                    <span className="font-bold text-forest-deep">{t.notice.label} · </span>
                    {liveNoticeText}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNoticeDismissed(true)}
                  aria-label={t.notice.dismissLabel}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-[#5c635b] transition-colors hover:bg-white hover:text-[#1b241b]"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
            </div>
          ) : null}
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              {/* Reference Corner-Bracket Eyebrow Badge */}
              <div className="relative inline-flex items-center gap-2 border border-amber/70 bg-amber/10 px-4 py-1.5 text-sm font-semibold text-forest-deep">
                <span className="absolute -top-1 -left-1 size-2 bg-forest" aria-hidden />
                <span className="absolute -top-1 -right-1 size-2 bg-forest" aria-hidden />
                <span className="absolute -bottom-1 -left-1 size-2 bg-forest" aria-hidden />
                <span className="absolute -bottom-1 -right-1 size-2 bg-forest" aria-hidden />
                {t.hero.badge}
              </div>

              <h1 className="mt-6 text-4xl leading-[1.1] font-bold tracking-tight text-[#1b241b] sm:text-5xl lg:text-[3.25rem]">
                <span className="block">{t.hero.titleTop}</span>
                <span className="-my-2 block w-full max-w-[300px] sm:max-w-[380px]">
                  <LiquidText
                    text="Study Hall"
                    tone="light"
                    align="left"
                    color="#d98400"
                    highlight="#ffffff"
                    accentColor="#1d321b"
                    fontSize={60}
                    viscosity={0.5}
                    ariaLabel={t.hero.titleItalic}
                    className="cursor-grab active:cursor-grabbing"
                  />
                </span>
                <span className="block">{t.hero.titleBottom}</span>
              </h1>

              <p className="mt-5 max-w-xl text-[16.5px] leading-[1.72] font-normal text-[#475047]">
                <span className="font-semibold text-forest-deep">{t.hero.descPrefix}</span>
                {t.hero.descMiddle}
                <span className="font-medium text-[#1b241b]">{t.hero.descHighlight}</span>
                {t.hero.descSuffix}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#plans"
                  className="press inline-flex items-center gap-3 rounded-full bg-forest py-1.5 pr-2 pl-6 text-sm font-semibold text-white shadow-md shadow-forest/20 hover:bg-forest-deep"
                >
                  <span>{t.hero.ctaPlans}</span>
                  <span className="grid size-9 place-items-center rounded-full bg-amber text-forest-deep">
                    <ArrowRight className="size-4" aria-hidden />
                  </span>
                </a>
                <a
                  href={`tel:+91${phone}`}
                  className="press inline-flex items-center gap-2 rounded-full border border-[#d6d3c9] bg-white px-6 py-3 text-sm font-semibold text-[#1b241b] hover:border-forest hover:bg-soft"
                >
                  <Phone className="size-4 text-forest" aria-hidden />
                  <span>
                    {t.hero.ctaCall} {phonePretty}
                  </span>
                </a>
              </div>
            </div>

            {/* Right Framed Photo with Organic Amber-Gold Backdrop & Floating Badges */}
            <div className="relative mx-auto w-full max-w-md lg:col-span-6 lg:max-w-none">
              <div className="relative mx-auto aspect-[4/3] w-full max-w-lg px-1 sm:px-0">
                {/* Amber-Gold Circular / Organic Glow Backdrop */}
                <div
                  className="absolute -top-3 right-0 bottom-3 left-3 rounded-[44%_56%_58%_42%/46%_42%_58%_54%] bg-amber sm:-top-4 sm:-right-3 sm:bottom-4 sm:left-6"
                  aria-hidden
                />
                {/* Main Real Reception Image */}
                <div className="relative z-10 h-full w-full overflow-hidden rounded-[1.75rem] border-4 border-white bg-soft shadow-xl sm:rounded-[2rem]">
                  <img
                    src="/library/real-reception-hd.jpg"
                    alt="Namrata Study Library front reception desk in Jamui"
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Circular Rotating/Stamped Pill Top-Right */}
                <div className="absolute -top-3 right-2 z-20 hidden rounded-full border-2 border-white bg-forest px-3.5 py-2 text-center text-[11px] font-bold tracking-wider text-white uppercase shadow-md sm:block">
                  {t.hero.hoursBadgeTop}
                  <span className="block text-[10px] font-medium text-amber">{t.hero.hoursBadgeBottom}</span>
                </div>

                {/* Floating Pills */}
                <div className="absolute right-3 bottom-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-amber px-3 py-1 text-[11px] font-bold text-forest-deep shadow-md sm:right-4 sm:bottom-3 sm:gap-2 sm:px-4 sm:py-1.5 sm:text-xs">
                  <Sparkles className="size-3 sm:size-3.5" aria-hidden />
                  {t.hero.pillPeaceful}
                </div>
                <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-forest px-3 py-1 text-[11px] font-bold text-white shadow-md sm:top-auto sm:bottom-3 sm:left-2 sm:gap-2 sm:px-4 sm:py-1.5 sm:text-xs">
                  <AirVent className="size-3 text-amber sm:size-3.5" aria-hidden />
                  {t.hero.pillZones}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* AMBER-GOLD MARQUEE RIBBON */}
        <div className="overflow-hidden border-y border-amber/40 bg-amber py-3.5 text-forest-deep" aria-label="Key amenities">
          <div className="ribbon-track items-center gap-8 text-sm font-extrabold tracking-wide uppercase sm:text-base">
            {[...t.ribbon, ...t.ribbon, ...t.ribbon].map((tag, i) => (
              <span key={`${tag}-${i}`} className="inline-flex shrink-0 items-center gap-6">
                <span>{tag}</span>
                <Sparkles className="size-4 shrink-0 text-forest-deep" aria-hidden />
              </span>
            ))}
          </div>
        </div>

        {/* FACILITIES SECTION */}
        <section id="facilities" className="bg-white py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-xs font-bold tracking-widest text-forest uppercase">{t.facilities.eyebrow}</p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#1b241b] sm:text-4xl">
                  <span className="font-accent-italic text-amber">{t.facilities.titleItalic}</span>{" "}
                  {t.facilities.titleRest}
                </h2>
              </div>
              <a
                href="#contact"
                className="press inline-flex items-center gap-3 rounded-full bg-forest py-1.5 pr-1.5 pl-5 text-xs font-semibold text-white hover:bg-forest-deep"
              >
                <span>{t.facilities.checkAvail}</span>
                <span className="grid size-8 place-items-center rounded-full bg-amber text-forest-deep">
                  <ArrowRight className="size-3.5" aria-hidden />
                </span>
              </a>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {t.facilities.items.map((item, idx) => {
                const Icon = FACILITY_ICONS[idx] ?? Wifi;
                return (
                  <article
                    key={item.title}
                    className="group flex flex-col rounded-2xl border border-[#e7e4db] bg-soft p-6 transition-all duration-200 hover:-translate-y-1 hover:border-amber/60 hover:bg-white hover:shadow-lg"
                  >
                    <div className="grid size-12 place-items-center rounded-full bg-white text-forest shadow-xs ring-1 ring-[#e6e3da]">
                      <Icon className="size-5 text-forest" aria-hidden />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-[#1b241b]">{item.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-[#5c635b]">{item.detail}</p>
                    <a
                      href={item.href}
                      className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-forest-deep group-hover:text-amber"
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRight className="size-3.5" aria-hidden />
                    </a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* OUR LEADERSHIP / DIRECTOR SECTION */}
        <section id="director" className="border-t border-[#e7e4db] bg-soft py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div>
              <p className="text-xs font-bold tracking-widest text-forest uppercase">{t.director.eyebrow}</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#1b241b] sm:text-4xl">
                {t.director.titlePrefix}{" "}
                <span className="font-accent-italic text-amber">{t.director.titleItalic}</span>
              </h2>
            </div>

            <div className="mt-8 grid items-center gap-8 rounded-3xl border border-[#e3dfd4] bg-white p-6 shadow-sm sm:grid-cols-12 sm:gap-10 sm:p-8">
              <div className="mx-auto w-full max-w-[240px] sm:col-span-5 sm:max-w-[300px] lg:col-span-4">
                <div className="aspect-[1067/1474] overflow-hidden rounded-2xl border-2 border-amber/70 bg-[#0b1f3a] shadow-md">
                  <img
                    src="/assets/aistudio/image_177da7f7.png"
                    alt="Niraj Kumar — Director, Namrata Study Library"
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>

              <div className="sm:col-span-7 lg:col-span-8">
                <p className="text-xs font-bold tracking-widest text-amber-deep uppercase">{t.director.role}</p>
                <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1b241b] sm:text-3xl">
                  {t.director.name}
                </h3>
                <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-forest sm:text-base">
                  <Scale className="size-4 shrink-0 text-amber-deep" aria-hidden />
                  <span>{t.director.subtitle}</span>
                </p>
                <div className="my-5 h-px w-full bg-[#e7e4db]" />
                <p className="max-w-2xl text-[15px] leading-relaxed text-[#475047] sm:text-base">
                  {t.director.bio}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* DARK FOREST GREEN ABOUT SECTION */}
        <section id="about" className="bg-forest py-16 text-white sm:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="relative mx-auto w-full max-w-md lg:col-span-5">
              <div className="relative aspect-square overflow-hidden rounded-full border-8 border-amber bg-forest-deep shadow-2xl">
                <img
                  src="/library/real-hall-hd.jpg"
                  alt="Rows of study desks inside Namrata Study Library"
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              {/* Floating Dark Green & Gold Pill Tags */}
              <div className="mt-5 flex flex-wrap justify-center gap-2 lg:mt-4">
                {t.about.tags.map((tag, idx) => (
                  <span
                    key={tag}
                    className={
                      idx % 2 === 0
                        ? "rounded-full bg-amber px-3.5 py-1 text-xs font-bold text-forest-deep"
                        : "rounded-full bg-forest-mid px-3.5 py-1 text-xs font-semibold text-white ring-1 ring-white/20"
                    }
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-bold tracking-widest text-amber uppercase">{t.about.eyebrow}</p>
              <h2 className="mt-2 text-3xl leading-tight font-extrabold sm:text-4xl">
                {t.about.titlePrefix}{" "}
                <span className="font-accent-italic text-amber">{t.about.titleItalic}</span>
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80">{t.about.body}</p>

              {/* 3 Amber Metrics */}
              <div className="mt-8 grid grid-cols-3 gap-2.5 border-y border-white/15 py-5 sm:gap-4 sm:py-6">
                {t.about.metrics.map((metric) => (
                  <div key={metric.label}>
                    <p className="text-lg font-extrabold text-amber sm:text-3xl">{metric.value}</p>
                    <p className="mt-1 text-[11px] leading-snug text-white/75 sm:text-xs">{metric.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-6">
                <a
                  href="#contact"
                  className="press inline-flex items-center gap-3 rounded-full bg-amber py-1.5 pr-2 pl-6 text-sm font-bold text-forest-deep hover:bg-amber-soft"
                >
                  <span>{t.about.cta}</span>
                  <span className="grid size-8 place-items-center rounded-full bg-forest text-white">
                    <ArrowRight className="size-4" aria-hidden />
                  </span>
                </a>
                <span className="font-accent-italic text-3xl text-amber">
                  {lang === "hi" ? "नम्रता" : "Namrata"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 6 STUDY ESSENTIALS PILL STRIP */}
        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-bold tracking-widest text-forest uppercase">{t.essentials.eyebrow}</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#1b241b] sm:text-4xl">
                <span className="font-accent-italic text-amber">{t.essentials.titleItalic}</span>
                <br />
                {t.essentials.titleBottom}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {t.essentials.items.map((item, idx) => {
                const Icon = ESSENTIAL_ICONS[idx] ?? Wifi;
                return (
                  <div
                    key={item.label}
                    className="flex flex-col items-center rounded-[2rem] border border-[#e7e4db] bg-soft px-4 py-6 text-center transition-colors hover:border-amber/70 hover:bg-white"
                  >
                    <div className="grid size-14 place-items-center rounded-full bg-white text-forest shadow-xs ring-1 ring-[#e6e3da]">
                      <Icon className="size-6 text-forest" aria-hidden />
                    </div>
                    <p className="mt-4 text-lg font-extrabold text-[#1b241b]">{item.stat}</p>
                    <p className="mt-0.5 text-xs font-medium text-[#5c635b]">{item.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2x2 STUDY SPACES GALLERY */}
        <section id="spaces" className="border-t border-[#efede6] bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-xs font-bold tracking-widest text-forest uppercase">{t.spaces.eyebrow}</p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#1b241b] sm:text-4xl">
                  {t.spaces.titlePrefix} <span className="font-accent-italic text-amber">{t.spaces.titleItalic}</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openGalleryPhoto(SPACE_IMAGES.length)}
                className="press inline-flex items-center gap-3 rounded-full bg-forest py-1.5 pr-1.5 pl-5 text-xs font-semibold text-white hover:bg-forest-deep"
              >
                <span>{t.spaces.viewPoster}</span>
                <span className="grid size-8 place-items-center rounded-full bg-amber text-forest-deep">
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </span>
              </button>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {SPACE_IMAGES.map((img, idx) => {
                const copy = t.spaces.items[idx];
                return (
                  <article
                    key={img.src}
                    className="group overflow-hidden rounded-3xl border border-[#e7e4db] bg-soft p-4 transition-all hover:border-amber/60 hover:bg-white hover:shadow-lg"
                  >
                    <button
                      type="button"
                      onClick={() => openGalleryPhoto(idx)}
                      className="block w-full overflow-hidden rounded-2xl bg-white text-left"
                      aria-label={`Zoom image: ${copy.title}`}
                    >
                      <img
                        src={img.src}
                        alt={img.alt}
                        className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                    <div className="mt-4 flex items-end justify-between gap-4 px-1 pb-1">
                      <div>
                        <div className="flex flex-wrap gap-1.5">
                          {copy.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-amber px-2.5 py-0.5 text-[11px] font-bold text-forest-deep"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <h3 className="mt-2.5 text-base font-bold text-[#1b241b] sm:text-lg">{copy.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => openGalleryPhoto(idx)}
                        aria-label={`Open ${copy.title}`}
                        className="grid size-10 shrink-0 place-items-center rounded-full bg-forest text-white transition-colors group-hover:bg-amber group-hover:text-forest-deep"
                      >
                        <ArrowUpRight className="size-4" aria-hidden />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* DAILY SCHEDULE & HOUSE RULES */}
        <section id="routine" className="border-t border-[#efede6] bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-bold tracking-widest text-forest uppercase">{t.routine.eyebrow}</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#1b241b] sm:text-4xl">
                {t.routine.titleStart} <span className="font-accent-italic text-amber">{t.routine.titleItalic}</span>{" "}
                {t.routine.titleEnd}
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {/* Left Card: Daily Hall Schedule */}
              <div className="rounded-3xl border border-[#e7e4db] bg-soft p-6 sm:p-8">
                <div className="flex items-center gap-3.5 border-b border-[#e2dfd4] pb-5">
                  <span className="grid size-12 place-items-center rounded-full bg-amber text-forest-deep shadow-xs">
                    <Clock className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-xl font-extrabold text-[#1b241b]">{t.routine.scheduleTitle}</h3>
                    <p className="text-xs font-medium text-[#5c635b]">{t.routine.scheduleSub}</p>
                  </div>
                </div>
                <ol className="mt-6 space-y-5">
                  {t.routine.schedule.map((slot) => (
                    <li key={slot.time} className="border-l-2 border-amber pl-4">
                      <span className="text-xs font-bold tracking-wide text-forest uppercase">{slot.time}</span>
                      <p className="mt-0.5 text-base font-bold text-[#1b241b]">{slot.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#5c635b]">{slot.desc}</p>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Right Card: House Rules */}
              <div className="rounded-3xl border border-[#e7e4db] bg-soft p-6 sm:p-8">
                <div className="flex items-center gap-3.5 border-b border-[#e2dfd4] pb-5">
                  <span className="grid size-12 place-items-center rounded-full bg-amber text-forest-deep shadow-xs">
                    <ShieldCheck className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-xl font-extrabold text-[#1b241b]">{t.routine.rulesTitle}</h3>
                    <p className="text-xs font-medium text-[#5c635b]">{t.routine.rulesSub}</p>
                  </div>
                </div>
                <ul className="mt-6 space-y-5">
                  {t.routine.rules.map((rule) => (
                    <li key={rule.title} className="border-l-2 border-forest pl-4">
                      <span className="text-xs font-bold tracking-wide text-amber-deep uppercase">{rule.tag}</span>
                      <p className="mt-0.5 text-base font-bold text-[#1b241b]">{rule.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#5c635b]">{rule.desc}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* DARK FOREST GREEN SEAT PLANS */}
        <section id="plans" className="bg-forest py-16 text-white sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-xs font-bold tracking-widest text-amber uppercase">{t.plans.eyebrow}</p>
                <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                  {t.plans.titlePrefix} <span className="font-accent-italic text-amber">{t.plans.titleItalic}</span>
                </h2>
              </div>
              <a
                href="#contact"
                className="press inline-flex items-center gap-3 rounded-full bg-amber py-1.5 pr-1.5 pl-5 text-xs font-bold text-forest-deep hover:bg-amber-soft"
              >
                <span>{t.plans.askFee}</span>
                <span className="grid size-8 place-items-center rounded-full bg-forest text-white">
                  <ArrowRight className="size-3.5" aria-hidden />
                </span>
              </a>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {t.plans.items.map((plan) => {
                const isGold = plan.highlighted;
                return (
                  <article
                    key={plan.id}
                    className={`flex flex-col rounded-3xl p-6 transition-transform duration-200 hover:-translate-y-1 sm:p-7 ${
                      isGold
                        ? "bg-amber text-forest-deep shadow-2xl ring-2 ring-amber-soft"
                        : "border border-white/15 bg-forest-mid/80 text-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span
                          className={`inline-block rounded-full px-3 py-0.5 text-[11px] font-bold uppercase ${
                            isGold ? "bg-forest text-amber" : "bg-white/10 text-amber"
                          }`}
                        >
                          {plan.badge}
                        </span>
                        <h3 className="mt-3 text-xl font-extrabold">{plan.name}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectPlanAndScroll(plan.id)}
                        aria-label={`Enquire for ${plan.name}`}
                        className={`grid size-10 shrink-0 place-items-center rounded-full ${
                          isGold ? "bg-forest text-white" : "bg-amber text-forest-deep"
                        }`}
                      >
                        <ArrowUpRight className="size-4" aria-hidden />
                      </button>
                    </div>

                    <div className={`mt-4 flex items-baseline gap-2 border-b pb-5 ${isGold ? "border-forest/20" : "border-white/15"}`}>
                      <span className={`text-4xl font-extrabold ${isGold ? "text-forest-deep" : "text-amber"}`}>
                        {plan.headline}
                      </span>
                      <span className={`text-sm font-medium ${isGold ? "text-forest-deep/80" : "text-white/70"}`}>
                        / {plan.sub}
                      </span>
                    </div>

                    <ul className="mt-5 flex-1 space-y-3">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-sm">
                          <span
                            className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${
                              isGold ? "bg-forest text-amber" : "bg-amber text-forest-deep"
                            }`}
                          >
                            <Check className="size-3" strokeWidth={3} aria-hidden />
                          </span>
                          <span className={isGold ? "font-medium text-forest-deep" : "text-white/90"}>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => selectPlanAndScroll(plan.id)}
                      className={`press mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold ${
                        isGold
                          ? "bg-forest text-white hover:bg-forest-deep"
                          : "bg-amber text-forest-deep hover:bg-amber-soft"
                      }`}
                    >
                      <Armchair className="size-4" aria-hidden />
                      {plan.cta}
                    </button>
                  </article>
                );
              })}
            </div>

            <p className="mt-6 text-center text-xs text-white/75">{t.plans.footnote}</p>
          </div>
        </section>

        {/* CONTACT & SEAT ENQUIRY SECTION */}
        <section id="contact" className="bg-white py-16 sm:py-22">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold tracking-widest text-forest uppercase">{t.contact.eyebrow}</p>
              <h2 className="mt-2 text-3xl leading-tight font-extrabold text-[#1b241b] sm:text-4xl">
                {t.contact.titleStart} <span className="font-accent-italic text-amber">{t.contact.titleItalic}</span>
                <br />
                {t.contact.titleEnd}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#5c635b]">{t.contact.desc}</p>

              <ul className="mt-7 space-y-4">
                <li className="flex items-center gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber text-forest-deep">
                    <Phone className="size-4" aria-hidden />
                  </span>
                  <a href={`tel:+91${phone}`} className="text-sm font-bold text-[#1b241b] hover:text-forest">
                    +91 {phonePretty}
                  </a>
                </li>
                <li className="flex items-center gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber text-forest-deep">
                    <Clock className="size-4" aria-hidden />
                  </span>
                  <span className="text-sm font-medium text-[#3b423b]">{t.contact.hoursLine}</span>
                </li>
                <li className="flex items-center gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber text-forest-deep">
                    <GraduationCap className="size-4" aria-hidden />
                  </span>
                  <span className="text-sm font-medium text-[#3b423b]">{t.contact.examsLine}</span>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber text-forest-deep">
                    <MapPin className="size-4" aria-hidden />
                  </span>
                  <span className="pt-2 text-sm font-medium text-[#3b423b]">{place}</span>
                </li>
              </ul>

              <div className="mt-7 flex flex-wrap gap-2.5">
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="press inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-bold text-white hover:bg-forest-deep"
                >
                  {t.contact.whatsappBtn}
                </a>
                <a
                  href={MAP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="press inline-flex items-center gap-2 rounded-full border border-[#d6d3c9] px-5 py-2.5 text-xs font-bold text-[#1b241b] hover:bg-soft"
                >
                  <MapPin className="size-3.5" aria-hidden />
                  {t.contact.mapsBtn}
                </a>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="press inline-flex items-center gap-2 rounded-full border border-[#d6d3c9] px-5 py-2.5 text-xs font-bold text-[#1b241b] hover:bg-soft"
                >
                  {t.contact.instaBtn}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setTranslatorOpen(true);
                  }}
                  className="press inline-flex items-center gap-2 rounded-full border border-amber bg-amber/15 px-5 py-2.5 text-xs font-bold text-forest-deep hover:bg-amber"
                >
                  <Languages className="size-3.5 text-forest" aria-hidden />
                  {t.contact.voiceHelpBtn}
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="rounded-3xl border border-[#e7e4db] bg-soft p-6 sm:p-8 lg:col-span-7"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-bold text-[#1b241b]">
                  {t.contact.formName}
                  <input
                    type="text"
                    required
                    placeholder={t.contact.formNamePh}
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#e0ddd2] bg-white px-4 py-3 text-sm font-medium text-[#1b241b] placeholder:text-[#9a9e97]"
                  />
                </label>

                <label className="block text-xs font-bold text-[#1b241b]">
                  {t.contact.formPhone}
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder={t.contact.formPhonePh}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#e0ddd2] bg-white px-4 py-3 text-sm font-medium text-[#1b241b] placeholder:text-[#9a9e97]"
                  />
                </label>

                <label className="block text-xs font-bold text-[#1b241b]">
                  {t.contact.formCourse}
                  <select
                    value={form.course}
                    onChange={(e) => setForm({ ...form, course: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#e0ddd2] bg-white px-4 py-3 text-sm font-medium text-[#1b241b]"
                  >
                    {t.contact.courses.map((course) => (
                      <option key={course} value={course}>
                        {course}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-bold text-[#1b241b]">
                  {t.contact.formPlan}
                  <select
                    value={form.plan}
                    onChange={(e) => setForm({ ...form, plan: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#e0ddd2] bg-white px-4 py-3 text-sm font-medium text-[#1b241b]"
                  >
                    {t.plans.items.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} ({plan.headline})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="mt-4 block text-xs font-bold text-[#1b241b]">
                {t.contact.formNote}
                <textarea
                  rows={4}
                  placeholder={t.contact.formNotePh}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#e0ddd2] bg-white px-4 py-3 text-sm font-medium text-[#1b241b] placeholder:text-[#9a9e97]"
                />
              </label>

              {error ? <p className="mt-3 text-xs font-semibold text-red-700">{error}</p> : null}

              {sentEnquiry ? (
                <div className="mt-4 rounded-2xl border border-forest/25 bg-white p-4 text-xs text-forest-deep">
                  <p className="font-bold">
                    {t.contact.savedTitle} {sentEnquiry.name}
                  </p>
                  <p className="mt-1 text-[#5c635b]">{t.contact.savedDesc}</p>
                  <a
                    href={whatsappSubmittedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-amber px-4 py-2 font-bold text-forest-deep"
                  >
                    {t.contact.sendWa} <ArrowRight className="size-3.5" aria-hidden />
                  </a>
                </div>
              ) : null}

              <button
                type="submit"
                className="press mt-5 inline-flex items-center gap-3 rounded-full bg-forest py-1.5 pr-1.5 pl-6 text-sm font-bold text-white hover:bg-forest-deep"
              >
                <span>{t.contact.submitBtn}</span>
                <span className="grid size-8 place-items-center rounded-full bg-amber text-forest-deep">
                  <Send className="size-3.5" aria-hidden />
                </span>
              </button>
            </form>
          </div>
        </section>

        {/* DARK FOREST GREEN INTERACTIVE FAQ SECTION */}
        <section id="faq" className="bg-forest py-16 text-white sm:py-22">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-bold tracking-widest text-amber uppercase">{t.faq.eyebrow}</p>
              <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                {t.faq.titlePrefix} <span className="font-accent-italic text-amber">{t.faq.titleItalic}</span>
              </h2>
            </div>

            <div className="mt-10 space-y-3.5">
              {t.faq.items.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className={`overflow-hidden rounded-2xl transition-colors ${
                      isOpen
                        ? "bg-amber text-forest-deep shadow-lg"
                        : "border border-white/12 bg-forest-mid/70 text-white hover:border-white/25"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        playTapSound();
                        setOpenFaq(isOpen ? -1 : idx);
                      }}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold sm:px-6 sm:text-base"
                    >
                      <span>{faq.q}</span>
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-black/10">
                        {isOpen ? <Minus className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
                      </span>
                    </button>
                    {isOpen ? (
                      <div className="px-5 pb-5 text-xs leading-relaxed font-medium text-forest-deep/90 sm:px-6 sm:text-sm">
                        {faq.a}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECOND AMBER-GOLD RIBBON */}
        <div className="overflow-hidden border-y border-amber/40 bg-amber py-3.5 text-forest-deep" aria-hidden="true">
          <div className="ribbon-track items-center gap-8 text-sm font-extrabold tracking-wide uppercase sm:text-base">
            {[...t.ribbon, ...t.ribbon, ...t.ribbon].map((tag, i) => (
              <span key={`bottom-${tag}-${i}`} className="inline-flex shrink-0 items-center gap-6">
                <span>{tag}</span>
                <Sparkles className="size-4 shrink-0 text-forest-deep" />
              </span>
            ))}
          </div>
        </div>
      </main>

      {/* CLEAN FOOTER */}
      <footer className="bg-white text-[#1b241b]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e7e4db] pb-8">
            <h2 className="text-3xl font-extrabold sm:text-4xl">
              {t.footer.headingStart} <span className="font-accent-italic text-amber">{t.footer.headingItalic}</span>{" "}
              {t.footer.headingEnd}
            </h2>
            <a
              href={`tel:+91${phone}`}
              onClick={() => playTapSound()}
              className="press inline-flex shrink-0 items-center gap-3 rounded-full bg-forest py-1.5 pr-1.5 pl-5 text-xs font-bold whitespace-nowrap text-white hover:bg-forest-deep"
            >
              <span>{t.footer.callBtn}</span>
              <span className="grid size-8 place-items-center rounded-full bg-amber text-forest-deep">
                <Phone className="size-3.5" aria-hidden />
              </span>
            </a>
          </div>

          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-1">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center overflow-hidden rounded-xl bg-[#12110e] p-1 shadow-xs ring-1 ring-[#c4a35a]/45">
                  <img src="/namrata-logo-mark.png" alt="Namrata Library logo" className="size-full object-contain" />
                </span>
                <span className="text-lg font-extrabold">{lang === "hi" ? "नम्रता" : "Namrata"}</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#5c635b]">{t.footer.blurb}</p>
            </div>

            <div>
              <p className="text-xs font-bold tracking-wider text-amber-deep uppercase">{t.footer.navTitle}</p>
              <ul className="mt-3 space-y-2 text-xs font-medium text-[#3b423b]">
                {t.nav.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="hover:text-forest">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-bold tracking-wider text-amber-deep uppercase">{t.footer.contactTitle}</p>
              <ul className="mt-3 space-y-2 text-xs text-[#3b423b]">
                <li>
                  <a href={`tel:+91${phone}`} className="font-bold text-forest hover:underline">
                    +91 {phonePretty}
                  </a>
                </li>
                <li>
                  <a
                    href={MAP_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-start gap-1.5 hover:text-forest hover:underline"
                  >
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-forest" aria-hidden />
                    <span>{place}</span>
                  </a>
                </li>
                <li>{t.footer.hoursDaily}</li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-bold tracking-wider text-amber-deep uppercase">{t.footer.quickTitle}</p>
              <p className="mt-3 text-xs leading-relaxed text-[#5c635b]">{t.footer.quickDesc}</p>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noreferrer"
                className="press mt-3 inline-flex items-center gap-2 rounded-full bg-amber px-4 py-2 text-xs font-bold text-forest-deep"
              >
                {t.footer.quickWa}
                <ArrowRight className="size-3.5" aria-hidden />
              </a>
            </div>
          </div>
        </div>

        <div className="bg-forest px-4 pt-4 pb-20 text-xs text-white/85 sm:pb-4">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 sm:px-2">
            <p>© {year} {t.footer.rights}</p>
            <p className="text-amber">{t.footer.motto}</p>
          </div>
        </div>
      </footer>

      {/* LIGHTBOX MODAL */}
      <div
        className={`veil fixed inset-0 z-50 grid place-items-center bg-forest-deep/92 p-4 ${
          photoIndex !== null ? "show" : "pointer-events-none"
        }`}
        role="dialog"
        aria-modal="true"
        aria-hidden={photoIndex === null}
        aria-label={photoIndex === null ? "Gallery preview" : allGalleryPhotos[photoIndex].alt}
      >
        {photoIndex !== null ? (
          <>
            <button
              type="button"
              className="press absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white text-forest-deep shadow-md"
              onClick={() => setPhotoIndex(null)}
              aria-label="Close gallery photo"
            >
              <X className="size-5" />
            </button>
            <button
              type="button"
              className="press absolute top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-amber text-forest-deep shadow-md"
              aria-label="Previous photo"
              onClick={() =>
                setPhotoIndex((i) => (i === null ? null : (i + allGalleryPhotos.length - 1) % allGalleryPhotos.length))
              }
            >
              <ArrowRight className="size-5 rotate-180" />
            </button>
            <figure className="max-h-full max-w-4xl">
              <img
                src={allGalleryPhotos[photoIndex].src}
                alt={allGalleryPhotos[photoIndex].alt}
                className="max-h-[75vh] w-full rounded-2xl object-contain shadow-2xl"
              />
              <figcaption className="mt-3 text-center text-sm font-medium text-white/90">
                {allGalleryPhotos[photoIndex].caption}
              </figcaption>
            </figure>
            <button
              type="button"
              className="press absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-amber text-forest-deep shadow-md"
              aria-label="Next photo"
              onClick={() => setPhotoIndex((i) => (i === null ? null : (i + 1) % allGalleryPhotos.length))}
            >
              <ArrowRight className="size-5" />
            </button>
          </>
        ) : null}
      </div>

      {/* LIVE HINDI <-> ENGLISH VOICE TRANSLATOR MODAL */}
      <LiveTranslator open={translatorOpen} onClose={() => setTranslatorOpen(false)} uiLang={lang} />
      </div>

      {/* BOTTOM FLOATING EN / हिं & VOICE DOCK */}
      {!loaderVisible ? (
        <div
          className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-full border border-amber/40 bg-forest/95 p-1.5 text-white shadow-xl shadow-forest-deep/25 backdrop-blur-sm sm:right-6 sm:bottom-6"
          role="region"
          aria-label="Language and Voice Controls"
        >
          <div
            className="inline-flex items-center rounded-full border border-white/15 bg-white/10 p-0.5 text-xs font-bold"
            role="group"
            aria-label="Language switch"
          >
            <button
              type="button"
              onClick={() => switchLanguage("en")}
              className={`rounded-full px-3 py-1.5 transition-colors ${
                lang === "en" ? "bg-amber text-forest-deep shadow-xs" : "text-white/85 hover:text-white"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => switchLanguage("hi")}
              className={`rounded-full px-3 py-1.5 transition-colors ${
                lang === "hi" ? "bg-amber text-forest-deep shadow-xs" : "text-white/85 hover:text-white"
              }`}
            >
              हिं
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              setTranslatorOpen(true);
            }}
            aria-label={t.hero.ctaVoice}
            title={t.hero.ctaVoice}
            className="press inline-flex items-center gap-1.5 rounded-full bg-amber px-3.5 py-1.5 text-xs font-bold text-forest-deep shadow-xs hover:bg-amber-soft"
          >
            <Languages className="size-3.5" aria-hidden />
            <span>{t.topbar.translateShort}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
