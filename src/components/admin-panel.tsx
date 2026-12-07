import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Armchair,
  Bell,
  BookOpen,
  Calendar,
  Clock,
  CreditCard,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Trash2,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import {
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  type User,
} from "firebase/auth";
import { auth, googleAuthProvider } from "@/lib/firebase";
import {
  ADMIN_ID_DOMAIN,
  checkIsAdmin,
  createOrAuthorizeAdminId,
  formatAdminIdLabel,
  listAdminUsers,
  readDeskFromFirestore,
  removeAdminUser,
  resolveAdminLoginEmail,
  saveDeskToFirestore,
  subscribeDeskFromFirestore,
  type AdminUserEntry,
} from "@/lib/library-desk-firebase";
import { FirebaseErrorBoundary } from "@/components/firebase-error-boundary";

type Shift = "Morning" | "Afternoon" | "Evening" | "Night";

const SEATS = 100;

const SHIFTS: { id: Shift; time: string; bar: string }[] = [
  { id: "Morning", time: "6:00 am – 12:00 pm", bar: "bg-[#c4a35a]" },
  { id: "Afternoon", time: "12:00 pm – 6:00 pm", bar: "bg-[#c4a35a]" },
  { id: "Evening", time: "6:00 pm – 9:00 pm", bar: "bg-[#c4a35a]" },
  { id: "Night", time: "9:00 pm – 6:00 am", bar: "bg-[#7a5a24]" },
];

const PLANS: { id: string; label: string; time: string; shifts: Shift[] }[] = [
  { id: "Morning", label: "Morning shift", time: "6:00 am – 12:00 pm", shifts: ["Morning"] },
  { id: "Afternoon", label: "Afternoon shift", time: "12:00 pm – 6:00 pm", shifts: ["Afternoon"] },
  { id: "Evening", label: "Evening shift", time: "6:00 pm – 9:00 pm", shifts: ["Evening"] },
  { id: "12", label: "12 hour shift", time: "6:00 am – 6:00 pm", shifts: ["Morning", "Afternoon"] },
  { id: "15", label: "15 hour shift", time: "6:00 am – 9:00 pm", shifts: ["Morning", "Afternoon", "Evening"] },
  { id: "All", label: "All shift", time: "24 hours", shifts: ["Morning", "Afternoon", "Evening", "Night"] },
];

function applyPlan(planId: string, seat: string, plans: DeskConfig["plans"] = PLANS) {
  const plan = plans.find((item) => item.id === planId) ?? plans[0];
  const picks = { Morning: false, Afternoon: false, Evening: false, Night: false } as Record<Shift, boolean>;
  const seats = { Morning: seat, Afternoon: seat, Evening: seat, Night: seat } as Record<Shift, string>;
  for (const shift of plan.shifts) picks[shift] = true;
  return { picks, seats };
}

function planName(member: Member, plans: DeskConfig["plans"] = PLANS) {
  const ids = places(member).map((hold) => hold.shift);
  const hit = plans.find((plan) => plan.shifts.length === ids.length && plan.shifts.every((shift) => ids.includes(shift)));
  return hit?.label ?? `${ids.length} shift`;
}

function defaultConfig(): DeskConfig {
  return {
    at: 0,
    phone: "9341377075",
    place: "Near MBS Mall, Jhajha Bus Stand, Jamui, Bihar",
    shifts: SHIFTS.map((shift) => ({ id: shift.id, label: `${shift.id} shift`, time: shift.time })),
    plans: PLANS.map((plan) => ({ id: plan.id, label: plan.label, time: plan.time, shifts: [...plan.shifts] })),
  };
}

function configOf(raw?: DeskConfig): DeskConfig {
  const base = defaultConfig();
  if (!raw) return base;
  return {
    at: raw.at || 0,
    phone: (raw.phone || base.phone).replace(/\D/g, "").slice(-10) || base.phone,
    place: raw.place?.trim() || base.place,
    shifts: base.shifts.map((shift) => {
      const hit = raw.shifts?.find((item) => item.id === shift.id);
      return { id: shift.id, label: hit?.label?.trim() || shift.label, time: hit?.time?.trim() || shift.time };
    }),
    plans: base.plans.map((plan) => {
      const hit = raw.plans?.find((item) => item.id === plan.id);
      const shifts = (hit?.shifts ?? plan.shifts).filter((id): id is Shift => base.shifts.some((shift) => shift.id === id));
      return { id: plan.id, label: hit?.label?.trim() || plan.label, time: hit?.time?.trim() || plan.time, shifts: shifts.length ? shifts : plan.shifts };
    }),
  };
}

function prettyPhone(phone: string) {
  const digits = phone.replace(/\D/g, "").slice(-10);
  return digits.length === 10 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : phone;
}

const DeskContext = createContext<DeskConfig>(defaultConfig());
function useDesk() {
  return useContext(DeskContext);
}
type View =
  | "guide"
  | "dashboard"
  | "members"
  | "seats"
  | "shifts"
  | "payments"
  | "renewals"
  | "notifications"
  | "whatsapp"
  | "reports"
  | "settings"
  | "trash";

type Hold = { shift: Shift; seat: number };

type Member = {
  id: number;
  name: string;
  phone: string;
  seat: number;
  shift: Shift;
  holds?: Hold[];
  expiry: string;
  joined?: string;
  address?: string;
  idProof?: string;
  idNumber?: string;
};

type Payment = {
  id: number;
  name: string;
  phone: string;
  amount: number;
  mode: "Cash" | "UPI";
  date: string;
  status: "Confirmed" | "Pending";
};

type Slip = {
  no: string;
  name: string;
  phone: string;
  seat: number;
  shift: string;
  amount: number;
  mode: string;
  paidOn: string;
  from: string;
  till: string;
};

type Notice = { id: number; text: string; at: string };

type Trash = {
  id: number;
  kind: "member" | "payment";
  deletedOn: string;
  member?: Member;
  payment?: Payment;
};

type Attendance = {
  id: number;
  memberId: number;
  date: string;
  status: "Present" | "Absent";
  at: string;
};

type DeskConfig = {
  at: number;
  phone: string;
  place: string;
  shifts: { id: Shift; label: string; time: string }[];
  plans: { id: string; label: string; time: string; shifts: Shift[] }[];
};

type Data = {
  version: number;
  members: Member[];
  payments: Payment[];
  notices: Notice[];
  attendance: Attendance[];
  trash: Trash[];
  cashTotal: number;
  cashCount: number;
  upiTotal: number;
  upiCount: number;
  seats: { Morning: number; Afternoon: number; Evening: number; Night: number };
  config?: DeskConfig;
  former?: Member[];
};

const NAV: { id: View; label: string; icon: typeof Users }[] = [
  { id: "guide", label: "Guide", icon: CircleHelp },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "members", label: "Members", icon: Users },
  { id: "seats", label: "Seat Management", icon: Armchair },
  { id: "shifts", label: "Shift Management", icon: Clock },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "renewals", label: "Renewal / Expiry", icon: Calendar },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "whatsapp", label: "WhatsApp Messages", icon: MessageCircle },
  { id: "reports", label: "Reports", icon: Wallet },
  { id: "settings", label: "Settings", icon: Settings },
];

function dayStamp(offset: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}

function daysLeft(expiry: string) {
  const end = new Date(`${expiry}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((end.getTime() - today.getTime()) / 86400000);
}

function addMonth(iso: string) {
  const date = new Date(`${iso}T12:00:00`);
  const day = date.getDate();
  date.setMonth(date.getMonth() + 1);
  if (date.getDate() !== day) date.setDate(0);
  return date.toISOString().slice(0, 10);
}

function monthBefore(iso: string) {
  const date = new Date(`${iso}T12:00:00`);
  const day = date.getDate();
  date.setMonth(date.getMonth() - 1);
  if (date.getDate() !== day) date.setDate(0);
  return date.toISOString().slice(0, 10);
}

function places(member: Member): Hold[] {
  const rows = (member.holds ?? []).filter((hold) => SHIFTS.some((item) => item.id === hold.shift) && hold.seat >= 1 && hold.seat <= SEATS);
  if (rows.length) {
    const seen = new Set<Shift>();
    return rows.filter((hold) => (seen.has(hold.shift) ? false : (seen.add(hold.shift), true)));
  }
  return [{ shift: member.shift, seat: member.seat }];
}

function placeText(member: Member) {
  const rows = places(member);
  return `${rows.length} shift · ${rows.map((hold) => `${hold.shift} ${hold.seat}`).join(" · ")}`;
}

function seatTaken(members: Member[], shift: Shift, seat: number, exceptId?: number) {
  return members.some(
    (member) => member.id !== exceptId && (stillIn(member.expiry) || held(member.expiry)) && places(member).some((hold) => hold.shift === shift && hold.seat === seat),
  );
}

function monthSpan(from: string, to: string) {
  let count = 0;
  let cursor = from;
  while (cursor < to && count < 36) {
    cursor = addMonth(cursor);
    count += 1;
  }
  return Math.max(count, 1);
}

function addMonths(iso: string, count: number) {
  let cursor = iso;
  for (let index = 0; index < Math.max(count, 1); index += 1) cursor = addMonth(cursor);
  return cursor;
}

function payFor(member: Member, payment: Payment) {
  if (payment.phone) return payment.phone === member.phone && payment.name === member.name;
  return payment.name === member.name;
}

function withHolds(member: Member, holds: Hold[]): Member {
  const first = holds[0];
  return { ...member, holds, shift: first.shift, seat: first.seat };
}

function stillIn(expiry: string) {
  return daysLeft(expiry) > 0;
}

function held(expiry: string) {
  return daysLeft(expiry) <= 0;
}

function pretty(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function slipOf(member: Member, payment: Payment): Slip {
  return {
    no: `NSL-${String(payment.id).slice(-6)}`,
    name: member.name,
    phone: member.phone,
    seat: member.seat,
    shift: placeText(member),
    amount: payment.amount,
    mode: payment.mode,
    paidOn: payment.date,
    from: member.joined || monthBefore(member.expiry),
    till: member.expiry,
  };
}

function downloadSlip(slip: Slip) {
  const lines = [
    "Namrata Study Library, Jamui",
    `Receipt ${slip.no}`,
    "",
    `Name: ${slip.name}`,
    `Phone: ${slip.phone}`,
    `Seat: ${slip.seat}`,
    `Shift: ${slip.shift}`,
    `Paid: Rs ${slip.amount}  ${slip.mode}`,
    `Paid on: ${pretty(slip.paidOn)}`,
    `From: ${pretty(slip.from)}`,
    `Till: ${pretty(slip.till)}`,
    "",
    "This slip shows the fee was received.",
  ];
  const file = new Blob([makePdf(lines)], { type: "application/pdf" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `receipt-${slip.no}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}

function rupee(value: number) {
  return `₹ ${Math.round(value).toLocaleString("en-IN")}`;
}

function booksOf(payments: Payment[]) {
  const confirmed = payments.filter((payment) => payment.status === "Confirmed");
  const waiting = payments.filter((payment) => payment.status === "Pending");
  const sum = (rows: Payment[]) => rows.reduce((total, payment) => total + Number(payment.amount || 0), 0);
  const cashRows = confirmed.filter((payment) => payment.mode === "Cash");
  const upiRows = confirmed.filter((payment) => payment.mode === "UPI");
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const cash = sum(cashRows);
  const upi = sum(upiRows);
  return {
    cash,
    upi,
    total: cash + upi,
    cashCount: cashRows.length,
    upiCount: upiRows.length,
    monthTotal: sum(confirmed.filter((payment) => payment.date.startsWith(month))),
    pendingAmount: sum(waiting),
    pendingCount: waiting.length,
  };
}

function empty(): Data {
  return {
    version: 2,
    members: [],
    payments: [],
    notices: [],
    attendance: [],
    trash: [],
    former: [],
    cashTotal: 0,
    cashCount: 0,
    upiTotal: 0,
    upiCount: 0,
    seats: { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 },
  };
}

function normalize(raw: unknown): Data {
  const fallback = empty();
  if (!raw || typeof raw !== "object") return fallback;
  const parsed = raw as Data;
  if (parsed.version !== 2) return fallback;
  if (!Array.isArray(parsed.members) || !Array.isArray(parsed.payments)) return fallback;
  parsed.seats = {
    Morning: parsed.seats?.Morning ?? 0,
    Afternoon: parsed.seats?.Afternoon ?? 0,
    Evening: parsed.seats?.Evening ?? 0,
    Night: parsed.seats?.Night ?? 0,
  };
  parsed.notices = Array.isArray(parsed.notices) ? parsed.notices : [];
  parsed.attendance = Array.isArray(parsed.attendance) ? parsed.attendance : [];
  const trash = Array.isArray(parsed.trash) ? parsed.trash : [];
  parsed.trash = trash.filter((item) => item?.deletedOn && daysLeft(addMonth(item.deletedOn)) > 0);
  const archived = Array.isArray(parsed.former) ? parsed.former : [];
  for (const item of parsed.trash) {
    if (item.kind === "member" && item.member && !archived.some((member) => member.id === item.member?.id)) archived.push(item.member);
  }
  parsed.former = archived.filter((member) => !parsed.members.some((row) => row.id === member.id));
  return parsed;
}

function mergeDesk(local: Data, remote: Data): Data {
  const trash = [...remote.trash, ...local.trash].filter(
    (item, index, all) => all.findIndex((row) => row.id === item.id) === index,
  );
  const buriedMember = new Set(trash.filter((item) => item.kind === "member" && item.member).map((item) => item.member!.id));
  const buriedPay = new Set(trash.filter((item) => item.kind === "payment" && item.payment).map((item) => item.payment!.id));
  const members = new Map<number, Member>();
  for (const member of remote.members) if (!buriedMember.has(member.id)) members.set(member.id, member);
  for (const member of local.members) if (!buriedMember.has(member.id)) members.set(member.id, member);
  const payments = new Map<number, Payment>();
  for (const payment of remote.payments) if (!buriedPay.has(payment.id)) payments.set(payment.id, payment);
  for (const payment of local.payments) if (!buriedPay.has(payment.id)) payments.set(payment.id, payment);
  const attendance = new Map<number, Attendance>();
  for (const row of remote.attendance) attendance.set(row.id, row);
  for (const row of local.attendance) attendance.set(row.id, row);
  const former = new Map<number, Member>();
  for (const member of [...(remote.former ?? []), ...(local.former ?? [])]) former.set(member.id, member);
  for (const id of members.keys()) former.delete(id);
  return {
    ...local,
    members: [...members.values()],
    payments: [...payments.values()],
    attendance: [...attendance.values()].slice(0, 4000),
    trash,
    former: [...former.values()],
    notices: local.notices.length >= remote.notices.length ? local.notices : remote.notices,
    config: (local.config?.at ?? 0) >= (remote.config?.at ?? 0) ? local.config ?? remote.config : remote.config ?? local.config,
  };
}

const SPLASH_MS = 2200;

function DeskSplash() {
  const [left, setLeft] = useState(SPLASH_MS / 1000);
  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => {
      const gone = performance.now() - start;
      setLeft(Math.max(0, (SPLASH_MS - gone) / 1000));
    }, 80);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="relative grid min-h-svh place-items-center overflow-hidden bg-[#12110e] px-6 text-[#f6f3ec]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(196,163,90,0.18),transparent_58%)]" />
      <div className="relative w-full max-w-sm text-center">
        <img src="/favicon.svg" alt="" className="mx-auto size-20 rounded-[1.4rem] shadow-[0_0_0_1px_rgba(196,163,90,0.45)]" />
        <p className="mt-8 text-[11px] font-medium tracking-[0.32em] text-[#c4a35a]">NAMRATA</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Study Library</h1>
        <div className="mx-auto mt-4 h-px w-14 bg-[#c4a35a]" />
        <p className="mt-5 text-sm text-[#cfc6b8]">Jamui · Desk khul raha hai</p>
        <div className="mx-auto mt-4 h-[3px] w-44 overflow-hidden rounded-full bg-white/10" aria-hidden>
          <div className="desk-fill h-full rounded-full bg-[#c4a35a]" />
        </div>
        <p className="mt-3 text-xs tabular-nums tracking-[0.2em] text-[#c4a35a]">{left.toFixed(1)}s</p>
      </div>
    </div>
  );
}

