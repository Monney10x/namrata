import { useEffect, useState, type FormEvent } from "react";
import { readDesk } from "@/lib/library-desk";
import { Link } from "@tanstack/react-router";
import {
  AirVent,
  Armchair,
  ArrowRight,
  BookOpen,
  Cctv,
  Clock,
  GraduationCap,
  Library,
  MapPin,
  Menu,
  Phone,
  Send,
  Wifi,
  X,
} from "lucide-react";

const PLACE = "Near MBS Mall, Jhajha Bus Stand, Jamui, Bihar";
const PHONE = "9341377075";
const PHONE_PRETTY = "93413 77075";
const WHATSAPP = `https://wa.me/91${PHONE}?text=${encodeURIComponent("Namaste, mujhe Namrata Study Library mein seat chahiye.")}`;
const MAP = "https://www.google.com/maps/search/?api=1&query=MBS%20Mall%20Jhajha%20Bus%20Stand%20Jamui";

const PERKS = [
  { icon: Wifi, title: "High-speed Wi-Fi", detail: "For classes, tests, and the files you need at the desk." },
  { icon: Cctv, title: "CCTV security", detail: "The hall is on camera while you study." },
  { icon: Armchair, title: "Comfortable seating", detail: "Bright desks, and a chair you can use for a long paper." },
  { icon: AirVent, title: "AC and non-AC", detail: "Ask which row you want. Both are open." },
  { icon: Library, title: "A peaceful hall", detail: "Study, focus, discipline. That is the room." },
];

const NAV = [
  { href: "#home", label: "Home" },
  { href: "#letter", label: "The hall" },
  { href: "#facilities", label: "Facilities" },
  { href: "#gallery", label: "Gallery" },
  { href: "#fees", label: "Seats" },
  { href: "#contact", label: "Write to me" },
];

const PLANS = [
  {
    id: "day",
    name: "Day seat",
    length: "One day",
    detail: "Walk in if a desk is free. I keep a few for students who only need today.",
  },
  {
    id: "month",
    name: "Monthly seat",
    length: "30 days",
    detail: "Your carrel, your lamp, the same quiet row. This is how most of my students stay.",
  },
  {
    id: "season",
    name: "Exam season",
    length: "90 days",
    detail: "One desk through the whole paper cycle. I do not move you once the season starts.",
  },
  {
    id: "year",
    name: "Full year",
    length: "12 months",
    detail: "For the student who treats this hall as their workplace. I hold the seat all year.",
  },
];

const PHOTOS = [
  { src: "/library/real-reception-hd.jpg", alt: "Namrata Library reception desk and wall board", caption: "The front desk" },
  { src: "/library/real-hall-hd.jpg", alt: "The study hall with rows of desks and chairs", caption: "The study hall" },
];

const DAY = [
  { time: "6:00 am", title: "I open the shutters", detail: "Lights on, water filled, desks wiped before the first student." },
  { time: "8:00 am", title: "The hall fills", detail: "School and exam students take their own seats. I stop new talk at the door." },
  { time: "2:00 pm", title: "A quieter stretch", detail: "Good for long answers. I keep the fans low and the aisle clear." },
  { time: "11:00 pm", title: "I close", detail: "Last lamp off at night. The hall opens again before sunrise." },
];

const RULES = [
  { title: "One student, one desk", detail: "I do not double a seat. Your books stay where you left them." },
  { title: "Phones stay silent", detail: "Calls happen outside. Inside, the only sound I allow is pages." },
  { title: "No food on the carrel", detail: "Water is at my desk. Eat before you sit, not over your notes." },
  { title: "The row stays still", detail: "If you need to leave, you leave quietly. I will keep your place." },
];

type Enquiry = {
  name: string;
  phone: string;
  course: string;
  plan: string;
  note: string;
};

const EMPTY: Enquiry = {
  name: "",
  phone: "",
  course: "Competitive exams",
  plan: "month",
  note: "",
};