export function AdminPanel() {
  return (
    <FirebaseErrorBoundary>
      <AdminDesk />
    </FirebaseErrorBoundary>
  );
}

function AdminDesk() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authInfo, setAuthInfo] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AdminUserEntry[]>([]);
  const [adminUsersLoaded, setAdminUsersLoaded] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const [view, setView] = useState<View>("dashboard");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Data>(empty);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState("");
  const [waText, setWaText] = useState("Namrata Library: {name}, aapka membership {date} ko khatam ho raha hai. Seat {seat}. Renew kar lijiye.");
  const [slip, setSlip] = useState<Slip | null>(null);
  const [renewId, setRenewId] = useState<number | null>(null);
  const skipSave = useRef(true);
  const dirty = useRef(false);
  const fromServer = useRef(false);
  const deskExistsRef = useRef(false);
  const lastSavedRef = useRef<Data | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const timer = window.setTimeout(() => setShown(true), SPLASH_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setUser(null);
        setIsAdmin(false);
        setReady(false);
        setAuthReady(true);
        return;
      }
      try {
        await nextUser.getIdToken();
        const allowed = await checkIsAdmin(nextUser);
        setUser(nextUser);
        setIsAdmin(allowed);
      } catch (err) {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !isAdmin || !user) return;
    let stop = false;
    let unsubSnapshot: (() => void) | null = null;

    readDeskFromFirestore()
      .then(async (remote) => {
        if (stop) return;
        if (!remote.exists || !remote.data) {
          const fresh = empty();
          await saveDeskToFirestore(null, fresh, user.uid, false);
          if (stop) return;
          deskExistsRef.current = true;
          lastSavedRef.current = fresh;
          fromServer.current = true;
          setData(fresh);
        } else {
          deskExistsRef.current = true;
          const next = normalize(remote.data);
          lastSavedRef.current = remote.data;
          if (remote.data.trash.length !== next.trash.length) {
            await saveDeskToFirestore(remote.data, next, user.uid, true);
            lastSavedRef.current = next;
          }
          fromServer.current = true;
          setData(next);
        }
        if (!stop) {
          setReady(true);
          unsubSnapshot = subscribeDeskFromFirestore((live) => {
            if (stop || dirty.current) return;
            const next = normalize(live);
            lastSavedRef.current = live;
            setData((current) => {
              if (JSON.stringify(current) === JSON.stringify(next)) return current;
              fromServer.current = true;
              return next;
            });
          });
        }
      })
      .catch((err) => {
        if (!stop) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      stop = true;
      if (unsubSnapshot) unsubSnapshot();
    };
  }, [authReady, isAdmin, user]);

  useEffect(() => {
    if (!authReady || !isAdmin || !user) {
      setAdminUsers([]);
      setAdminUsersLoaded(false);
      return;
    }
    let stop = false;
    listAdminUsers()
      .then((rows) => {
        if (!stop) {
          setAdminUsers(rows);
          setAdminUsersLoaded(true);
        }
      })
      .catch(() => {
        if (!stop) setAdminUsersLoaded(true);
      });
    return () => {
      stop = true;
    };
  }, [authReady, isAdmin, user]);

  useEffect(() => {
    if (!ready || !isAdmin || !user) return;
    if (skipSave.current) {
      skipSave.current = false;
      fromServer.current = false;
      return;
    }
    if (fromServer.current) {
      fromServer.current = false;
      return;
    }
    dirty.current = true;
    const timer = window.setTimeout(() => {
      const mine = dataRef.current;
      saveDeskToFirestore(lastSavedRef.current, mine, user.uid, deskExistsRef.current)
        .then(() => {
          deskExistsRef.current = true;
          lastSavedRef.current = mine;
        })
        .catch((err) => {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        })
        .finally(() => {
          dirty.current = false;
        });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [data, ready, isAdmin, user]);

  const dataRef = useRef(data);
  dataRef.current = data;

  function commit(recipe: (current: Data) => Data, message?: string) {
    const next = recipe(dataRef.current);
    dataRef.current = next;
    fromServer.current = false;
    dirty.current = true;
    setData(next);
    if (message) {
      setToast(message);
      window.setTimeout(() => setToast(""), 2200);
    }
  }

  function note(text: string) {
    setToast(text);
    window.setTimeout(() => setToast(""), 2200);
  }

  function remind(member: Member, custom?: string) {
    const phone = member.phone.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(phone)) {
      note(`${member.name} ka phone number sahi nahi hai`);
      return;
    }
    const template = custom?.trim() || "Namrata Library: {name}, aapka membership {date} ko khatam ho raha hai. Seat {seat}. Renew kar lijiye.";
    const body = template
      .replaceAll("{name}", member.name)
      .replaceAll("{seat}", placeText(member))
      .replaceAll("{date}", pretty(member.expiry));
    note(`WhatsApp khul gaya · ${member.name}`);
    const url = `https://wa.me/91${phone}?text=${encodeURIComponent(body)}`;
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) window.location.href = url;
  }

  function renew(member: Member, plan: { joined: string; expiry: string; holds: Hold[] }) {
    if (!plan.holds.length || !plan.joined || !plan.expiry || plan.expiry <= plan.joined) {
      note("Nayi date aur kam se kam ek seat chuno.");
      return false;
    }
    const blocked = plan.holds.find((hold) => seatTaken(dataRef.current.members, hold.shift, hold.seat, member.id));
    if (blocked) {
      note(`Seat ${blocked.seat} ${blocked.shift} full hai. Doosri seat chuno.`);
      return false;
    }
    commit(
      (current) => ({
        ...current,
        members: current.members.map((item) =>
          item.id === member.id ? withHolds({ ...item, joined: plan.joined, expiry: plan.expiry }, plan.holds) : item,
        ),
      }),
      `${member.name} ab ${pretty(plan.joined)} se ${pretty(plan.expiry)} tak`,
    );
    return true;
  }

  function moveSeat(member: Member, seat: number, shift: Shift, from?: Shift) {
    if (seatTaken(dataRef.current.members, shift, seat, member.id)) {
      note(`Seat ${seat} ${shift} full hai. Doosri seat chuno.`);
      return false;
    }
    let holds = places(member);
    if (from && from !== shift) holds = holds.filter((hold) => hold.shift !== from);
    holds = [...holds.filter((hold) => hold.shift !== shift), { shift, seat }];
    commit(
      (current) => ({
        ...current,
        members: current.members.map((row) => (row.id === member.id ? withHolds(row, holds) : row)),
      }),
      `${member.name} ab ${placeText(withHolds(member, holds))} par hai`,
    );
    return true;
  }

  function saveStudent(
    member: Member,
    draft: { name: string; phone: string; joined: string; expiry: string; fee: number; holds: Hold[]; address: string },
  ) {
    const phone = draft.phone.replace(/\D/g, "").slice(-10);
    if (draft.name.trim().length < 2 || !/^[6-9]\d{9}$/.test(phone)) {
      note("Naam aur 10 digit phone sahi likho.");
      return false;
    }
    if (!draft.holds.length) {
      note("Kam se kam ek shift rakho.");
      return false;
    }
    const blocked = draft.holds.find((hold) => seatTaken(dataRef.current.members, hold.shift, hold.seat, member.id));
    if (blocked) {
      note(`Seat ${blocked.seat} ${blocked.shift} full hai.`);
      return false;
    }
    commit((current) => {
      const nextMember = withHolds(
        { ...member, name: draft.name.trim(), phone, joined: draft.joined, expiry: draft.expiry, address: draft.address.trim() },
        draft.holds,
      );
      let payments = current.payments.map((payment) =>
        payFor(member, payment) ? { ...payment, name: nextMember.name, phone } : payment,
      );
      const confirmed = payments.filter((payment) => payment.phone === phone && payment.name === nextMember.name && payment.status === "Confirmed");
      const oldTotal = confirmed.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
      if (confirmed.length) {
        const latest = [...confirmed].sort((a, b) => b.date.localeCompare(a.date))[0];
        payments = payments.map((payment) =>
          payment.id === latest.id ? { ...payment, amount: Math.max(0, Number(latest.amount) + (draft.fee - oldTotal)) } : payment,
        );
      } else if (draft.fee > 0) {
        payments = [
          { id: Date.now(), name: nextMember.name, phone, amount: draft.fee, mode: "Cash" as const, date: draft.joined || dayStamp(0), status: "Confirmed" as const },
          ...payments,
        ];
      }
      return {
        ...current,
        members: current.members.map((row) => (row.id === member.id ? nextMember : row)),
        payments,
      };
    }, `${draft.name.trim()} har jagah update ho gaya`);
    return true;
  }

  function removeMember(member: Member) {
    commit(
      (current) => ({
        ...current,
        members: current.members.filter((item) => item.id !== member.id),
        former: [member, ...(current.former ?? []).filter((item) => item.id !== member.id)],
        trash: [{ id: Date.now(), kind: "member" as const, deletedOn: dayStamp(0), member }, ...(current.trash ?? [])],
      }),
      `${member.name} recycle bin mein chala gaya`,
    );
  }

  function removePayment(payment: Payment) {
    commit(
      (current) => ({
        ...current,
        payments: current.payments.filter((item) => item.id !== payment.id),
        trash: [{ id: Date.now(), kind: "payment" as const, deletedOn: dayStamp(0), payment }, ...(current.trash ?? [])],
      }),
      `${payment.name} ka payment recycle bin mein chala gaya`,
    );
  }

  function restoreTrash(item: Trash) {
    if (item.kind === "member" && item.member && stillIn(item.member.expiry)) {
      const taken = item.member
        ? places(item.member).some((hold) => seatTaken(dataRef.current.members, hold.shift, hold.seat))
        : false;
      if (taken) {
        note(`${item.member.name} ki koi seat full hai. Pehle use khali karo.`);
        return;
      }
    }
    commit((current) => ({
      ...current,
      trash: current.trash.filter((row) => row.id !== item.id),
      members:
        item.kind === "member" && item.member
          ? [item.member, ...current.members.filter((row) => row.id !== item.member?.id)]
          : current.members,
      former: item.kind === "member" && item.member ? (current.former ?? []).filter((row) => row.id !== item.member?.id) : current.former,
      payments:
        item.kind === "payment" && item.payment
          ? [item.payment, ...current.payments.filter((row) => row.id !== item.payment?.id)]
          : current.payments,
    }), "Wapas la diya");
  }

  function purgeTrash(item: Trash) {
    commit(
      (current) => ({ ...current, trash: current.trash.filter((row) => row.id !== item.id) }),
      "Hamesha ke liye hata diya",
    );
  }

  function verify(payment: Payment) {
    commit(
      (current) => ({
        ...current,
        payments: current.payments.map((item) => (item.id === payment.id ? { ...item, status: "Confirmed" } : item)),
      }),
      `${payment.name} payment confirmed`,
    );
  }

  const q = query.trim().toLowerCase();
  const members = useMemo(() => {
    if (!q) return data.members;
    return data.members.filter((member) =>
      `${member.name} ${member.phone} ${member.seat}`.toLowerCase().includes(q),
    );
  }, [data.members, q]);

  const expiring = data.members.filter((member) => {
    const left = daysLeft(member.expiry);
    return left > 0 && left <= 7;
  });
  const expired = data.members.filter((member) => !stillIn(member.expiry));
  const active = data.members.filter((member) => daysLeft(member.expiry) > 7).length;
  const pending = data.payments.filter((payment) => payment.status === "Pending");
  const books = useMemo(() => booksOf(data.payments), [data.payments]);
  const filled = useMemo(() => {
    const seats: Data["seats"] = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 };
    const seen = new Set<string>();
    for (const member of data.members) {
      if (!stillIn(member.expiry)) continue;
      for (const hold of places(member)) {
        const key = `${hold.shift}:${hold.seat}`;
        if (seen.has(key)) continue;
        seen.add(key);
        seats[hold.shift] += 1;
      }
    }
    return seats;
  }, [data.members]);
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  async function handleGoogleSignIn() {
    setSigningIn(true);
    setAuthError("");
    setAuthInfo("");
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setSigningIn(false);
    }
  }

  async function handlePasswordSignIn(event: FormEvent) {
    event.preventDefault();
    const rawId = loginEmail.trim();
    const email = resolveAdminLoginEmail(rawId);
    if (!email || !loginPassword) {
      setAuthError("Admin ID aur password dono bharein.");
      return;
    }
    setSigningIn(true);
    setAuthError("");
    setAuthInfo("");
    try {
      await signInWithEmailAndPassword(auth, email, loginPassword);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign-in failed";
      if (msg.includes("auth/operation-not-allowed")) {
        setAuthError("Firebase Console mein Email/Password provider abhi enable nahi hai.");
      } else if (msg.includes("auth/invalid-credential") || msg.includes("auth/wrong-password") || msg.includes("auth/user-not-found")) {
        if (!rawId.includes("@")) {
          setAuthError("Admin ID ya password galat hai. Pehli baar setup ke liye 'Sign in with Google' se login karke Settings mein Admin ID activate karein.");
        } else {
          setAuthError("Email ID ya password galat hai.");
        }
      } else {
        setAuthError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function handleResetPassword() {
    const email = loginEmail.trim();
    if (!email || !email.includes("@")) {
      setAuthError("Password reset link ke liye valid Email ID likhein.");
      return;
    }
    setSigningIn(true);
    setAuthError("");
    setAuthInfo("");
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthInfo(`Password reset link ${email} par bhej diya gaya hai.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Password reset email failed");
    } finally {
      setSigningIn(false);
    }
  }

  async function handleResendVerification() {
    if (!user) return;
    setSigningIn(true);
    setAuthError("");
    setAuthInfo("");
    try {
      await sendEmailVerification(user);
      setAuthInfo(`Verification email ${user.email ?? ""} par bhej diya gaya hai.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Verification email failed");
    } finally {
      setSigningIn(false);
    }
  }

  async function handleCheckVerified() {
    if (!user) return;
    setSigningIn(true);
    setAuthError("");
    setAuthInfo("");
    try {
      await user.reload();
      const current = auth.currentUser;
      if (current) {
        await current.getIdToken(true);
        const allowed = await checkIsAdmin(current);
        setUser(current);
        setIsAdmin(allowed);
        if (!current.emailVerified) {
          setAuthError("Email abhi verify nahi hua hai. Inbox/Spam check karke link open karein.");
        }
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Verification check failed");
    } finally {
      setSigningIn(false);
    }
  }

  if (!authReady || !shown) return <DeskSplash />;

  if (!user) {
    return (
      <div className="relative grid min-h-svh place-items-center overflow-hidden bg-[#12110e] px-6 py-8 text-[#f6f3ec]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(196,163,90,0.18),transparent_58%)]" />
        <div className="relative w-full max-w-sm rounded-3xl border border-[#c4a35a]/30 bg-[#1a1814] p-7 text-center shadow-2xl">
          <img src="/favicon.svg" alt="" className="mx-auto size-16 rounded-2xl shadow-[0_0_0_1px_rgba(196,163,90,0.45)]" />
          <p className="mt-5 text-[11px] font-medium tracking-[0.3em] text-[#c4a35a]">NAMRATA STUDY LIBRARY</p>
          <h1 className="mt-2 text-2xl font-semibold">Admin Desk Login</h1>
          <p className="mt-2 text-sm text-[#cfc6b8]">Apne admin ID aur password se login karein.</p>
          {authError ? <p className="mt-3 rounded-xl bg-rose-950/60 px-3 py-2 text-xs text-rose-200">{authError}</p> : null}
          {authInfo ? <p className="mt-3 rounded-xl bg-emerald-950/60 px-3 py-2 text-xs text-emerald-200">{authInfo}</p> : null}
          <form onSubmit={handlePasswordSignIn} className="mt-5 space-y-3 text-left">
            <label className="block text-xs text-[#cfc6b8]">
              Admin ID ya Email
              <input
                type="text"
                value={loginEmail}
                onChange={(event) => setLoginEmail(event.target.value)}
                placeholder="namrataadmin"
                autoComplete="username"
                className="mt-1 w-full rounded-xl border border-[#c4a35a]/25 bg-[#12110e] px-3 py-2.5 text-sm text-white outline-none focus:border-[#c4a35a]"
              />
            </label>
            <label className="block text-xs text-[#cfc6b8]">
              Password
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  value={loginPassword}
                  onChange={(event) => setLoginPassword(event.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-[#c4a35a]/25 bg-[#12110e] px-3 py-2.5 pr-14 text-sm text-white outline-none focus:border-[#c4a35a]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-2 px-2 text-xs text-[#c4a35a]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>
            <button
              type="submit"
              disabled={signingIn}
              className="w-full rounded-xl bg-[#c4a35a] px-4 py-3 text-sm font-semibold text-[#12110e] disabled:opacity-60"
            >
              {signingIn ? "Logging in..." : "Login"}
            </button>
            {loginEmail.includes("@") ? (
              <button
                type="button"
                disabled={signingIn}
                onClick={handleResetPassword}
                className="block w-full text-center text-xs text-[#c4a35a] underline disabled:opacity-60"
              >
                Password set / reset karein
              </button>
            ) : null}
          </form>
          <div className="my-4 flex items-center gap-3 text-xs text-[#cfc6b8]/70">
            <span className="h-px flex-1 bg-[#c4a35a]/20" />
            <span>ya</span>
            <span className="h-px flex-1 bg-[#c4a35a]/20" />
          </div>
          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleSignIn}
            className="w-full rounded-xl border border-[#c4a35a]/40 bg-white/5 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            Sign in with Google
          </button>
          <Link to="/" className="mt-4 inline-block text-xs text-[#cfc6b8] underline">
            Library homepage par wapas jaayein
          </Link>
        </div>
      </div>
    );
  }

  const isCustomAdminId = Boolean(user.email?.toLowerCase().endsWith(`@${ADMIN_ID_DOMAIN}`));

  if (!isAdmin && !user.emailVerified && !isCustomAdminId) {
    return (
      <div className="relative grid min-h-svh place-items-center overflow-hidden bg-[#12110e] px-6 text-[#f6f3ec]">
        <div className="relative w-full max-w-sm rounded-3xl border border-[#c4a35a]/30 bg-[#1a1814] p-7 text-center shadow-2xl">
          <p className="text-[11px] font-medium tracking-[0.3em] text-[#c4a35a]">EMAIL VERIFICATION</p>
          <h1 className="mt-2 text-2xl font-semibold">Email Verify Karein</h1>
          <p className="mt-2 text-sm text-[#cfc6b8]">
            Security ke liye <span className="text-white">{user.email ?? user.uid}</span> ko verify karna zaroori hai.
          </p>
          {authError ? <p className="mt-3 rounded-xl bg-rose-950/60 px-3 py-2 text-xs text-rose-200">{authError}</p> : null}
          {authInfo ? <p className="mt-3 rounded-xl bg-emerald-950/60 px-3 py-2 text-xs text-emerald-200">{authInfo}</p> : null}
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleCheckVerified}
              className="w-full rounded-xl bg-[#c4a35a] px-4 py-3 text-sm font-semibold text-[#12110e] disabled:opacity-60"
            >
              Maine verify kar liya — Continue
            </button>
            <button
              type="button"
              disabled={signingIn}
              onClick={handleResendVerification}
              className="w-full rounded-xl border border-[#c4a35a]/40 bg-white/5 px-4 py-2.5 text-sm text-white disabled:opacity-60"
            >
              Verification email bhejein
            </button>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="w-full rounded-xl border border-white/15 px-4 py-2.5 text-xs text-[#cfc6b8]"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="relative grid min-h-svh place-items-center overflow-hidden bg-[#12110e] px-6 text-[#f6f3ec]">
        <div className="relative w-full max-w-sm rounded-3xl border border-[#c4a35a]/30 bg-[#1a1814] p-7 text-center shadow-2xl">
          <p className="text-[11px] font-medium tracking-[0.3em] text-[#c4a35a]">ACCESS RESTRICTED</p>
          <h1 className="mt-2 text-2xl font-semibold">Admin Permission Nahi Hai</h1>
          <p className="mt-2 text-sm text-[#cfc6b8]">
            Signed in as <span className="text-white">{formatAdminIdLabel(user.email) || user.uid}</span>. Yeh account admin ke liye authorized nahi hai.
          </p>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="mt-6 w-full rounded-xl bg-[#c4a35a] px-4 py-3 text-sm font-semibold text-[#12110e]"
          >
            Doosre account se login karein
          </button>
          <Link to="/" className="mt-4 inline-block text-xs text-[#cfc6b8] underline">
            Library homepage par wapas jaayein
          </Link>
        </div>
      </div>
    );
  }

  if (!ready) return <DeskSplash />;

  return (
    <DeskContext.Provider value={configOf(data.config)}>
    <div className="desk-bg min-h-svh text-[#1a1814]">
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-[#c4a35a]/25 bg-[#12110e] text-[#cfc6b8] ${menu ? "" : "hidden lg:flex"}`}>
        <div className="flex items-center gap-3 px-5 py-5 text-white">
          <BookOpen className="size-6" />
          <span>
            <span className="block font-semibold">Namrata Library</span>
            <span className="block text-xs text-slate-400">Admin Panel</span>
          </span>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setView(item.id);
                setMenu(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${
                view === item.id ? "bg-[#c4a35a] text-[#12110e]" : "hover:bg-white/5"
              }`}
            >
              <item.icon className="size-4" />
              {item.label}
              {item.id === "notifications" && expiring.length > 0 ? (
                <span className="ml-auto grid size-5 place-items-center rounded-full bg-rose-500 text-[10px] text-white">
                  {expiring.length}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
        <div className="m-3 flex items-center gap-3 rounded-2xl bg-white/5 p-3">
          <span className="grid size-10 place-items-center rounded-full bg-[#c4a35a] text-sm font-semibold text-[#12110e]">AD</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-white">{user.displayName || formatAdminIdLabel(user.email) || "Admin"}</span>
            <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-400">
              <Link to="/" className="hover:text-white">
                Library
              </Link>
              <button type="button" onClick={() => signOut(auth)} className="flex items-center gap-1 hover:text-white">
                <LogOut className="size-3" /> Sign out
              </button>
            </div>
          </span>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-[#e4ddd2] bg-[#fffdf8]/95 px-4 py-3">
          <button type="button" className="rounded-lg border px-3 py-2 text-sm lg:hidden" onClick={() => setMenu((open) => !open)}>
            Menu
          </button>
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2 text-slate-500">
            <Search className="size-4 shrink-0" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, phone, seat no..."
              className="w-full bg-transparent text-sm text-slate-800 outline-none"
            />
          </label>
          <span className="hidden items-center gap-2 rounded-xl border px-3 py-2 text-sm text-slate-600 lg:flex">
            <Calendar className="size-4" /> {today}
          </span>
          <button type="button" className="relative shrink-0 rounded-xl border p-2" onClick={() => setView("notifications")}>
            <Bell className="size-4" />
            {expiring.length > 0 ? (
              <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-rose-500 text-[10px] text-white">
                {Math.min(expiring.length, 9)}
              </span>
            ) : null}
          </button>
          {view === "trash" ? null : (
            <button
              type="button"
              onClick={() => setView("trash")}
              className="relative inline-flex shrink-0 items-center gap-1.5 rounded-xl border bg-[#12110e] px-2.5 py-2 text-xs text-white"
            >
              <Trash2 className="size-3.5" />
              <span className="hidden sm:inline">Bin</span>
              {(data.trash ?? []).length > 0 ? (
                <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-rose-600 text-[10px]">{data.trash.length}</span>
              ) : null}
            </button>
          )}
        </header>
        <div className="flex gap-2 overflow-x-auto border-b border-[#e4ddd2] bg-[#fffdf8] px-3 py-2 lg:hidden">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${view === item.id ? "bg-[#12110e] text-[#f6f3ec]" : "border border-[#e4ddd2] bg-[#fffdf8]"}`}
            >
              <item.icon className="size-3.5" />
              {item.label}
            </button>
          ))}
        </div>

        <main className="space-y-4 p-4">
          {adminUsersLoaded && adminUsers.length === 0 && view !== "settings" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c4a35a]/45 bg-[#fffdf8] px-4 py-3 text-sm">
              <p className="text-[#1a1814]">
                Apna custom <strong>Admin ID aur Password</strong> activate karne ke liye Settings kholein.
              </p>
              <button
                type="button"
                onClick={() => setView("settings")}
                className="rounded-xl bg-[#12110e] px-3 py-1.5 text-xs font-medium text-[#f6f3ec]"
              >
                Settings kholein
              </button>
            </div>
          ) : null}
          {view === "guide" ? <Guide onOpen={setView} /> : null}
          {view === "dashboard" ? (
            <Dashboard
              active={active}
              expiring={expiring}
              expired={expired}
              pending={pending}
              payments={data.payments}
              books={books}
              seats={filled}
              onRemind={remind}
              onRenew={(member) => {
                setRenewId(member.id);
                setView("members");
              }}
              onVerify={verify}
              onView={setView}
              members={data.members}
            />
          ) : null}
          {view === "members" ? (
            <Members
              members={data.members}
              query={q}
              payments={data.payments}
              onAdd={(member, payment) => {
                commit((current) => ({
                  ...current,
                  members: [member, ...current.members],
                  payments: payment ? [payment, ...current.payments] : current.payments,
                }), payment
                  ? `${member.name} added · ${payment.status === "Pending" ? `Pending ${rupee(payment.amount)}` : `${rupee(payment.amount)} ${payment.mode}`}`
                  : `${member.name} added on seat ${member.seat}`);
                if (payment?.status === "Confirmed") setSlip(slipOf(member, payment));
              }}
              onRemove={removeMember}
              onRenew={renew}
              renewId={renewId}
              onReceipt={(member, payment) => setSlip(slipOf(member, payment))}
              former={data.former ?? []}
            />
          ) : null}
          {view === "seats" ? <Seats members={data.members} payments={data.payments} onMove={moveSeat} onSave={saveStudent} /> : null}
          {view === "shifts" ? <Shifts seats={filled} /> : null}
          {view === "payments" ? (
            <Payments
              payments={data.payments}
              books={books}
              onVerify={verify}
              onRemove={removePayment}
              onCash={(payment) => {
                commit(
                  (current) => ({ ...current, payments: [payment, ...current.payments] }),
                  `${payment.mode} ${rupee(payment.amount)} recorded for ${payment.name}`,
                );
                const member = data.members.find((item) => payFor(item, payment));
                if (payment.status === "Confirmed" && member) setSlip(slipOf(member, payment));
              }}
            />
          ) : null}
          {view === "renewals" ? (
            <Renewals
              expiring={expiring}
              expired={expired}
              former={data.former ?? []}
              onRemind={remind}
              onRenew={(member) => {
                setRenewId(member.id);
                setView("members");
              }}
            />
          ) : null}
          {view === "notifications" ? (
            <Notifications expiring={expiring} expired={expired} pending={pending} onRemind={remind} onVerify={verify} />
          ) : null}
          {view === "whatsapp" ? (
            <WhatsApp
              members={[...data.members].sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry))}
              text={waText}
              onText={setWaText}
              onSend={(member) => remind(member, waText)}
            />
          ) : null}
          {view === "reports" ? (
            <Reports books={books} members={data.members} seats={filled} />
          ) : null}
          {view === "settings" ? (
            <SettingsView
              currentUser={user}
              adminUsers={adminUsers}
              onRefreshAdmins={async () => {
                const rows = await listAdminUsers();
                setAdminUsers(rows);
                setAdminUsersLoaded(true);
              }}
              onNotify={note}
              onSave={(config) => {
                commit((current) => ({ ...current, config: { ...config, at: Date.now() } }), "Settings save ho gayi. Dono phone par yeh lagegi.");
              }}
            />
          ) : null}
          {view === "trash" ? <RecycleBin items={data.trash ?? []} onRestore={restoreTrash} onPurge={purgeTrash} /> : null}
        </main>
      </div>
      {toast ? <p className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#0f172a] px-4 py-2 text-sm text-white">{toast}</p> : null}
      {slip ? <Receipt slip={slip} onClose={() => setSlip(null)} /> : null}
    </div>
    </DeskContext.Provider>
  );
}

function Guide({ onOpen }: { onOpen: (view: View) => void }) {
  const steps: { title: string; icon: typeof Users; view: View; lines: string[] }[] = [
    {
      title: "Dashboard",
      icon: LayoutDashboard,
      view: "dashboard",
      lines: [
        "Yahan poora hisaab ek nazar mein hai.",
        "Overall paisa = ab tak ka Cash + UPI. Pending usme nahi hai.",
        "Is mahine alag likha hai. Neeche cards member, seat aur fees dikhate hain.",
      ],
    },
    {
      title: "Naya admission",
      icon: Users,
      view: "members",
      lines: [
        "Members kholo. Add New Member dabao.",
        "Naam, 10 digit phone, shift, khali seat, date aur fees bharo.",
        "Save ke baad receipt khulegi. WhatsApp ya PDF se student ko de do.",
        "Full seat ya same phone dobara save nahi hoga.",
      ],
    },
    {
      title: "Seat",
      icon: Armchair,
      view: "seats",
      lines: [
        "Shift: Morning, Afternoon, Evening, 12 hour, 15 hour, ya All.",
        "Har shift ki apni seat hoti hai. Hara chair khali hai, laal full hai.",
        "Chair dabao. Wahi se seat ya shift badal sakte ho, ya khali chair par kisi member ko baitha sakte ho.",
      ],
    },
    {
      title: "Shift",
      icon: Clock,
      view: "shifts",
      lines: [
        "Morning 6 se 11. Afternoon 11 se 4.",
        "Evening 4 se 9. Night 9 se subah 6.",
        "Ek seat chaaron shift mein alag hai.",
      ],
    },
    {
      title: "Paisa",
      icon: CreditCard,
      view: "payments",
      lines: [
        "Payments mein Cash ya UPI save karo. Pending tab jab paisa baad mein aaye.",
        "Verify dabane par Pending, Paid ban jaata hai aur overall mein judta hai.",
        "Paid is mahine ke payment par dikhta hai. Purana payment naya month Paid nahi banata.",
      ],
    },
    {
      title: "Renew aur khatam",
      icon: Calendar,
      view: "renewals",
      lines: [
        "Month jis date ko pura hota hai, us din ke baad Expired.",
        "Renew sirf nayi date lagata hai. Nayi fees alag se Payments mein save karo.",
        "7 din bache hon to Notifications aur WhatsApp se yaad dila sakte ho.",
      ],
    },
    {
      title: "WhatsApp",
      icon: MessageCircle,
      view: "whatsapp",
      lines: [
        "Message mein {name}, {date}, {seat} usi member ka ho jaata hai.",
        "WhatsApp dabao. Chat khulegi. Aakhri Send aapko dabana hai.",
        "Library ka number 93413 77075 hai.",
      ],
    },
    {
      title: "PDF aur Excel",
      icon: Wallet,
      view: "reports",
      lines: [
        "Reports mein mahina chuno.",
        "Us mahine jinhone admission liya, woh sab apne aap list mein aate hain.",
        "Download PDF ya Excel dabao.",
      ],
    },
    {
      title: "Delete",
      icon: Trash2,
      view: "trash",
      lines: [
        "Delete turant gayab nahi karta. Naam Recycle Bin mein jaata hai.",
        "Bin upar bell ke paas hai. Wapas lao se dubara aa jaata hai.",
        "1 mahine baad bin se apne aap hat jaata hai. Abhi hatao se turant mitta hai.",
      ],
    },
  ];
  return (
    <section className="space-y-3">
      <article className="rounded-2xl bg-[#12110e] p-5 text-[#f6f3ec]">
        <p className="text-xs tracking-[0.2em] text-[#c4a35a]">NAMRATA STUDY LIBRARY</p>
        <h2 className="mt-2 text-2xl font-semibold">Admin kaise chalta hai</h2>
        <p className="mt-2 text-sm text-[#cfc6b8]">
          Yeh desk sab phone par ek hai. Ek jagah member add ya delete karoge, baaki logon ko bhi wahi dikhega. Thodi der, kareeb 8 second, lag sakti hai.
        </p>
      </article>
      {steps.map((step) => (
        <article key={step.title} className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <step.icon className="size-4 text-[#7a5a24]" />
            {step.title}
          </h3>
          <ul className="mt-2 space-y-1 text-sm text-slate-600">
            {step.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <button type="button" onClick={() => onOpen(step.view)} className="mt-3 rounded-lg bg-[#12110e] px-3 py-1.5 text-xs text-[#f6f3ec]">
            Kholo
          </button>
        </article>
      ))}
    </section>
  );
}

function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone: string;
}) {
  return (
    <article className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4 text-[#1a1814]">
      <p className="flex items-center gap-2 text-sm font-medium">
        <StatIcon label={label} />
        {label}
      </p>
      <p className="mt-1 text-3xl font-semibold">{value}</p>
      <p className="mt-1 text-xs opacity-70">{hint}</p>
    </article>
  );
}

function StatIcon({ label }: { label: string }) {
  const name = label.toLowerCase();
  const Icon = name.includes("member")
      ? Users
      : name.includes("seat") || name.includes("fill")
        ? Armchair
        : name.includes("expir") || name.includes("month")
          ? Calendar
          : name.includes("cash") || name.includes("upi") || name.includes("collected") || name.includes("pending")
            ? Wallet
            : BookOpen;
  return <Icon className="size-4 text-[#7a5a24]" />;
}

function Dashboard(props: {
  active: number;
  expiring: Member[];
  expired: Member[];
  pending: Payment[];
  payments: Payment[];
  books: ReturnType<typeof booksOf>;
  seats: Data["seats"];
  onRemind: (member: Member) => void;
  onRenew: (member: Member) => void;
  onVerify: (payment: Payment) => void;
  onView: (view: View) => void;
  members: Member[];
}) {
  const pie = [
    { label: "Active", value: props.active, color: "#12110e" },
    { label: "Expiring Soon", value: props.expiring.length, color: "#c4a35a" },
    { label: "Expired", value: props.expired.length, color: "#7a5a24" },
    { label: "Pending Payment", value: props.pending.length, color: "#e4ddd2" },
  ];
  const total = pie.reduce((sum, item) => sum + item.value, 0) || 1;
  let cursor = 0;
  const gradient = pie
    .map((item) => {
      const start = (cursor / total) * 100;
      cursor += item.value;
      return `${item.color} ${start}% ${(cursor / total) * 100}%`;
    })
    .join(", ");

  return (
    <>
      <article className="rounded-2xl bg-[#12110e] p-5 text-[#f6f3ec]">
        <p className="text-sm text-slate-300">Overall paisa</p>
        <p className="mt-1 text-4xl font-semibold">{rupee(props.books.total)}</p>
        <p className="mt-3 text-sm text-slate-300">
          Cash {rupee(props.books.cash)} + UPI {rupee(props.books.upi)} = {rupee(props.books.total)}
        </p>
        <p className="mt-1 text-sm text-slate-400">
          Is mahine {rupee(props.books.monthTotal)} · Pending {rupee(props.books.pendingAmount)} abhi total mein nahi hai
        </p>
      </article>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total Members" value={String(props.active + props.expiring.length + props.expired.length)} hint="Active students" tone="bg-blue-50 text-blue-950" />
        <Stat label="Total Seats" value={String(SEATS)} hint="In each of the 4 shifts" tone="bg-emerald-50 text-emerald-950" />
        <Stat label="Expiring in 7 Days" value={String(props.expiring.length)} hint="Need renewal soon" tone="bg-amber-50 text-amber-950" />
        <Stat label="Expired Members" value={String(props.expired.length)} hint="Membership expired" tone="bg-rose-50 text-rose-950" />
        <Stat label="Cash collected" value={rupee(props.books.cash)} hint={`${props.books.cashCount} confirmed`} tone="bg-cyan-50 text-cyan-950" />
        <Stat label="UPI collected" value={rupee(props.books.upi)} hint={`${props.books.upiCount} confirmed`} tone="bg-violet-50 text-violet-950" />
        <Stat label="Overall collected" value={rupee(props.books.total)} hint="Cash + UPI, real records" tone="bg-sky-50 text-sky-950" />
        <Stat label="Pending payments" value={rupee(props.books.pendingAmount)} hint={`${props.books.pendingCount} not confirmed yet`} tone="bg-rose-50 text-rose-950" />
      </section>

      <section className="grid gap-3 xl:grid-cols-2">
        <Panel title="Membership Expiring Soon (Next 7 Days)" tone="border-amber-300" action="View All" onAction={() => props.onView("renewals")}>
          <ul className="space-y-2 text-sm">
            {props.expiring.slice(0, 5).map((member) => (
              <li key={member.id} className="flex items-center justify-between gap-2 border-t border-amber-100 pt-2">
                <span>
                  <span className="block font-medium">{member.name}</span>
                  <span className="text-xs text-slate-500">{placeText(member)} · {pretty(member.expiry)} · {daysLeft(member.expiry)} din</span>
                </span>
                <button type="button" onClick={() => props.onRemind(member)} className="shrink-0 rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white">
                  Remind
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Expired Members" tone="border-rose-300" action="View All" onAction={() => props.onView("renewals")}>
          <ul className="space-y-2 text-sm">
            {props.expired.slice(0, 5).map((member) => (
              <li key={member.id} className="flex items-center justify-between gap-2 border-t border-rose-100 pt-2">
                <span>
                  <span className="block font-medium">{member.name}</span>
                  <span className="text-xs text-slate-500">{placeText(member)} · {pretty(member.expiry)}</span>
                </span>
                <button type="button" onClick={() => props.onRenew(member)} className="shrink-0 rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white">
                  Edit
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </section>

      <section className="grid gap-3 xl:grid-cols-2">
        <Panel title="Recent Payments (Last 10)" action="View All" onAction={() => props.onView("payments")}>
          <PayTable payments={props.payments.slice(0, 5)} onVerify={props.onVerify} />
        </Panel>
        <Panel title="Pending Payment Confirmation" tone="border-emerald-200" action="View All" onAction={() => props.onView("payments")}>
          <PayTable payments={props.pending.slice(0, 5)} onVerify={props.onVerify} />
        </Panel>
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        <article className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
          <h3 className="font-semibold">Seat Occupancy (Shift Wise)</h3>
          {SHIFTS.map((shift) => (
            <div key={shift.id} className="mt-4">
              <div className="flex justify-between text-sm">
                <span className="min-w-0">
                  {shift.id}
                  <span className="block text-xs text-slate-400">{shift.time}</span>
                </span>
                <span>{Math.round((props.seats[shift.id] / SEATS) * 100)}%</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-100">
                <div className={`h-2 rounded-full ${shift.bar}`} style={{ width: `${(props.seats[shift.id] / SEATS) * 100}%` }} />
              </div>
              <p className="text-xs text-slate-500">{props.seats[shift.id]} / {SEATS}</p>
            </div>
          ))}
        </article>
        <article className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
          <h3 className="font-semibold">Membership Status</h3>
          <div className="mt-4 flex items-center gap-4">
            <div className="size-28 rounded-full" style={{ background: `conic-gradient(${gradient})` }} />
            <ul className="space-y-1 text-sm">
              {pie.map((item) => (
                <li key={item.label}>
                  <span className="mr-2 inline-block size-2 rounded-full" style={{ background: item.color }} />
                  {item.label} <b>{item.value}</b>
                </li>
              ))}
              <li>Total <b>{total}</b></li>
            </ul>
          </div>
        </article>
        <article className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
          <h3 className="font-semibold">Quick Actions</h3>
          <div className="mt-3 grid gap-2">
            <button type="button" onClick={() => props.onView("members")} className="rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-white">Add New Member</button>
            <button type="button" onClick={() => props.onView("payments")} className="rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-white">Record Cash Payment</button>
            <button type="button" onClick={() => props.onView("whatsapp")} className="rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-[#f6f3ec]">Send WhatsApp Reminder</button>
            <button type="button" onClick={() => props.onView("seats")} className="rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-[#f6f3ec]">Manage Seats</button>
            <button type="button" onClick={() => downloadAdmissions(props.members, dayStamp(0).slice(0, 7))} className="rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-[#f6f3ec]">
              Is mahine ke saare admission PDF
            </button>
            <button type="button" onClick={() => downloadAdmissionsExcel(props.members, dayStamp(0).slice(0, 7))} className="rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-[#f6f3ec]">
              Is mahine ka admission Excel
            </button>
          </div>
        </article>
      </section>
    </>
  );
}

function Panel({
  title,
  children,
  tone = "border-slate-200",
  action,
  onAction,
}: {
  title: string;
  children: ReactNode;
  tone?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <section className={`rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4 text-[#1a1814]`}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        {action ? (
          <button type="button" onClick={onAction} className="rounded-lg border px-2 py-1 text-xs">
            {action}
          </button>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function PayTable({
  payments,
  onVerify,
  onRemove,
}: {
  payments: Payment[];
  onVerify: (payment: Payment) => void;
  onRemove?: (payment: Payment) => void;
}) {
  return (
    <ul className="text-sm">
      {payments.length === 0 ? <li className="text-slate-500">Koi payment nahi hai.</li> : null}
      {payments.map((payment) => (
        <li key={payment.id} className="flex items-center justify-between gap-2 border-t border-slate-100 py-2">
          <span className="min-w-0">
            <span className="block font-medium">{payment.name}</span>
            <span className="text-xs text-slate-500">{rupee(payment.amount)} · {payment.mode} · {pretty(payment.date)} · {payment.status}</span>
          </span>
          <span className="flex shrink-0 gap-1">
            {payment.status === "Pending" ? (
              <button type="button" onClick={() => onVerify(payment)} className="rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white">
                Verify
              </button>
            ) : null}
            {onRemove ? (
              <button type="button" onClick={() => onRemove(payment)} className="rounded-lg bg-rose-600 px-2 py-1 text-xs text-white">
                Delete
              </button>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Members({
  members,
  query,
  payments,
  onAdd,
  onRemove,
  onRenew,
  onReceipt,
  renewId,
  former,
}: {
  members: Member[];
  query: string;
  payments: Payment[];
  onAdd: (member: Member, payment: Payment | null) => void;
  onRemove: (member: Member) => void;
  onRenew: (member: Member, plan: { joined: string; expiry: string; holds: Hold[] }) => boolean;
  onReceipt: (member: Member, payment: Payment) => void;
  renewId: number | null;
  former: Member[];
}) {
  const [open, setOpen] = useState(true);
  const [error, setError] = useState("");
  const [renewFor, setRenewFor] = useState<number | null>(renewId);
  const [plan, setPlan] = useState({
    start: dayStamp(0),
    months: "1",
    expiry: addMonth(dayStamp(0)),
    picks: { Morning: true, Afternoon: false, Evening: false, Night: false } as Record<Shift, boolean>,
    seats: { Morning: "1", Afternoon: "1", Evening: "1", Night: "1" } as Record<Shift, string>,
  });
  const [form, setForm] = useState({
    name: "",
    phone: "",
    picks: { Morning: true, Afternoon: false, Evening: false, Night: false } as Record<Shift, boolean>,
    seats: { Morning: "1", Afternoon: "1", Evening: "1", Night: "1" } as Record<Shift, string>,
    plan: "Morning",
    joined: dayStamp(0),
    months: "1",
    expiry: addMonth(dayStamp(0)),
    amount: "",
    pay: "Cash" as "Cash" | "UPI" | "Pending",
  });

  function beginRenew(member: Member) {
    const holds = places(member);
    setRenewFor(member.id);
    setError("");
    setPlan({
      start: dayStamp(0),
      months: "1",
      expiry: addMonth(dayStamp(0)),
      picks: {
        Morning: holds.some((hold) => hold.shift === "Morning"),
        Afternoon: holds.some((hold) => hold.shift === "Afternoon"),
        Evening: holds.some((hold) => hold.shift === "Evening"),
        Night: holds.some((hold) => hold.shift === "Night"),
      },
      seats: {
        Morning: String(holds.find((hold) => hold.shift === "Morning")?.seat ?? 1),
        Afternoon: String(holds.find((hold) => hold.shift === "Afternoon")?.seat ?? 1),
        Evening: String(holds.find((hold) => hold.shift === "Evening")?.seat ?? 1),
        Night: String(holds.find((hold) => hold.shift === "Night")?.seat ?? 1),
      },
    });
  }

  useEffect(() => {
    if (renewId == null) return;
    const member = members.find((item) => item.id === renewId);
    if (member) beginRenew(member);
  }, [renewId]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const phone = form.phone.replace(/\D/g, "").slice(-10);
    const chosen = SHIFTS.map((item) => item.id).filter((shift) => form.picks[shift]);
    const holds = chosen.map((shift) => ({ shift, seat: Number(form.seats[shift]) }));
    const amount = Number(form.amount) || 0;
    if (form.name.trim().length < 2 || !/^[6-9]\d{9}$/.test(phone)) {
      setError("Full name aur 10 digit phone likho.");
      return;
    }
    if (!holds.length || holds.some((hold) => hold.seat < 1 || hold.seat > SEATS) || !form.joined || !form.expiry) {
      setError("Kam se kam ek shift aur uski seat chuno. Night bhi le sakte ho.");
      return;
    }
    const blocked = holds.find((hold) => seatTaken(members, hold.shift, hold.seat));
    if (blocked) {
      setError(`Seat ${blocked.seat} ${blocked.shift} shift mein full hai. Khali seat chuno.`);
      return;
    }
    const member = withHolds(
      {
        id: Date.now(),
        name: form.name.trim(),
        phone,
        seat: holds[0].seat,
        shift: holds[0].shift,
        joined: form.joined,
        expiry: form.expiry,
      },
      holds,
    );
    onAdd(
      member,
      amount > 0
        ? {
            id: member.id + 1,
            name: member.name,
            phone,
            amount,
            mode: form.pay === "UPI" ? "UPI" : "Cash",
            date: form.joined,
            status: form.pay === "Pending" ? "Pending" : "Confirmed",
          }
        : null,
    );
    setError("");
    setForm({
      name: "",
      phone: "",
      picks: { Morning: true, Afternoon: false, Evening: false, Night: false },
      seats: { Morning: "1", Afternoon: "1", Evening: "1", Night: "1" },
      plan: "Morning",
      joined: dayStamp(0),
      months: "1",
      expiry: addMonth(dayStamp(0)),
      amount: "",
      pay: "Cash",
    });
  }

  const field = "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm";
  const desk = useDesk();

  return (
    <section className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Members</h2>
        <button type="button" onClick={() => setOpen((value) => !value)} className="inline-flex items-center gap-1 rounded-xl bg-[#12110e] px-3 py-2 text-sm text-white">
          <Plus className="size-4" /> Add New Member
        </button>
      </div>
      {open ? (
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-slate-600">
            Full Name
            <input required placeholder="Full name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={`mt-1 ${field}`} />
          </label>
          <label className="text-sm text-slate-600">
            Phone Number
            <input required inputMode="numeric" placeholder="10-digit phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className={`mt-1 ${field}`} />
          </label>
          <label className="text-sm text-slate-600">
            Select Shift
            <select
              value={form.plan}
              onChange={(event) => {
                const plan = event.target.value;
                const seat = form.seats.Morning;
                setForm({ ...form, plan, ...applyPlan(plan, seat, desk.plans) });
              }}
              className={`mt-1 ${field}`}
            >
              {desk.plans.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-slate-400">{desk.plans.find((item) => item.id === form.plan)?.time}</span>
          </label>
          <label className="text-sm text-slate-600">
            Select Seat
            <select
              value={form.seats.Morning}
              onChange={(event) => setForm({ ...form, ...applyPlan(form.plan, event.target.value, desk.plans) })}
              className={`mt-1 ${field}`}
            >
              {Array.from({ length: SEATS }, (_, index) => {
                const seat = index + 1;
                const plan = desk.plans.find((item) => item.id === form.plan) ?? desk.plans[0];
                const taken = plan.shifts.some((shift) => seatTaken(members, shift, seat));
                return (
                  <option key={seat} value={seat}>
                    Seat {seat}{taken ? " (taken)" : ""}
                  </option>
                );
              })}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            Plan
            <select
              value={form.months}
              onChange={(event) => setForm({ ...form, months: event.target.value, expiry: addMonths(form.joined, Number(event.target.value) || 1) })}
              className={`mt-1 ${field}`}
            >
              {Array.from({ length: 12 }, (_, index) => (
                <option key={index + 1} value={index + 1}>
                  {index + 1 === 12 ? "1 Year" : `${index + 1} Month${index === 0 ? "" : "s"}`}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            Joining Date
            <input required type="date" value={form.joined} onChange={(event) => setForm({ ...form, joined: event.target.value, expiry: event.target.value ? addMonths(event.target.value, Number(form.months) || 1) : form.expiry })} className={`mt-1 ${field}`} />
          </label>
          <label className="text-sm text-slate-600">
            Expiry Date
            <input required type="date" value={form.expiry} onChange={(event) => setForm({ ...form, expiry: event.target.value })} className={`mt-1 ${field}`} />
          </label>
          <label className="text-sm text-slate-600">
            Amount
            <input type="number" min={0} placeholder="Amount" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} className={`mt-1 ${field}`} />
          </label>
          <label className="text-sm text-slate-600">
            Payment Mode
            <select value={form.pay} onChange={(event) => setForm({ ...form, pay: event.target.value as "Cash" | "UPI" | "Pending" })} className={`mt-1 ${field}`}>
              <option>Cash</option>
              <option>UPI</option>
              <option>Pending</option>
            </select>
          </label>
          {error ? <p className="text-sm text-rose-600 sm:col-span-2">{error}</p> : null}
          <button type="submit" className="rounded-xl bg-[#12110e] py-3 text-white sm:col-span-2">Save Member</button>
        </form>
      ) : null}
      {members.length === 0 ? <p className="mt-4 text-sm text-slate-500">Abhi koi member nahi hai. Upar form bhar ke Save Member dabao.</p> : null}
      <ul className="mt-4 space-y-2 text-sm">
        {members
          .filter((member) => !query || `${member.name} ${member.phone} ${member.seat}`.toLowerCase().includes(query))
          .map((member) => {
            const active = stillIn(member.expiry);
            const start = monthBefore(member.expiry);
            const mine = payments.filter((payment) => payFor(member, payment));
            const confirmed = mine
              .filter((payment) => payment.status === "Confirmed" && payment.date >= start)
              .sort((a, b) => b.date.localeCompare(a.date))[0];
            const waiting = mine.find((payment) => payment.status === "Pending" && payment.date >= start);
            const paid = confirmed ? `Paid · ${pretty(confirmed.date)}` : waiting ? "Pending" : "Due";
            return (
              <li key={member.id} className="rounded-xl border border-slate-100 px-3 py-2">
                <div className="flex items-start justify-between gap-2">
                  <span>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{member.name}</span>
                      <span className="rounded-full bg-[#c4a35a] px-2 py-0.5 text-[11px] font-semibold text-[#12110e]">
                        {planName(member, desk.plans)}
                      </span>
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">{member.phone}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {places(member).map((hold) => (
                        <span key={hold.shift} className="rounded-full border border-[#e4ddd2] px-2 py-0.5 text-[11px]">
                          {hold.shift} · seat {hold.seat}
                        </span>
                      ))}
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">{monthSpan(member.joined || start, member.expiry)} month · {pretty(member.expiry)} · {active ? "month pura is din" : "month pura ho gaya"}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${active ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                    {active ? "Active" : "Expired"}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className={confirmed ? "text-emerald-700" : "text-amber-700"}>{paid}</span>
                  <span className="flex gap-1">
                    {confirmed ? (
                      <button type="button" onClick={() => onReceipt(member, confirmed)} className="rounded-lg border border-[#12110e] px-2 py-1 text-xs">
                        Receipt
                      </button>
                    ) : null}
                    <button type="button" onClick={() => (renewFor === member.id ? setRenewFor(null) : beginRenew(member))} className="rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white">Edit</button>
                    <button type="button" onClick={() => onRemove(member)} className="rounded-lg bg-rose-600 px-2 py-1 text-xs text-white">Delete</button>
                  </span>
                </div>
                {renewFor === member.id ? (
                  <form
                    className="mt-3 space-y-2 border-t border-[#e4ddd2] pt-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const holds = SHIFTS.filter((item) => plan.picks[item.id]).map((item) => ({ shift: item.id, seat: Number(plan.seats[item.id]) }));
                      if (onRenew(member, { joined: plan.start, expiry: plan.expiry, holds })) setRenewFor(null);
                    }}
                  >
                    <p className="text-xs text-slate-500">Aaj ki date apne aap hai. 10 din baad aaya ho to date badal do. Seat wahi ya koi aur.</p>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs text-slate-600">Nayi shuruaat
                        <input
                          type="date"
                          value={plan.start}
                          onChange={(event) => setPlan({ ...plan, start: event.target.value, expiry: addMonths(event.target.value, Number(plan.months) || 1) })}
                          className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-2 py-1.5"
                        />
                      </label>
                      <label className="text-xs text-slate-600">Kitne month
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={plan.months}
                          onChange={(event) => setPlan({ ...plan, months: event.target.value, expiry: addMonths(plan.start, Number(event.target.value) || 1) })}
                          className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-2 py-1.5"
                        />
                      </label>
                    </div>
                    <label className="block text-xs text-slate-600">Expiry
                      <input type="date" value={plan.expiry} onChange={(event) => setPlan({ ...plan, expiry: event.target.value })} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-2 py-1.5" />
                    </label>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {SHIFTS.map((item) => (
                        <label key={item.id} className="rounded-xl border border-[#e4ddd2] p-2 text-xs">
                          <span className="flex items-center gap-2 font-medium">
                            <input type="checkbox" checked={plan.picks[item.id]} onChange={() => setPlan({ ...plan, picks: { ...plan.picks, [item.id]: !plan.picks[item.id] } })} />
                            {item.id}
                          </span>
                          {plan.picks[item.id] ? (
                            <select value={plan.seats[item.id]} onChange={(event) => setPlan({ ...plan, seats: { ...plan.seats, [item.id]: event.target.value } })} className="mt-1 w-full rounded-lg border border-[#e4ddd2] px-2 py-1">
                              {Array.from({ length: SEATS }, (_, index) => (
                                <option key={index + 1} value={index + 1}>Seat {index + 1}</option>
                              ))}
                            </select>
                          ) : null}
                        </label>
                      ))}
                    </div>
                    <button type="submit" className="rounded-xl bg-[#12110e] px-3 py-2 text-xs text-[#f6f3ec]">Save</button>
                  </form>
                ) : null}
              </li>
            );
          })}
      </ul>
      <h3 className="mt-6 text-sm font-semibold">Expired members</h3>
      <p className="mt-1 text-xs text-slate-500">List se hata diye gaye student yahan rehte hain. Seat kisi aur ko de do, naam yahan se nahi mita.</p>
      {former.filter((member) => !query || `${member.name} ${member.phone}`.toLowerCase().includes(query)).length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">Abhi koi expired record nahi hai.</p>
      ) : (
        <ul className="mt-2 space-y-2 text-sm">
          {former
            .filter((member) => !query || `${member.name} ${member.phone}`.toLowerCase().includes(query))
            .map((member) => (
              <li key={member.id} className="rounded-xl border border-[#e4ddd2] px-3 py-2">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{member.name}</span>
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] text-rose-700">Expired</span>
                </span>
                <span className="mt-1 block text-xs text-slate-500">{member.phone}</span>
                <span className="mt-1 block text-xs text-slate-500">{placeText(member)} · {pretty(member.expiry)}</span>
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}

function Seats({
  members,
  payments,
  onMove,
  onSave,
}: {
  members: Member[];
  payments: Payment[];
  onMove: (member: Member, seat: number, shift: Shift, from?: Shift) => boolean;
  onSave: (member: Member, draft: { name: string; phone: string; joined: string; expiry: string; fee: number; holds: Hold[]; address: string }) => boolean;
}) {
  const [shift, setShift] = useState<Shift>("Morning");
  const [picked, setPicked] = useState<number | null>(null);
  const [who, setWho] = useState("");
  const [nextSeat, setNextSeat] = useState("1");
  const [nextShift, setNextShift] = useState<Shift>("Morning");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    name: "",
    phone: "",
    joined: dayStamp(0),
    expiry: addMonth(dayStamp(0)),
    months: "1",
    fee: "0",
    address: "Jamui, Bihar",
    picks: { Morning: true, Afternoon: false, Evening: false, Night: false } as Record<Shift, boolean>,
    seats: { Morning: "1", Afternoon: "1", Evening: "1", Night: "1" } as Record<Shift, string>,
  });
  const sitting = new Map<number, Member>();
  const waiting = new Map<number, Member>();
  for (const member of members) {
    const hold = places(member).find((item) => item.shift === shift);
    if (!hold) continue;
    if (stillIn(member.expiry)) sitting.set(hold.seat, member);
    else if (held(member.expiry) && !sitting.has(hold.seat)) waiting.set(hold.seat, member);
  }
  const full = sitting.size;
  const parked = [...waiting.keys()].filter((seat) => !sitting.has(seat)).length;
  const empty = SEATS - full - parked;
  const chosen = picked ? sitting.get(picked) ?? waiting.get(picked) : undefined;
  const people = members.filter((member) => stillIn(member.expiry));
  const desk = useDesk();

  function openSeat(seat: number) {
    const member = sitting.get(seat) ?? waiting.get(seat);
    const hold = member ? places(member).find((item) => item.shift === shift) : undefined;
    setPicked(seat);
    setError("");
    setEditing(false);
    setNextSeat(String(hold?.seat ?? seat));
    setNextShift(hold?.shift ?? shift);
    setWho(member ? String(member.id) : "");
    if (!member) return;
    const holds = places(member);
    const joined = member.joined || monthBefore(member.expiry);
    const paid = payments
      .filter((payment) => payment.status === "Confirmed" && payFor(member, payment))
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    setDraft({
      name: member.name,
      phone: member.phone,
      joined,
      expiry: member.expiry,
      months: String(monthSpan(joined, member.expiry)),
      fee: String(paid),
      address: member.address || "Jamui, Bihar",
      picks: {
        Morning: holds.some((item) => item.shift === "Morning"),
        Afternoon: holds.some((item) => item.shift === "Afternoon"),
        Evening: holds.some((item) => item.shift === "Evening"),
        Night: holds.some((item) => item.shift === "Night"),
      },
      seats: {
        Morning: String(holds.find((item) => item.shift === "Morning")?.seat ?? seat),
        Afternoon: String(holds.find((item) => item.shift === "Afternoon")?.seat ?? seat),
        Evening: String(holds.find((item) => item.shift === "Evening")?.seat ?? seat),
        Night: String(holds.find((item) => item.shift === "Night")?.seat ?? seat),
      },
    });
  }

  function saveStudent(event: FormEvent) {
    event.preventDefault();
    if (!chosen) return;
    const holds = SHIFTS.filter((item) => draft.picks[item.id]).map((item) => ({ shift: item.id, seat: Number(draft.seats[item.id]) }));
    const ok = onSave(chosen, {
      name: draft.name,
      phone: draft.phone,
      joined: draft.joined,
      expiry: draft.expiry,
      fee: Number(draft.fee) || 0,
      holds,
      address: draft.address,
    });
    setError(ok ? "" : "Save nahi hua. Upar wala message dekho.");
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const member = chosen ?? people.find((item) => String(item.id) === who);
    const seat = Number(nextSeat);
    if (!member) {
      setError("Pehle member chuno.");
      return;
    }
    if (!onMove(member, seat, nextShift, chosen ? shift : undefined)) {
      setError(`Seat ${seat} ${nextShift} full hai.`);
      return;
    }
    setError("");
    setShift(nextShift);
    setPicked(seat);
  }

  return (
    <section className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><Armchair className="size-5 text-[#7a5a24]" /> Seat Management</h2>
      <p className="text-sm text-slate-500">Chair dabao. Student ki saari detail yahin dikhegi, aur yahin se edit hogi.</p>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <span className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-white"><Armchair className="size-3.5" /> {shift} full {full}</span>
        <span className="inline-flex items-center gap-1 rounded-lg bg-[#c4a35a] px-3 py-1 text-[#12110e]"><Armchair className="size-3.5" /> Expire {parked}</span>
        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-1 text-emerald-800"><Armchair className="size-3.5" /> Khali {empty}</span>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SHIFTS.map((item) => {
          const takenNow = new Set(
            members.filter((member) => stillIn(member.expiry)).flatMap((member) => places(member).filter((hold) => hold.shift === item.id).map((hold) => hold.seat)),
          );
          const paused = new Set(
            members.filter((member) => held(member.expiry)).flatMap((member) => places(member).filter((hold) => hold.shift === item.id && !takenNow.has(hold.seat)).map((hold) => hold.seat)),
          ).size;
          const count = takenNow.size;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setShift(item.id);
                setPicked(null);
              }}
              className={`flex w-full flex-col items-start gap-1 rounded-2xl border p-3 text-left ${shift === item.id ? "border-[#c4a35a] bg-[#fffdf8]" : "border-[#e4ddd2]"}`}
            >
              <span className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-[#7a5a24]" /> {desk.shifts.find((row) => row.id === item.id)?.label ?? item.id}</span>
              <span className="text-sm text-slate-500">{desk.shifts.find((row) => row.id === item.id)?.time ?? item.time}</span>
              <span className="mt-1 flex gap-2 text-xs">
                <span className="rounded-full bg-rose-600 px-2 py-0.5 text-white">Full {count}</span>
                <span className="rounded-full bg-[#c4a35a] px-2 py-0.5 text-[#12110e]">Expire {paused}</span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">Khali {SEATS - count - paused}</span>
              </span>
            </button>
          );
        })}
      </div>
      {picked && chosen ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#efeae2] p-3">
          <div className="mx-auto w-full max-w-lg pb-8">
            <button type="button" onClick={() => { setPicked(null); setEditing(false); }} className="mb-3 rounded-full bg-white px-4 py-2 text-sm font-medium">Close</button>
            {!editing ? (
              <article className="overflow-hidden rounded-3xl bg-white shadow-lg">
                <header className="flex items-center gap-3 bg-[#12110e] px-4 py-5 text-white">
                  <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[#c4a35a]/20 text-[#c4a35a]">
                    <UserRound className="size-7" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-2xl font-semibold">{chosen.name}</p>
                    <p className="text-sm text-slate-300">Seat {String(picked).padStart(2, "0")} · NL{String(picked).padStart(3, "0")}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${stillIn(chosen.expiry) ? "bg-emerald-700 text-white" : "bg-[#c4a35a] text-[#12110e]"}`}>
                    {stillIn(chosen.expiry) ? "Active" : "Expire"}
                  </span>
                </header>
                <div className="grid grid-cols-2 gap-x-4 gap-y-6 p-5">
                  {[
                    ["Phone", chosen.phone],
                    ["Address", chosen.address || "Jamui, Bihar"],
                    ["Shift", (desk.plans.find((plan) => plan.shifts.length === places(chosen).length && plan.shifts.every((item) => places(chosen).some((hold) => hold.shift === item)))?.time) || places(chosen).map((hold) => hold.shift).join(", ")],
                    ["Plan", `${monthSpan(chosen.joined || monthBefore(chosen.expiry), chosen.expiry)} Month`],
                    ["Admission", pretty(chosen.joined || monthBefore(chosen.expiry))],
                    ["Expiry", pretty(chosen.expiry)],
                    ["Fees", `${rupee(payments.filter((payment) => payment.status === "Confirmed" && payFor(chosen, payment)).reduce((sum, payment) => sum + Number(payment.amount || 0), 0))} · ${payments.some((payment) => payment.status === "Confirmed" && payFor(chosen, payment)) ? "Paid" : "Due"}`],
                    ["Photo", "Optional"],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-sm text-slate-400">{label}</p>
                      <p className="mt-1 text-xl font-semibold leading-tight">{value}</p>
                    </div>
                  ))}
                </div>
                {held(chosen.expiry) ? <p className="px-5 text-sm text-[#7a5a24]">Plan expire hai. Seat gold rahegi, jab tak aap kisi aur ko na do.</p> : null}
                <div className="grid grid-cols-2 gap-2 p-5">
                  <button type="button" onClick={() => setEditing(true)} className="rounded-xl border border-[#12110e] py-3 text-base font-medium">Edit Profile</button>
                  <button
                    type="button"
                    onClick={() => {
                      const today = dayStamp(0);
                      setDraft({ ...draft, joined: today, months: "1", expiry: addMonth(today) });
                      setEditing(true);
                    }}
                    className="rounded-xl bg-emerald-700 py-3 text-base font-semibold text-white"
                  >
                    Renew Plan
                  </button>
                </div>
              </article>
            ) : (
        <form onSubmit={saveStudent} className="space-y-3 rounded-3xl bg-white p-4 text-sm shadow-lg">
          <p className="font-medium">Seat {picked} · {chosen.name} · {held(chosen.expiry) ? "expire, seat gold hai" : `${places(chosen).length} shift`} · {draft.months} month</p>
          {held(chosen.expiry) ? <p className="text-xs text-[#7a5a24]">Kisi aur ko mat do. Month badha ke Save student dabao, seat wapas isi ki ho jaayegi.</p> : null}
          <label className="block text-slate-600">Naam
            <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2" />
          </label>
          <label className="block text-slate-600">Mobile
            <input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2" />
          </label>
          <label className="block text-slate-600">Address
            <input value={draft.address} onChange={(event) => setDraft({ ...draft, address: event.target.value })} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-slate-600">Fee di
              <input type="number" min={0} value={draft.fee} onChange={(event) => setDraft({ ...draft, fee: event.target.value })} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2" />
            </label>
            <label className="text-slate-600">Nayi shuruaat
              <input
                type="date"
                value={draft.joined}
                onChange={(event) => setDraft({ ...draft, joined: event.target.value, expiry: addMonths(event.target.value, Number(draft.months) || 1) })}
                className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2"
              />
            </label>
            <label className="text-slate-600">Kitne month
              <input
                type="number"
                min={1}
                max={12}
                value={draft.months}
                onChange={(event) => {
                  const months = event.target.value;
                  setDraft({ ...draft, months, expiry: addMonths(draft.joined, Number(months) || 1) });
                }}
                className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2"
              />
            </label>
          </div>
          <p className="text-xs text-slate-500">{pretty(draft.joined)} se {pretty(draft.expiry)} tak</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {SHIFTS.map((item) => (
              <div key={item.id} className="rounded-xl border border-[#e4ddd2] p-2">
                <label className="flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={draft.picks[item.id]}
                    onChange={() => setDraft({ ...draft, picks: { ...draft.picks, [item.id]: !draft.picks[item.id] } })}
                  />
                  {item.id}
                </label>
                {draft.picks[item.id] ? (
                  <select
                    value={draft.seats[item.id]}
                    onChange={(event) => setDraft({ ...draft, seats: { ...draft.seats, [item.id]: event.target.value } })}
                    className="mt-2 w-full rounded-xl border border-[#e4ddd2] px-3 py-2"
                  >
                    {Array.from({ length: SEATS }, (_, index) => (
                      <option key={index + 1} value={index + 1}>Seat {index + 1}</option>
                    ))}
                  </select>
                ) : null}
              </div>
            ))}
          </div>
          {error ? <p className="text-rose-600">{error}</p> : null}
          <button type="button" onClick={() => setEditing(false)} className="rounded-xl border border-[#e4ddd2] px-4 py-2">Back</button>
          <button type="submit" className="rounded-xl bg-[#12110e] px-4 py-2 text-[#f6f3ec]">Save student</button>
        </form>
            )}
          </div>
        </div>
      ) : null}
      {picked && !chosen ? (
        <form onSubmit={save} className="mt-4 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] p-3 text-sm">
          <p className="font-medium">Seat {picked} khali hai</p>
          <label className="mt-3 block text-slate-600">
            Member
            <select value={who} onChange={(event) => setWho(event.target.value)} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2">
              <option value="">Chuno</option>
              {people.map((member) => (
                <option key={member.id} value={member.id}>{member.name} · {placeText(member)}</option>
              ))}
            </select>
          </label>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="text-slate-600">
              Seat
              <select value={nextSeat} onChange={(event) => setNextSeat(event.target.value)} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2">
                {Array.from({ length: SEATS }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    Seat {index + 1}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-slate-600">
              Shift
              <select value={nextShift} onChange={(event) => setNextShift(event.target.value as Shift)} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2">
                {SHIFTS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {error ? <p className="mt-2 text-rose-600">{error}</p> : null}
          <button type="submit" className="mt-3 rounded-xl bg-[#12110e] px-4 py-2 text-[#f6f3ec]">
            Save seat
          </button>
        </form>
      ) : null}
      <div className="mt-4 grid grid-cols-6 gap-1.5">
        {Array.from({ length: SEATS }, (_, index) => {
          const seat = index + 1;
          const member = sitting.get(seat) ?? waiting.get(seat);
          const parkedSeat = Boolean(member) && waiting.has(seat) && !sitting.has(seat);
          const first = member?.name.split(" ")[0] ?? "";
          return (
            <button
              key={seat}
              type="button"
              onClick={() => openSeat(seat)}
              title={member ? member.name : "Khali"}
              className={`flex min-h-[4.6rem] flex-col items-center justify-center rounded-md px-0.5 py-1 text-center leading-none ${parkedSeat ? "bg-[#c4a35a] text-[#12110e]" : member ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"} ${picked === seat ? "ring-2 ring-[#12110e]" : ""}`}
            >
              <Armchair className="size-3.5" />
              <span className="text-sm font-bold">{seat}</span>
              <span className="mt-1 line-clamp-2 w-full text-[10px] font-medium leading-tight">{member ? first : "खाली"}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-emerald-600" /> खाली सीट</span>
        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-rose-600" /> भरी हुई सीट</span>
        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#c4a35a]" /> expire</span>
      </p>
      <div className="mt-4">
        <h3 className="text-sm font-semibold">Full seats · {shift}</h3>
        {full === 0 && parked === 0 ? <p className="mt-2 text-sm text-slate-500">Is shift ki saari seats khali hain.</p> : null}
        <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
          {[...sitting.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([seat, member]) => (
              <li key={member.id} className="flex items-center gap-2">
                <Armchair className="size-4 text-rose-600" />
                <span>Seat {seat} · {member.name}</span>
                <span className="rounded-full bg-[#c4a35a] px-2 py-0.5 text-[11px] font-semibold text-[#12110e]">{places(member).length} shift</span>
              </li>
            ))}
          {[...waiting.entries()]
            .filter(([seat]) => !sitting.has(seat))
            .sort((a, b) => a[0] - b[0])
            .map(([seat, member]) => (
              <li key={`hold-${member.id}`} className="flex items-center gap-2">
                <Armchair className="size-4 text-[#7a5a24]" />
                <span>Seat {seat} · {member.name}</span>
                <span className="rounded-full bg-[#c4a35a] px-2 py-0.5 text-[11px] font-semibold text-[#12110e]">Expire</span>
              </li>
            ))}
        </ul>
      </div>
    </section>
  );
}

function Shifts({ seats }: { seats: Data["seats"] }) {
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {SHIFTS.map((shift) => (
        <article key={shift.id} className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-5">
          <h2 className="text-lg font-semibold">{shift.id}</h2>
          <p className="mt-2 text-3xl font-semibold">{seats[shift.id]} / {SEATS}</p>
          <p className="text-sm text-slate-500">{shift.time}</p>
        </article>
      ))}
    </section>
  );
}

function Payments({
  payments,
  books,
  onVerify,
  onCash,
  onRemove,
}: {
  payments: Payment[];
  books: ReturnType<typeof booksOf>;
  onVerify: (payment: Payment) => void;
  onCash: (payment: Payment) => void;
  onRemove: (payment: Payment) => void;
}) {
  const [form, setForm] = useState({ name: "", phone: "", amount: "1000", mode: "Cash" as "Cash" | "UPI", status: "Confirmed" as "Confirmed" | "Pending" });
  const [error, setError] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (form.name.trim().length < 2 || !amount || amount < 1) {
      setError("Naam aur amount likho.");
      return;
    }
    onCash({
      id: Date.now(),
      name: form.name.trim(),
      phone: form.phone.replace(/\D/g, ""),
      amount,
      mode: form.mode,
      date: dayStamp(0),
      status: form.status,
    });
    setError("");
    setForm({ name: "", phone: "", amount: "1000", mode: "Cash", status: "Confirmed" });
  }
  return (
    <section className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
      <h2 className="text-lg font-semibold">Payments</h2>
      <p className="mt-1 text-sm text-slate-500">
        Overall {rupee(books.total)} · Cash {rupee(books.cash)} + UPI {rupee(books.upi)}
      </p>
      <form onSubmit={submit} className="mt-3 grid gap-2 sm:grid-cols-3">
        <input required placeholder="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="rounded-xl border px-3 py-2" />
        <input placeholder="Phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="rounded-xl border px-3 py-2" />
        <input type="number" min={1} value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} className="rounded-xl border px-3 py-2" />
        <select value={form.mode} onChange={(event) => setForm({ ...form, mode: event.target.value as "Cash" | "UPI" })} className="rounded-xl border px-3 py-2">
          <option>Cash</option>
          <option>UPI</option>
        </select>
        <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as "Confirmed" | "Pending" })} className="rounded-xl border px-3 py-2">
          <option>Confirmed</option>
          <option>Pending</option>
        </select>
        <button type="submit" className="rounded-xl bg-[#12110e] text-white">Save payment</button>
      </form>
      {error ? <p className="mt-2 text-sm text-rose-600">{error}</p> : null}
      <div className="mt-4 overflow-x-auto">
        <PayTable payments={payments} onVerify={onVerify} onRemove={onRemove} />
      </div>
    </section>
  );
}

function Renewals({
  expiring,
  expired,
  former,
  onRemind,
  onRenew,
}: {
  expiring: Member[];
  expired: Member[];
  former: Member[];
  onRemind: (member: Member) => void;
  onRenew: (member: Member) => void;
}) {
  const gone = former.filter((member) => !expired.some((item) => item.id === member.id));
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <Panel title="Expiring soon">
        <ul className="space-y-2 text-sm">
          {expiring.length === 0 ? <li className="text-slate-500">Koi membership 7 din mein khatam nahi ho rahi.</li> : null}
          {expiring.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-2 border-b border-slate-100 py-2">
              <span>{member.name} · {placeText(member)} · {daysLeft(member.expiry)} days</span>
              <button type="button" onClick={() => onRemind(member)} className="rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white">Remind</button>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Expired">
        <ul className="space-y-2 text-sm">
          {expired.length === 0 ? <li className="text-slate-500">Koi expired member nahi hai.</li> : null}
          {expired.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-2 border-b border-slate-100 py-2">
              <span>{member.name} · {placeText(member)}</span>
              <button type="button" onClick={() => onRenew(member)} className="rounded-lg bg-[#12110e] px-2 py-1 text-xs text-[#f6f3ec]">Edit</button>
            </li>
          ))}
          {gone.map((member) => (
            <li key={member.id} className="border-b border-slate-100 py-2">
              <span className="block">{member.name} · {placeText(member)} · {pretty(member.expiry)}</span>
              <span className="text-xs text-slate-500">List se hata diya. Seat ab kisi aur ki ho sakti hai.</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function Notifications({
  expiring,
  expired,
  pending,
  onRemind,
  onVerify,
}: {
  expiring: Member[];
  expired: Member[];
  pending: Payment[];
  onRemind: (member: Member) => void;
  onVerify: (payment: Payment) => void;
}) {
  const empty = expiring.length + expired.length + pending.length === 0;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Notifications</h2>
      {empty ? (
        <p className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4 text-sm text-slate-500">
          Abhi koi alert nahi. Jab kisi ka month 7 din mein khatam ho, membership expire ho, ya payment pending ho, yahan dikhega.
        </p>
      ) : null}
      {expiring.length > 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-white p-4">
          <h3 className="font-semibold">7 din mein khatam</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {expiring.map((member) => (
              <li key={member.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2">
                <span>{member.name} · {pretty(member.expiry)} · {daysLeft(member.expiry)} din</span>
                <button type="button" onClick={() => onRemind(member)} className="rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white">WhatsApp</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {expired.length > 0 ? (
        <div className="rounded-2xl border border-rose-200 bg-white p-4">
          <h3 className="font-semibold">Expired</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {expired.map((member) => (
              <li key={member.id} className="rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2">
                {member.name} · month {pretty(member.expiry)} ko pura ho gaya
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {pending.length > 0 ? (
        <div className="rounded-2xl border border-violet-200 bg-white p-4">
          <h3 className="font-semibold">Payment pending</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {pending.map((payment) => (
              <li key={payment.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2">
                <span>{payment.name} · {rupee(payment.amount)}</span>
                <button type="button" onClick={() => onVerify(payment)} className="rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white">Verify</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function WhatsApp({
  members,
  text,
  onText,
  onSend,
}: {
  members: Member[];
  text: string;
  onText: (value: string) => void;
  onSend: (member: Member) => void;
}) {
  return (
    <section className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
      <h2 className="text-lg font-semibold">WhatsApp</h2>
      <p className="mt-1 text-sm text-slate-500">
        Library number <b>93413 77075</b> se reminder jaayega. Message yahan bhara rehta hai. WhatsApp dabao, phir Send.
      </p>
      <textarea value={text} onChange={(event) => onText(event.target.value)} className="mt-3 w-full rounded-xl border px-3 py-2" rows={3} />
      <ul className="mt-3 space-y-2 text-sm">
        {members.length === 0 ? <li className="text-slate-500">Pehle Members mein naam aur phone add karo. Phir yahan se reminder jaayega.</li> : null}
        {members.map((member) => {
          const left = daysLeft(member.expiry);
          const tag = left <= 0 ? "Expired" : left <= 7 ? `${left} din baaki` : "Active";
          return (
            <li key={member.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2">
              <span>
                <span className="block font-medium">{member.name}</span>
                <span className="text-slate-500">{member.phone} · {pretty(member.expiry)} · {tag}</span>
              </span>
              <button type="button" onClick={() => onSend(member)} className="shrink-0 rounded-lg bg-[#12110e] px-3 py-2 text-xs text-white">
                WhatsApp
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function joinDate(member: Member) {
  return member.joined || monthBefore(member.expiry);
}

function pdfText(value: string) {
  return value.replace(/[^\x20-\x7E]/g, " ").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function makePdf(lines: string[]) {
  const size = 40;
  const source = lines.length ? lines : ["No members"];
  const chunks: string[][] = [];
  for (let index = 0; index < source.length; index += size) chunks.push(source.slice(index, index + size));
  const fontId = 3;
  const objects: string[] = [];
  const pageIds: number[] = [];
  chunks.forEach((chunk, index) => {
    const pageId = 4 + index * 2;
    const streamId = pageId + 1;
    pageIds.push(pageId);
    const body = ["BT", "/F1 11 Tf", "48 800 Td", "16 TL", ...chunk.map((line) => `(${pdfText(line).slice(0, 95)}) Tj T*`), "ET"].join("\n");
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${streamId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`;
    objects[streamId] = `<< /Length ${body.length} >>\nstream\n${body}\nendstream`;
  });
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  objects[fontId] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const start = pdf.length;
  pdf += `xref\n0 ${objects.length}\n`;
  pdf += "0000000000 65535 f \n";
  for (let id = 1; id < objects.length; id += 1) pdf += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  return pdf;
}

function admissionsIn(members: Member[], month: string) {
  return members
    .filter((member) => joinDate(member).startsWith(month))
    .sort((a, b) => joinDate(a).localeCompare(joinDate(b)) || a.name.localeCompare(b.name));
}

function downloadAdmissionsExcel(members: Member[], month: string) {
  const joined = admissionsIn(members, month);
  const cell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const rows = [
    ["No", "Name", "Phone", "Seat", "Shift", "Joined", "Month end", "Status"],
    ...joined.map((member, index) => [
      index + 1,
      member.name,
      member.phone,
      member.seat,
      placeText(member),
      pretty(joinDate(member)),
      pretty(member.expiry),
      stillIn(member.expiry) ? "Active" : "Expired",
    ]),
  ];
  const csv = `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\n")}`;
  const file = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `namrata-admissions-${month}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadAdmissions(members: Member[], month: string) {
  const joined = admissionsIn(members, month);
  const label = new Date(`${month}-01T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const lines = [
    "Namrata Study Library, Jamui",
    `Admissions in ${label}`,
    `Total: ${joined.length}`,
    "",
    "No.  Name                    Phone        Seat  Shift       Joined",
    ...joined.map((member, index) => {
      const name = member.name.padEnd(22, " ").slice(0, 22);
      return `${String(index + 1).padStart(2, " ")}   ${name}  ${member.phone.padEnd(12, " ")}  ${placeText(member)}  ${pretty(joinDate(member))}`;
    }),
  ];
  if (joined.length === 0) lines.push("No admission in this month.");
  const file = new Blob([makePdf(lines)], { type: "application/pdf" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `namrata-admissions-${month}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}
function Reports({
  members,
  books,
  seats,
}: {
  members: Member[];
  books: ReturnType<typeof booksOf>;
  seats: Data["seats"];
}) {
  const [month, setMonth] = useState(() => dayStamp(0).slice(0, 7));
  const joined = admissionsIn(members, month);
  const label = new Date(`${month}-01T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <section className="space-y-4">
      <article className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
        <h2 className="text-lg font-semibold">Members joined</h2>
        <p className="mt-1 text-sm text-slate-500">Is mahine jinhone admission liya, woh sab apne aap PDF mein aate hain. Naam alag se chunne ki zaroorat nahi.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="rounded-xl border border-[#e4ddd2] px-3 py-2" />
          <button type="button" onClick={() => downloadAdmissions(members, month)} className="rounded-xl bg-[#12110e] px-4 py-2 text-sm text-[#f6f3ec]">
            Download PDF
          </button>
          <button type="button" onClick={() => downloadAdmissionsExcel(members, month)} className="rounded-xl border border-[#12110e] px-4 py-2 text-sm">
            Excel
          </button>
        </div>
        <p className="mt-4 text-3xl font-semibold">{joined.length}</p>
        <p className="text-sm text-slate-500">{label}</p>
        <ul className="mt-3 space-y-2 text-sm">
          {joined.length === 0 ? <li className="text-slate-500">Is mahine koi naya member nahi hai.</li> : null}
          {joined.map((member) => (
            <li key={member.id} className="flex justify-between gap-2 border-t border-[#e4ddd2] py-2">
              <span>{member.name}</span>
              <span className="text-slate-500">{pretty(joinDate(member))} · {placeText(member)}</span>
            </li>
          ))}
        </ul>
      </article>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="Overall collected" value={rupee(books.total)} hint="Cash + UPI from real payments" tone="bg-white" />
        <Stat label="This month" value={rupee(books.monthTotal)} hint="Confirmed this month" tone="bg-white" />
        <Stat label="Cash" value={rupee(books.cash)} hint={`${books.cashCount} payments`} tone="bg-white" />
        <Stat label="UPI" value={rupee(books.upi)} hint={`${books.upiCount} payments`} tone="bg-white" />
        <Stat label="Still pending" value={rupee(books.pendingAmount)} hint={`${books.pendingCount} not in the total`} tone="bg-white" />
        <Stat label="Members on roll" value={String(members.length)} hint="Saved on this desk" tone="bg-white" />
        <Stat label="Morning fill" value={`${seats.Morning}/${SEATS}`} hint="6:00 am – 12:00 pm" tone="bg-white" />
        <Stat label="Night fill" value={`${seats.Night}/${SEATS}`} hint="9:00 pm – 6:00 am" tone="bg-white" />
      </div>
    </section>
  );
}

function RecycleBin({
  items,
  onRestore,
  onPurge,
}: {
  items: Trash[];
  onRestore: (item: Trash) => void;
  onPurge: (item: Trash) => void;
}) {
  return (
    <section className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
      <h2 className="text-lg font-semibold">Recycle Bin</h2>
      <p className="mt-1 text-sm text-slate-500">
        Delete kiya hua yahan aata hai. 1 mahine baad apne aap hamesha ke liye hat jaata hai. Usse pehle wapas la sakte ho.
      </p>
      {items.length === 0 ? <p className="mt-4 text-sm text-slate-500">Bin khali hai.</p> : null}
      <ul className="mt-4 space-y-2 text-sm">
        {items.map((item) => {
          const name = item.kind === "member" ? item.member?.name : item.payment?.name;
          const detail = item.kind === "member" && item.member ? placeText(item.member) : item.kind === "payment" ? rupee(item.payment?.amount ?? 0) : "";
          return (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2">
              <span>
                <span className="block font-medium">{name}</span>
                <span className="text-slate-500">
                  {item.kind === "member" ? "Member" : "Payment"} · {detail} · delete {pretty(item.deletedOn)} · {pretty(addMonth(item.deletedOn))} ko hat jaayega
                </span>
              </span>
              <span className="flex gap-1">
                <button type="button" onClick={() => onRestore(item)} className="rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white">
                  Wapas lao
                </button>
                <button type="button" onClick={() => onPurge(item)} className="rounded-lg bg-rose-600 px-2 py-1 text-xs text-white">
                  Abhi hatao
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Receipt({ slip, onClose }: { slip: Slip; onClose: () => void }) {
  function send() {
    const phone = slip.phone.replace(/\D/g, "").slice(-10);
    const text = `Namrata Study Library\nReceipt ${slip.no}\n${slip.name}\n${slip.shift}\nPaid ${rupee(slip.amount)} ${slip.mode}\n${pretty(slip.from)} se ${pretty(slip.till)} tak`;
    const url = `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) window.location.href = url;
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#12110e]/45 p-3 sm:place-items-center" onClick={onClose}>
      <article className="w-full max-w-sm rounded-2xl bg-[#fffdf8] p-5 text-[#1a1814] shadow-xl" onClick={(event) => event.stopPropagation()}>
        <p className="text-[11px] tracking-[0.22em] text-[#c4a35a]">NAMRATA STUDY LIBRARY</p>
        <h2 className="mt-1 text-2xl font-semibold">Receipt</h2>
        <p className="text-xs text-slate-500">{slip.no} · Jamui</p>
        <dl className="mt-4 space-y-1.5 text-sm">
          <div className="flex justify-between gap-3"><dt>Name</dt><dd className="font-medium">{slip.name}</dd></div>
          <div className="flex justify-between gap-3"><dt>Phone</dt><dd>{slip.phone}</dd></div>
          <div className="flex justify-between gap-3"><dt>Shifts</dt><dd className="text-right">{slip.shift}</dd></div>
          <div className="flex justify-between gap-3"><dt>From</dt><dd>{pretty(slip.from)}</dd></div>
          <div className="flex justify-between gap-3"><dt>Till</dt><dd>{pretty(slip.till)}</dd></div>
        </dl>
        <p className="mt-4 text-3xl font-semibold">{rupee(slip.amount)}</p>
        <p className="text-sm text-slate-500">{slip.mode} · paid {pretty(slip.paidOn)}</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button type="button" onClick={send} className="rounded-xl bg-[#12110e] py-2 text-xs text-[#f6f3ec]">WhatsApp</button>
          <button type="button" onClick={() => downloadSlip(slip)} className="rounded-xl border border-[#12110e] py-2 text-xs">PDF</button>
          <button type="button" onClick={onClose} className="rounded-xl border border-[#e4ddd2] py-2 text-xs">Band</button>
        </div>
      </article>
    </div>
  );
}

function SettingsView({
  currentUser,
  adminUsers,
  onRefreshAdmins,
  onNotify,
  onSave,
}: {
  currentUser: User;
  adminUsers: AdminUserEntry[];
  onRefreshAdmins: () => Promise<void>;
  onNotify: (msg: string) => void;
  onSave: (config: DeskConfig) => void;
}) {
  const saved = useDesk();
  const [form, setForm] = useState(saved);
  useEffect(() => {
    setForm(saved);
  }, [saved]);
  const [newAdminId, setNewAdminId] = useState("");
  const [newAdminPass, setNewAdminPass] = useState("");
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminMsg, setAdminMsg] = useState("");
  const [adminErr, setAdminErr] = useState("");
  const [myNewPass, setMyNewPass] = useState("");
  const field = "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2";
  const hasPasswordProvider = currentUser.providerData.some((provider) => provider.providerId === "password");

  async function handleAddAdminId(event: FormEvent) {
    event.preventDefault();
    const id = newAdminId.trim();
    if (!id) {
      setAdminErr("Pehle Admin ID likhein.");
      return;
    }
    if (newAdminPass.length < 6) {
      setAdminErr("Password kam se kam 6 characters ka hona chahiye.");
      return;
    }
    setAdminBusy(true);
    setAdminErr("");
    setAdminMsg("");
    try {
      const created = await createOrAuthorizeAdminId(id, newAdminPass);
      await onRefreshAdmins();
      const label = formatAdminIdLabel(created.email);
      setAdminMsg(`Admin ID "${label}" activate ho gayi hai! Ab aap is ID aur apne password se login kar sakte hain.`);
      onNotify(`Admin ID ${label} active`);
      setNewAdminId("");
      setNewAdminPass("");
    } catch (err) {
      setAdminErr(err instanceof Error ? err.message : "Admin ID activate nahi ho paayi.");
    } finally {
      setAdminBusy(false);
    }
  }

  async function handleRemoveAdmin(uid: string, email: string) {
    setAdminBusy(true);
    setAdminErr("");
    setAdminMsg("");
    try {
      await removeAdminUser(uid);
      await onRefreshAdmins();
      onNotify(`${formatAdminIdLabel(email)} hata diya gaya`);
    } catch (err) {
      setAdminErr(err instanceof Error ? err.message : "Remove failed");
    } finally {
      setAdminBusy(false);
    }
  }

  async function handleChangeOwnPassword(event: FormEvent) {
    event.preventDefault();
    if (myNewPass.length < 6) {
      setAdminErr("Naya password kam se kam 6 characters ka rakhein.");
      return;
    }
    setAdminBusy(true);
    setAdminErr("");
    setAdminMsg("");
    try {
      await updatePassword(currentUser, myNewPass);
      setMyNewPass("");
      setAdminMsg("Aapka password update ho gaya hai.");
      onNotify("Password badal gaya");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Password update failed";
      if (msg.includes("auth/requires-recent-login")) {
        setAdminErr("Security ke liye ek baar Sign out karke dobara login karein, fir password badlein.");
      } else {
        setAdminErr(msg);
      }
    } finally {
      setAdminBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
        <h2 className="text-lg font-semibold">Admin Login ID &amp; Password</h2>
        {adminErr ? <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{adminErr}</p> : null}
        {adminMsg ? <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{adminMsg}</p> : null}

        <form onSubmit={handleAddAdminId} className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="text-sm text-slate-600">
            Admin ID
            <input
              type="text"
              value={newAdminId}
              onChange={(event) => setNewAdminId(event.target.value)}
              placeholder="namrataadmin"
              className={field}
            />
          </label>
          <label className="text-sm text-slate-600">
            Password
            <input
              type="password"
              value={newAdminPass}
              onChange={(event) => setNewAdminPass(event.target.value)}
              placeholder="Kam se kam 6 characters"
              className={field}
            />
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={adminBusy}
              className="w-full rounded-xl bg-[#12110e] px-4 py-2.5 text-sm font-medium text-[#f6f3ec] disabled:opacity-60"
            >
              {adminBusy ? "Saving..." : "Activate Admin ID"}
            </button>
          </div>
        </form>

        {adminUsers.length > 0 ? (
          <div className="mt-4 space-y-2 border-t border-[#e4ddd2] pt-3">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Active Admin IDs</p>
            {adminUsers.map((item) => (
              <div key={item.uid} className="flex items-center justify-between gap-2 rounded-xl border border-[#e4ddd2] px-3 py-2 text-sm">
                <span className="font-medium text-[#1a1814]">{formatAdminIdLabel(item.email)}</span>
                {item.uid === currentUser.uid ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-700">Current</span>
                ) : (
                  <button
                    type="button"
                    disabled={adminBusy}
                    onClick={() => handleRemoveAdmin(item.uid, item.email)}
                    className="text-xs text-rose-600 underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : null}

        {hasPasswordProvider ? (
          <form onSubmit={handleChangeOwnPassword} className="mt-4 flex flex-wrap items-end gap-3 border-t border-[#e4ddd2] pt-3">
            <label className="min-w-[200px] flex-1 text-sm text-slate-600">
              Current ID ({formatAdminIdLabel(currentUser.email)}) ka naya password
              <input
                type="password"
                value={myNewPass}
                onChange={(event) => setMyNewPass(event.target.value)}
                placeholder="Naya password"
                className={field}
              />
            </label>
            <button
              type="submit"
              disabled={adminBusy}
              className="rounded-xl border border-[#12110e] px-4 py-2.5 text-sm font-medium text-[#12110e] disabled:opacity-60"
            >
              Password Update Karein
            </button>
          </form>
        ) : null}
      </section>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(form);
        }}
      >
        <section className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
          <h2 className="text-lg font-semibold">Library</h2>
          <p className="mt-1 text-sm text-slate-500">Yahan se badloge to naya build nahi chahiye. Save ke baad site aur admin dono par lagega.</p>
          <label className="mt-3 block text-sm text-slate-600">Phone
            <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className={field} />
          </label>
          <label className="mt-3 block text-sm text-slate-600">Address
            <input value={form.place} onChange={(event) => setForm({ ...form, place: event.target.value })} className={field} />
          </label>
        </section>
        <section className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
          <h2 className="text-lg font-semibold">Shift time</h2>
          <div className="mt-3 space-y-3">
            {form.shifts.map((shift) => (
              <div key={shift.id} className="grid gap-2 sm:grid-cols-2">
                <label className="text-sm text-slate-600">Naam
                  <input
                    value={shift.label}
                    onChange={(event) => setForm({ ...form, shifts: form.shifts.map((item) => item.id === shift.id ? { ...item, label: event.target.value } : item) })}
                    className={field}
                  />
                </label>
                <label className="text-sm text-slate-600">Time
                  <input
                    value={shift.time}
                    onChange={(event) => setForm({ ...form, shifts: form.shifts.map((item) => item.id === shift.id ? { ...item, time: event.target.value } : item) })}
                    className={field}
                  />
                </label>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
          <h2 className="text-lg font-semibold">Admission plans</h2>
          <div className="mt-3 space-y-3">
            {form.plans.map((plan) => (
              <div key={plan.id} className="rounded-xl border border-[#e4ddd2] p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="text-sm text-slate-600">Plan
                    <input
                      value={plan.label}
                      onChange={(event) => setForm({ ...form, plans: form.plans.map((item) => item.id === plan.id ? { ...item, label: event.target.value } : item) })}
                      className={field}
                    />
                  </label>
                  <label className="text-sm text-slate-600">Time
                    <input
                      value={plan.time}
                      onChange={(event) => setForm({ ...form, plans: form.plans.map((item) => item.id === plan.id ? { ...item, time: event.target.value } : item) })}
                      className={field}
                    />
                  </label>
                </div>
                <div className="mt-2 flex flex-wrap gap-3 text-sm">
                  {form.shifts.map((shift) => (
                    <label key={shift.id} className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={plan.shifts.includes(shift.id)}
                        onChange={() => {
                          const shifts = plan.shifts.includes(shift.id)
                            ? plan.shifts.filter((id) => id !== shift.id)
                            : [...plan.shifts, shift.id];
                          setForm({ ...form, plans: form.plans.map((item) => item.id === plan.id ? { ...item, shifts } : item) });
                        }}
                      />
                      {shift.label}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
        <button type="submit" className="rounded-xl bg-[#12110e] px-4 py-3 text-[#f6f3ec]">Save settings</button>
      </form>
    </div>
  );
}