export function LibrarySite() {
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<number | null>(null);
  const [form, setForm] = useState<Enquiry>(EMPTY);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [phone, setPhone] = useState(PHONE);
  const [pretty, setPretty] = useState(PHONE_PRETTY);
  const [place, setPlace] = useState(PLACE);

  useEffect(() => {
    readDesk()
      .then((remote) => {
        if (!remote.payload) return;
        const parsed = JSON.parse(remote.payload) as { config?: { phone?: string; place?: string } };
        const digits = parsed.config?.phone?.replace(/\D/g, "").slice(-10);
        if (digits && /^[6-9]\d{9}$/.test(digits)) {
          setPhone(digits);
          setPretty(`${digits.slice(0, 5)} ${digits.slice(5)}`);
        }
        if (parsed.config?.place?.trim()) setPlace(parsed.config.place.trim());
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const top = window.scrollY;
        const next = top > 8;
        setScrolled((current) => (current === next ? current : next));
        const height = document.documentElement.scrollHeight - window.innerHeight;
        const value = height > 0 ? Math.min(100, Math.round((top / height) * 100)) : 0;
        setProgress((current) => (current === value ? current : value));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (photo === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPhoto(null);
      if (event.key === "ArrowRight") setPhoto((index) => (index === null ? index : (index + 1) % PHOTOS.length));
      if (event.key === "ArrowLeft")
        setPhoto((index) => (index === null ? index : (index + PHOTOS.length - 1) % PHOTOS.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [photo]);

  function choosePlan(id: string) {
    setForm((current) => ({ ...current, plan: id }));
    setSent(false);
    document.querySelector("#contact")?.scrollIntoView({ behavior: "smooth" });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const name = form.name.trim();
    const phone = form.phone.replace(/\s+/g, "");
    if (name.length < 2) {
      setError("Write your name so I know who is coming.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("I need a 10-digit mobile number.");
      return;
    }
    const entry = { ...form, name, phone, at: new Date().toISOString() };
    const previous = JSON.parse(localStorage.getItem("namrata-enquiries") || "[]");
    localStorage.setItem("namrata-enquiries", JSON.stringify([entry, ...previous].slice(0, 20)));
    setError("");
    setSent(true);
    setForm(EMPTY);
  }

  return (
    <div className="min-h-svh bg-paper text-fg">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 bg-ink/20">
        <div className="h-full bg-gold" style={{ width: `${progress}%` }} />
      </div>

      <header
        className={`sticky top-0 z-40 border-b text-cream transition-colors duration-300 ${
          scrolled ? "border-white/10 bg-ink/95" : "border-transparent bg-ink"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <a href="#home" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-gold text-ink">
              <BookOpen className="size-5" aria-hidden />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-lg tracking-wide">Namrata</span>
              <span className="block text-xs tracking-wide text-gold">Study Library</span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} className="text-sm text-mist transition-colors hover:text-gold">
                {item.label}
              </a>
            ))}
          </nav>
          <a
            href={`tel:+91${phone}`}
            className="press hidden items-center gap-2 text-sm text-cream md:inline-flex"
          >
            <Phone className="size-4 text-gold" aria-hidden />
            {pretty}
          </a>
          <a
            href="#contact"
            className="press hidden rounded-full bg-gold px-4 py-2 text-sm font-medium text-ink md:inline-flex md:items-center md:gap-2"
          >
            <Send className="size-4" aria-hidden />
            Write to me
          </a>
          <Link to="/admin" className="text-sm font-medium text-gold">
            Admin
          </Link>
          <button
            type="button"
            className="press grid size-11 place-items-center rounded-full text-cream md:hidden"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <div className={`menu-panel md:hidden ${open ? "open" : ""}`}>
          <div>
            <nav className="border-t border-white/10 px-4 py-2" aria-label="Mobile">
              <Link to="/admin" className="block py-3 text-base text-gold">
                Admin
              </Link>
              {NAV.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="block py-3 text-base text-cream"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </a>
              ))}
              <a href={`tel:+91${phone}`} className="block py-3 text-base text-gold" onClick={() => setOpen(false)}>
                Call {pretty}
              </a>
            </nav>
          </div>
        </div>
      </header>

      <main>
        <section id="home" className="bg-ink text-cream">
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-12 md:gap-12 md:py-16">
            <div className="order-2 md:order-1 md:col-span-5">
              <p className="rise text-xs tracking-[0.22em] text-gold">JHAJHA BUS STAND · JAMUI</p>
              <span className="hero-line mt-4 block h-px w-16 bg-gold" />
              <h1 className="rise mt-5 font-display text-4xl leading-[1.05] sm:text-5xl" style={{ animationDelay: "90ms" }}>
                The desk is ready.
              </h1>
              <p className="rise mt-4 max-w-sm text-base leading-relaxed text-mist" style={{ animationDelay: "170ms" }}>
                Come sit for ten minutes. If the hall feels right, the seat is yours.
              </p>
              <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "250ms" }}>
                <a href="#letter" className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-5 py-3 font-medium text-ink">
                  <Library className="size-4" aria-hidden />
                  Walk the hall
                  <ArrowRight className="size-4" aria-hidden />
                </a>
                <a href={`tel:+91${phone}`} className="press inline-flex min-h-11 items-center gap-2 rounded-full border border-cream/40 px-5 py-3 font-medium text-cream">
                  <Phone className="size-4" aria-hidden />
                  {pretty}
                </a>
              </div>
            </div>
            <div className="stage order-1 md:order-2 md:col-span-7">
            <div className="shot slab overflow-hidden rounded-card">
              <img
                src="/library/real-reception-hd.jpg"
                alt="Namrata Library reception and the wall board"
                className="hero-still aspect-[3/2] w-full object-cover"
              />
            </div>
            </div>
          </div>
        </section>

        <section id="letter" className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 md:grid-cols-2">
          <div className="stage">
          <div className="shot slab slab-still reveal overflow-hidden rounded-card">
            <img src="/library/real-hall-hd.jpg" alt="Rows of study desks in the hall" className="aspect-[3/2] w-full object-contain" loading="lazy" decoding="async" />
          </div>
          </div>
          <div className="reveal" style={{ transitionDelay: "80ms" }}>
            <p className="text-xs tracking-wide text-gold-deep">From the owner</p>
            <h2 className="mt-2 text-balance font-display text-3xl leading-snug md:text-4xl">यहाँ पढ़ाई होती है। बात नहीं।</h2>
            <p className="mt-4 text-base leading-relaxed text-fg">
              झाझा बस स्टैंड पर, MBS Mall के पास, मैंने Namrata Study Library एक ही वजह से खोली। बोर्ड हो या प्रतियोगी परीक्षा, दोनों को एक शांत डेस्क चाहिए। यही हॉल है।
            </p>
            <p className="mt-4 text-base leading-relaxed text-fg">
              सीट पर रोशनी रहती है, वाई-फाई और CCTV लगे हैं, और AC तथा नॉन-AC दोनों पंक्तियाँ खुली हैं। मैं फ्रंट डेस्क पर रहती हूँ। सीट लेने से पहले दस मिनट बैठ कर देख लीजिए। जो जगह पढ़ने दे, वही रखिए।
            </p>
            <p className="mt-6 font-display text-2xl">— Namrata</p>
          </div>
        </section>

        <section id="facilities" className="mx-auto max-w-6xl px-4 pb-8">
          <div className="reveal mb-8">
            <p className="text-xs tracking-wide text-gold-deep">What you get</p>
            <h2 className="text-balance font-display text-3xl leading-snug md:text-4xl">Admission is open</h2>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {PERKS.map((perk, index) => (
              <li
                key={perk.title}
                className={`tilt lift reveal rounded-card border border-line bg-cream p-5 ${index < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}
                style={{ transitionDelay: `${index * 70}ms` }}
              >
                <perk.icon className="pop size-5 text-gold-deep" aria-hidden />
                <h3 className="mt-3 font-display text-2xl">{perk.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{perk.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:grid-cols-2">
          <div>
            <p className="reveal text-xs tracking-wide text-gold-deep">A day with me</p>
            <h2 className="reveal text-balance font-display text-3xl leading-snug md:text-4xl">6 in the morning to 11 at night</h2>
            <ol className="mt-8 space-y-6">
              {DAY.map((item, index) => (
                <li key={item.time} className="reveal flex gap-4" style={{ transitionDelay: `${index * 70}ms` }}>
                  <span className="w-24 shrink-0 font-display text-xl text-gold-deep">{item.time}</span>
                  <span>
                    <span className="block font-medium">{item.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted">{item.detail}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <p className="reveal text-xs tracking-wide text-gold-deep">House rules</p>
            <h2 className="reveal text-balance font-display text-3xl leading-snug md:text-4xl">What I ask of you</h2>
            <ul className="mt-8 space-y-4">
              {RULES.map((rule, index) => (
                <li
                  key={rule.title}
                  className="tilt reveal rounded-card border border-line bg-cream p-4"
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <p className="font-medium">{rule.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{rule.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="stats" className="reveal bg-ink text-cream">
          <ul className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
            <li className="text-center">
              <Wifi className="pop mx-auto size-6 text-gold" aria-hidden />
              <p className="mt-2 font-display text-3xl">Wi-Fi</p>
              <p className="text-sm text-mist">High speed, at the desk</p>
            </li>
            <li className="text-center">
              <Cctv className="pop mx-auto size-6 text-gold" aria-hidden />
              <p className="mt-2 font-display text-3xl">CCTV</p>
              <p className="text-sm text-mist">The hall stays watched</p>
            </li>
            <li className="text-center">
              <MapPin className="pop mx-auto size-6 text-gold" aria-hidden />
              <p className="mt-2 font-display text-3xl">Jhajha</p>
              <p className="text-sm text-mist">Bus stand, near MBS Mall</p>
            </li>
            <li className="text-center">
              <AirVent className="pop mx-auto size-6 text-gold" aria-hidden />
              <p className="mt-2 font-display text-3xl">AC</p>
              <p className="text-sm text-mist">And a non-AC row</p>
            </li>
          </ul>
        </section>

        <section id="gallery" className="mx-auto max-w-6xl px-4 py-20">
          <div className="reveal mb-6">
            <p className="text-xs tracking-wide text-gold-deep">Look inside</p>
            <h2 className="text-balance font-display text-3xl leading-snug md:text-4xl">The rooms I actually have</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {PHOTOS.map((item, index) => (
              <button
                key={item.src}
                type="button"
                className="shot tilt reveal press rounded-card text-left"
                style={{ transitionDelay: `${index * 60}ms` }}
                onClick={() => setPhoto(index)}
              >
                <img src={item.src} alt={item.alt} className="aspect-[3/2] w-full object-contain" />
                <span className="mt-2 block text-sm text-muted">{item.caption}</span>
              </button>
            ))}
          </div>
        </section>

        <section id="fees" className="bg-cream">
          <div className="mx-auto max-w-6xl px-4 py-20">
            <div className="reveal">
              <p className="text-xs tracking-wide text-gold-deep">Seats</p>
              <h2 className="text-balance font-display text-3xl leading-snug md:text-4xl">Tell me how long you want to stay</h2>
              <p className="mt-3 max-w-xl leading-relaxed text-muted">
                I quote the fee at the desk, after you have seen the seat. I will not put a wrong number on this page.
              </p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {PLANS.map((plan, index) => (
                <article
                  key={plan.id}
                  className="tilt lift reveal flex flex-col rounded-card border border-line bg-paper p-5"
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-2xl">{plan.name}</h3>
                    <span className="text-sm text-gold-deep">{plan.length}</span>
                  </div>
                  <p className="mt-3 flex-1 leading-relaxed text-muted">{plan.detail}</p>
                  <button
                    type="button"
                    className="press mt-5 inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium"
                    onClick={() => choosePlan(plan.id)}
                  >
                    <Armchair className="size-4 text-gold-deep" aria-hidden />
                    Ask me for this seat
                    <ArrowRight className="size-4" aria-hidden />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="reveal bg-ink px-4 py-14 text-cream">
          <div className="mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-2">
            <div className="stage">
            <img
              src="/library/poster-hd.jpg"
              alt="Namrata Library admission poster. Near MBS Mall, Jhajha Bus Stand, Jamui. Mobile 9341377075."
              className="slab slab-still mx-auto w-full max-w-md rounded-card"
              loading="lazy"
              decoding="async"
            />
            </div>
            <div>
              <p className="text-xs tracking-[0.22em] text-gold">ADMISSION OPEN</p>
              <h2 className="mt-3 font-display text-3xl leading-snug md:text-4xl">Study. Focus. Discipline.</h2>
              <p className="mt-4 max-w-md leading-relaxed text-mist">
                Wi-Fi, CCTV, comfortable seats, and both AC and non-AC rows. Find us at {place}.
              </p>
              <a href={`tel:+91${phone}`} className="press mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-5 py-3 font-medium text-ink">
                <Phone className="size-4" aria-hidden />
                Call {pretty}
              </a>
            </div>
          </div>
        </section>

        <section id="contact" className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-2">
          <div className="reveal">
            <p className="text-xs tracking-wide text-gold-deep">Come in</p>
            <h2 className="text-balance font-display text-3xl leading-snug md:text-4xl">Sit with me for ten minutes</h2>
            <p className="mt-4 leading-relaxed text-muted">
              The desk is at {place}. Call before you come and I will keep a seat to show you.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden />
                {place}
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden />
                <a href={`tel:+91${phone}`} className="font-medium">
                  {pretty}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden />
                I open at 6 in the morning and close at 11 at night
              </li>
              <li className="flex items-start gap-3">
                <GraduationCap className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden />
                Boards, school work, and competitive exams
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`https://wa.me/91${phone}?text=${encodeURIComponent("Namaste, mujhe Namrata Study Library mein seat chahiye.")}`}
                className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-[#12110e] px-5 py-3 text-sm font-medium text-cream"
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
              <a
                href={MAP}
                className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-cream"
                target="_blank"
                rel="noreferrer"
              >
                <MapPin className="size-4" aria-hidden />
                Open the map
              </a>
              <a
                href="https://www.instagram.com/namratalibrary/"
                className="press inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 py-3 text-sm font-medium"
                target="_blank"
                rel="noreferrer"
              >
                Instagram
              </a>
            </div>
          </div>

          <form onSubmit={submit} className="tilt reveal rounded-card border border-line bg-cream p-5" style={{ transitionDelay: "80ms" }}>
            <h3 className="font-display text-2xl">Write to me</h3>
            <p className="mt-1 text-sm text-muted">I save this on your phone so you can show it at my desk.</p>
            <label className="mt-4 block text-sm">
              Name
              <input
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-3"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                autoComplete="name"
                required
              />
            </label>
            <label className="mt-3 block text-sm">
              Mobile
              <input
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-3"
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                inputMode="numeric"
                autoComplete="tel"
                placeholder="10-digit number"
                required
              />
            </label>
            <label className="mt-3 block text-sm">
              Preparing for
              <select
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-3"
                value={form.course}
                onChange={(event) => setForm({ ...form, course: event.target.value })}
              >
                <option>Competitive exams</option>
                <option>Board exams</option>
                <option>School studies</option>
                <option>College</option>
              </select>
            </label>
            <label className="mt-3 block text-sm">
              Seat
              <select
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-3"
                value={form.plan}
                onChange={(event) => setForm({ ...form, plan: event.target.value })}
              >
                {PLANS.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 block text-sm">
              Note for me
              <textarea
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-3"
                rows={3}
                value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })}
              />
            </label>
            {error ? <p className="mt-3 text-sm text-gold-deep">{error}</p> : null}
            {sent ? <p className="mt-3 text-sm">Saved. Show this to me when you walk in.</p> : null}
            <button type="submit" className="press mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-5 py-3 font-medium text-ink">
              <Send className="size-4" aria-hidden />
              Leave a note
            </button>
          </form>
        </section>
      </main>

      <footer className="bg-ink px-4 py-10 text-center text-sm text-mist">
        <p className="font-display text-2xl text-cream">Namrata Study Library</p>
        <p className="mt-2">{place}</p>
        <p className="mt-1">
          <a href={`tel:+91${phone}`} className="text-gold">
            {pretty}
          </a>
        </p>
      </footer>

      <div
        className={`veil fixed inset-0 z-50 grid place-items-center bg-ink/90 p-4 ${photo !== null ? "show" : "pointer-events-none"}`}
        role="dialog"
        aria-modal="true"
        aria-hidden={photo === null}
        aria-label={photo === null ? "Photo" : PHOTOS[photo].alt}
      >
        {photo !== null ? (
          <>
            <button
              type="button"
              className="press absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-cream text-ink"
              onClick={() => setPhoto(null)}
              aria-label="Close photo"
            >
              <X />
            </button>
            <button
              type="button"
              className="press absolute top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-cream text-ink"
              aria-label="Previous photo"
              onClick={() => setPhoto((index) => (index === null ? index : (index + PHOTOS.length - 1) % PHOTOS.length))}
            >
              <ArrowRight className="rotate-180" />
            </button>
            <figure className="max-h-full max-w-4xl">
              <img src={PHOTOS[photo].src} alt={PHOTOS[photo].alt} className="max-h-[70vh] w-full rounded-card object-contain" />
              <figcaption className="mt-3 text-center text-sm text-mist">{PHOTOS[photo].caption}</figcaption>
            </figure>
            <button
              type="button"
              className="press absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-cream text-ink"
              aria-label="Next photo"
              onClick={() => setPhoto((index) => (index === null ? index : (index + 1) % PHOTOS.length))}
            >
              <ArrowRight />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
