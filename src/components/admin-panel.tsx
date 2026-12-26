import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Armchair,
  Bell,
  BookOpen,
  Calendar,
  Check,
  Clock,
  CloudSun,
  CreditCard,
  CircleHelp,
  LayoutDashboard,
  LayoutGrid,
  List,
  LogOut,
  Megaphone,
  MessageCircle,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import {
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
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
import { OrbitLoader } from "@/components/orbit-loader";

type Shift = "Morning" | "Afternoon" | "Evening" | "Night";

const DEFAULT_WA_TEMPLATE =
  "Dear Library Member,\n\nYour membership plan is set to expire on [Expiry Date]. Kindly renew your plan on time to avoid your seat being allotted to another member.\n\nRegards,\nOwner | Namrata Library";

const DEFAULT_WA_EXPIRED_TEMPLATE =
  "Dear Student,\n\nYour library membership plan has expired. Please renew your plan to retain your reserved seat and continue your studies without interruption.\n\nNamrata Library";

const SEATS = 100;

const SHIFTS: { id: Shift; time: string; bar: string }[] = [
  { id: "Morning", time: "6:00 am – 11:00 am", bar: "bg-[#2a4427]" },
  { id: "Afternoon", time: "11:00 am – 4:00 pm", bar: "bg-[#3f623b]" },
  { id: "Evening", time: "4:00 pm – 9:00 pm", bar: "bg-[#c4a35a]" },
  { id: "Night", time: "9:00 pm – 6:00 am", bar: "bg-[#8a6624]" },
];

const PLANS: { id: string; label: string; time: string; shifts: Shift[] }[] = [
  { id: "Morning", label: "Morning shift", time: "6:00 am – 11:00 am", shifts: ["Morning"] },
  { id: "Afternoon", label: "Afternoon shift", time: "11:00 am – 4:00 pm", shifts: ["Afternoon"] },
  { id: "Evening", label: "Evening shift", time: "4:00 pm – 9:00 pm", shifts: ["Evening"] },
  { id: "12", label: "10 hour shift", time: "6:00 am – 4:00 pm", shifts: ["Morning", "Afternoon"] },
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
  if (hit) return hit.label;
  if (ids.length === 1) return `${ids[0]} shift`;
  return ids.length > 0 ? ids.join(" + ") : "1 shift";
}

function defaultConfig(): DeskConfig {
  return {
    at: 0,
    phone: "9341377075",
    place: "Near MBS Mall, Jhajha Bus Stand, Jamui, Bihar",
    noticeText: "Admission Open · AC & Non-AC Seats Available · Free 10-Min Trial Visit Daily",
    noticeActive: true,
    shifts: SHIFTS.map((shift) => ({ id: shift.id, label: `${shift.id} shift`, time: shift.time })),
    plans: PLANS.map((plan) => ({ id: plan.id, label: plan.label, time: plan.time, shifts: [...plan.shifts] })),
  };
}

const LEGACY_SHIFT_TIMES: Record<string, string> = {
  "6:00 am – 12:00 pm": "6:00 am – 11:00 am",
  "12:00 pm – 6:00 pm": "11:00 am – 4:00 pm",
  "6:00 pm – 9:00 pm": "4:00 pm – 9:00 pm",
  "6:00 am – 6:00 pm": "6:00 am – 4:00 pm",
};

function configOf(raw?: DeskConfig): DeskConfig {
  const base = defaultConfig();
  if (!raw) return base;
  return {
    at: raw.at || 0,
    phone: (raw.phone || base.phone).replace(/\D/g, "").slice(-10) || base.phone,
    place: raw.place?.trim() || base.place,
    noticeText: raw.noticeText !== undefined ? raw.noticeText : base.noticeText,
    noticeActive: typeof raw.noticeActive === "boolean" ? raw.noticeActive : base.noticeActive,
    shifts: base.shifts.map((shift) => {
      const hit = raw.shifts?.find((item) => item.id === shift.id);
      const rawTime = hit?.time?.trim() || "";
      const time = (rawTime && LEGACY_SHIFT_TIMES[rawTime]) || rawTime || shift.time;
      return { id: shift.id, label: hit?.label?.trim() || shift.label, time };
    }),
    plans: base.plans.map((plan) => {
      const hit = raw.plans?.find((item) => item.id === plan.id);
      const shifts = (hit?.shifts ?? plan.shifts).filter((id): id is Shift => base.shifts.some((shift) => shift.id === id));
      const rawTime = hit?.time?.trim() || "";
      const time = (rawTime && LEGACY_SHIFT_TIMES[rawTime]) || rawTime || plan.time;
      const rawLabel = hit?.label?.trim() || "";
      const label = plan.id === "12" && rawTime === "6:00 am – 6:00 pm" && rawLabel === "12 hour shift"
        ? plan.label
        : rawLabel || plan.label;
      return { id: plan.id, label, time, shifts: shifts.length ? shifts : plan.shifts };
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
  renewals?: number;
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
  noticeText?: string;
  noticeActive?: boolean;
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
  { id: "members", label: "Student Admission", icon: Users },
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

function renewalCountOf(member: Member, payments: Payment[]) {
  if (typeof member.renewals === "number" && Number.isFinite(member.renewals)) {
    return Math.min(999, Math.max(0, Math.round(member.renewals)));
  }
  const confirmedCount = payments.filter((payment) => payment.status === "Confirmed" && payFor(member, payment)).length;
  return Math.max(0, confirmedCount - 1);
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
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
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

const SPLASH_MS = 350;

function DeskSplash() {
  return <OrbitLoader caption="Admin Desk Portal" label="Loading" />;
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
  const [waText, setWaText] = useState(DEFAULT_WA_TEMPLATE);
  const [waExpiredText, setWaExpiredText] = useState(DEFAULT_WA_EXPIRED_TEMPLATE);
  const [slip, setSlip] = useState<Slip | null>(null);
  const [renewId, setRenewId] = useState<number | null>(null);
  const [seatShift, setSeatShift] = useState<"All" | Shift>("All");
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  useEffect(() => {
    void getRedirectResult(auth).catch((err) => {
      if (err instanceof Error && !err.message.includes("no-auth-event")) {
        setAuthError(err.message);
      }
    });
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
    const isExpired = daysLeft(member.expiry) <= 0;
    const template =
      custom?.trim() ||
      (isExpired
        ? waExpiredText.trim() || DEFAULT_WA_EXPIRED_TEMPLATE
        : waText.trim() || DEFAULT_WA_TEMPLATE);
    const body = template
      .replaceAll("{name}", member.name)
      .replaceAll("{seat}", placeText(member))
      .replaceAll("{date}", pretty(member.expiry))
      .replace(/\[Expiry Date\]/gi, pretty(member.expiry));
    note(`WhatsApp khul gaya · ${member.name}`);
    const url = `https://wa.me/91${phone}?text=${encodeURIComponent(body)}`;
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) window.location.href = url;
  }

  function renew(member: Member, plan: { joined: string; expiry: string; holds: Hold[]; renewals?: number; address?: string }) {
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
          item.id === member.id
            ? withHolds(
                {
                  ...item,
                  joined: plan.joined,
                  expiry: plan.expiry,
                  ...(plan.address !== undefined ? { address: plan.address.trim() } : {}),
                  renewals:
                    typeof plan.renewals === "number" && Number.isFinite(plan.renewals)
                      ? Math.min(999, Math.max(0, Math.round(plan.renewals)))
                      : Math.min(999, renewalCountOf(item, current.payments) + 1),
                },
                plan.holds,
              )
            : item,
        ),
      }),
      `${member.name} ab ${pretty(plan.joined)} se ${pretty(plan.expiry)} tak`,
    );
    return true;
  }

  function setMemberRenewals(member: Member, count: number) {
    const nextCount = Math.min(999, Math.max(0, Math.round(Number(count) || 0)));
    commit(
      (current) => ({
        ...current,
        members: current.members.map((item) => (item.id === member.id ? { ...item, renewals: nextCount } : item)),
      }),
      `${member.name} · Total Renewals: ${nextCount}`,
    );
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
    draft: { name: string; phone: string; joined: string; expiry: string; fee: number; holds: Hold[]; address: string; renewed?: boolean; renewals?: number },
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
      const nextRenewals =
        typeof draft.renewals === "number" && Number.isFinite(draft.renewals)
          ? Math.min(999, Math.max(0, Math.round(draft.renewals)))
          : draft.renewed || draft.expiry > member.expiry
            ? Math.min(999, renewalCountOf(member, current.payments) + 1)
            : member.renewals;
      const nextMember = withHolds(
        {
          ...member,
          name: draft.name.trim(),
          phone,
          joined: draft.joined,
          expiry: draft.expiry,
          address: draft.address.trim(),
          ...(nextRenewals !== undefined ? { renewals: nextRenewals } : {}),
        },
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
      (current) => ({
        ...current,
        trash: current.trash.filter((row) => row.id !== item.id),
        former:
          item.kind === "member" && item.member
            ? (current.former ?? []).filter((row) => row.id !== item.member?.id)
            : current.former,
      }),
      "Permanently deleted",
    );
  }

  function removeFormer(member: Member) {
    commit(
      (current) => ({
        ...current,
        former: (current.former ?? []).filter((row) => row.id !== member.id),
      }),
      `${member.name} removed from past records`,
    );
  }

  function clearFormer() {
    commit(
      (current) => ({
        ...current,
        former: [],
      }),
      "All past records cleared",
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
    return left > 0 && left <= 3;
  });
  const expired = data.members.filter((member) => !stillIn(member.expiry));
  const active = data.members.filter((member) => daysLeft(member.expiry) > 3).length;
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
  const today = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  async function handleGoogleSignIn() {
    setSigningIn(true);
    setAuthError("");
    setAuthInfo("");
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const code = typeof err === "object" && err !== null && "code" in err ? String((err as { code?: unknown }).code) : "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/operation-not-supported-in-this-environment" ||
        code === "auth/web-storage-unsupported"
      ) {
        try {
          await signInWithRedirect(auth, googleAuthProvider);
          return;
        } catch (redirectErr) {
          setAuthError(redirectErr instanceof Error ? redirectErr.message : "Sign-in failed");
        }
      } else {
        setAuthError(err instanceof Error ? err.message : "Sign-in failed");
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function handlePasswordSignIn(event: FormEvent) {
    event.preventDefault();
    const rawId = loginEmail.trim();
    const email = resolveAdminLoginEmail(rawId);
    if (!email || !loginPassword) {
      setAuthError("Please enter both your Admin ID and password.");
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
        setAuthError("Email/Password sign-in is not enabled in Firebase Console.");
      } else if (msg.includes("auth/invalid-credential") || msg.includes("auth/wrong-password") || msg.includes("auth/user-not-found")) {
        if (!rawId.includes("@")) {
          setAuthError("Invalid Admin ID or password. For first-time setup, sign in with Google and activate your Admin ID in Settings.");
        } else {
          setAuthError("Invalid email or password.");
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
      setAuthError("Please enter a valid email address to receive a password reset link.");
      return;
    }
    setSigningIn(true);
    setAuthError("");
    setAuthInfo("");
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthInfo(`Password reset link sent to ${email}.`);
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
      setAuthInfo(`Verification email sent to ${user.email ?? ""}.`);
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
          setAuthError("Your email is not verified yet. Please check your Inbox/Spam and open the verification link.");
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
      <div
        className="relative grid min-h-svh place-items-center overflow-hidden bg-[#f6f3ec] px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-[#1a1814] sm:px-6"
        style={{ fontFamily: '"DM Sans", "Noto Sans Devanagari", sans-serif' }}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(20,51,42,0.08),transparent_60%)]" />
        <div className="relative w-full max-w-sm rounded-3xl border border-[#d8cebe] bg-[#fffdf8] p-7 text-center shadow-[0_20px_50px_rgba(26,24,20,0.08)]">
          <img
            src="/namrata-logo.png"
            alt="Namrata Library"
            className="mx-auto size-24 rounded-2xl bg-[#12110e] object-cover shadow-[0_10px_28px_rgba(18,17,14,0.18)] ring-1 ring-[#c4a35a]/45"
          />
          <p className="mt-5 text-[11px] font-semibold tracking-[0.26em] text-[#14332a]">NAMRATA STUDY LIBRARY</p>
          <h1
            className="mt-2 text-3xl font-semibold text-[#1a1814]"
            style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
          >
            Admin Desk Portal
          </h1>
          <p className="mt-1.5 text-sm text-[#575046]">Enter your Admin ID and password to continue.</p>
          {authError ? <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{authError}</p> : null}
          {authInfo ? <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{authInfo}</p> : null}
          <form onSubmit={handlePasswordSignIn} className="mt-5 space-y-3 text-left">
            <label className="block text-xs font-medium text-[#575046]">
              Admin ID or Email
              <input
                type="text"
                value={loginEmail}
                onChange={(event) => setLoginEmail(event.target.value)}
                placeholder="namrataadmin"
                autoComplete="username"
                className="mt-1 w-full rounded-xl border border-[#d8cebe] bg-[#f8f5ee] px-3 py-2.5 text-sm text-[#1a1814] placeholder:text-[#8c8376] outline-none focus:border-[#14332a]"
              />
            </label>
            <label className="block text-xs font-medium text-[#575046]">
              Password
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  value={loginPassword}
                  onChange={(event) => setLoginPassword(event.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-[#d8cebe] bg-[#f8f5ee] px-3 py-2.5 pr-14 text-sm text-[#1a1814] placeholder:text-[#8c8376] outline-none focus:border-[#14332a]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-2 px-2 text-xs font-medium text-[#14332a]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>
            <button
              type="submit"
              disabled={signingIn}
              className="w-full rounded-xl bg-[#14332a] px-4 py-3 text-sm font-semibold text-[#fffdf8] disabled:opacity-60"
            >
              {signingIn ? "Signing in..." : "Sign In"}
            </button>
            {loginEmail.includes("@") ? (
              <button
                type="button"
                disabled={signingIn}
                onClick={handleResetPassword}
                className="block w-full text-center text-xs font-medium text-[#14332a] underline disabled:opacity-60"
              >
                Set or reset password
              </button>
            ) : null}
          </form>
          <div className="my-4 flex items-center gap-3 text-xs text-[#8c8376]">
            <span className="h-px flex-1 bg-[#d8cebe]" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#d8cebe]" />
          </div>
          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleSignIn}
            className="w-full rounded-xl border border-[#d8cebe] bg-white px-4 py-2.5 text-sm font-medium text-[#1a1814] disabled:opacity-60"
          >
            Sign in with Google
          </button>
          <Link to="/" className="mt-4 inline-block text-xs font-medium text-[#575046] underline">
            Back to Library Homepage
          </Link>
        </div>
      </div>
    );
  }

  const isCustomAdminId = Boolean(user.email?.toLowerCase().endsWith(`@${ADMIN_ID_DOMAIN}`));

  if (!isAdmin && !user.emailVerified && !isCustomAdminId) {
    return (
      <div
        className="relative grid min-h-svh place-items-center overflow-hidden bg-[#f6f3ec] px-6 text-[#1a1814]"
        style={{ fontFamily: '"DM Sans", "Noto Sans Devanagari", sans-serif' }}
      >
        <div className="relative w-full max-w-sm rounded-3xl border border-[#d8cebe] bg-[#fffdf8] p-7 text-center shadow-[0_20px_50px_rgba(26,24,20,0.08)]">
          <p className="text-[11px] font-semibold tracking-[0.26em] text-[#14332a]">EMAIL VERIFICATION</p>
          <h1
            className="mt-2 text-3xl font-semibold text-[#1a1814]"
            style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
          >
            Verify Your Email
          </h1>
          <p className="mt-2 text-sm text-[#575046]">
            For security, please verify <span className="font-medium text-[#1a1814]">{user.email ?? user.uid}</span> to continue.
          </p>
          {authError ? <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{authError}</p> : null}
          {authInfo ? <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{authInfo}</p> : null}
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleCheckVerified}
              className="w-full rounded-xl bg-[#14332a] px-4 py-3 text-sm font-semibold text-[#fffdf8] disabled:opacity-60"
            >
              I Have Verified — Continue
            </button>
            <button
              type="button"
              disabled={signingIn}
              onClick={handleResendVerification}
              className="w-full rounded-xl border border-[#d8cebe] bg-white px-4 py-2.5 text-sm font-medium text-[#1a1814] disabled:opacity-60"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="w-full rounded-xl border border-[#d8cebe] px-4 py-2.5 text-xs text-[#575046]"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div
        className="relative grid min-h-svh place-items-center overflow-hidden bg-[#f6f3ec] px-6 text-[#1a1814]"
        style={{ fontFamily: '"DM Sans", "Noto Sans Devanagari", sans-serif' }}
      >
        <div className="relative w-full max-w-sm rounded-3xl border border-[#d8cebe] bg-[#fffdf8] p-7 text-center shadow-[0_20px_50px_rgba(26,24,20,0.08)]">
          <p className="text-[11px] font-semibold tracking-[0.26em] text-[#14332a]">ACCESS RESTRICTED</p>
          <h1
            className="mt-2 text-3xl font-semibold text-[#1a1814]"
            style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
          >
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-[#575046]">
            Signed in as <span className="font-medium text-[#1a1814]">{formatAdminIdLabel(user.email) || user.uid}</span>. This account is not authorized as an admin.
          </p>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="mt-6 w-full rounded-xl bg-[#14332a] px-4 py-3 text-sm font-semibold text-[#fffdf8]"
          >
            Sign In with Another Account
          </button>
          <Link to="/" className="mt-4 inline-block text-xs font-medium text-[#575046] underline">
            Back to Library Homepage
          </Link>
        </div>
      </div>
    );
  }

  if (!ready) return <DeskSplash />;

  return (
    <DeskContext.Provider value={configOf(data.config)}>
    <div className="admin-shell desk-bg min-h-svh overflow-x-hidden pb-[env(safe-area-inset-bottom)] text-[#1c1915]">
      {menu ? (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMenu(false)}
          className="fixed inset-0 z-20 bg-black/40 backdrop-blur-[1px] lg:hidden"
        />
      ) : null}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r !border-[#2a4427]/60 bg-[#152615] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-[#e3ded3] shadow-xl lg:shadow-none ${menu ? "" : "hidden lg:flex"}`}>
        <div className="flex items-center gap-3 border-b !border-white/10 px-4 py-4 text-[#fffdf8]">
          <span className="grid size-9.5 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#12110e] p-1 ring-1 ring-[#e5c779]/45">
            <img src="/namrata-logo-mark.png" alt="Namrata Library" className="size-full object-contain" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[16px] leading-tight font-bold tracking-tight text-[#fffdf8]">Namrata Library</span>
            <span className="block text-[12px] font-medium text-[#b2c4ae]">Admin Workspace</span>
          </span>
          <button
            type="button"
            onClick={() => setMenu(false)}
            aria-label="Close menu"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-[#c7d7c3] hover:bg-white/10 hover:text-white lg:hidden"
          >
            ✕
          </button>
        </div>
        <nav className="admin-sidebar-nav flex-1 space-y-0.5 overflow-y-auto px-2.5 py-2.5">
          {NAV.map((item) => {
            const activeNav = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setView(item.id);
                  setMenu(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-[14.5px] leading-snug tracking-[0.002em] transition-colors ${
                  activeNav
                    ? "bg-[#e5c779] font-semibold text-[#132213] shadow-sm"
                    : "font-medium text-[#e0e5dc] hover:bg-white/10 hover:text-[#fffdf8]"
                }`}
              >
                <item.icon className={`size-[18px] shrink-0 ${activeNav ? "text-[#132213]" : "text-[#a9bca5]"}`} />
                <span className="truncate">{item.label}</span>
                {item.id === "notifications" && expiring.length > 0 ? (
                  <span className="ml-auto grid size-5 place-items-center rounded-full bg-rose-500 text-[11px] font-semibold text-white tabular-nums">
                    {expiring.length}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
        <div className="m-2.5 flex items-center gap-3 rounded-xl border !border-white/12 bg-white/[0.07] p-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e5c779] text-[12px] font-bold tracking-wide text-[#132213]">
            {(user.displayName || formatAdminIdLabel(user.email) || "AD").slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] leading-tight font-semibold text-[#fffdf8]">
              {user.displayName || formatAdminIdLabel(user.email) || "Admin"}
            </span>
            <div className="mt-0.5 flex items-center gap-2 text-[12px] text-[#b8c8b4]">
              <Link to="/" className="transition-colors hover:text-[#fffdf8]">
                Library
              </Link>
              <span aria-hidden="true" className="opacity-45">·</span>
              <button type="button" onClick={() => signOut(auth)} className="flex items-center gap-1 transition-colors hover:text-[#fffdf8]">
                <LogOut className="size-3.5" /> Sign out
              </button>
            </div>
          </span>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-[#e2dacd] bg-[#f8f5ef]/92 px-3 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur-md sm:gap-3 sm:px-6 sm:py-3.5 lg:px-8">
          <button
            type="button"
            className="shrink-0 rounded-xl border border-[#dcd3c4] bg-[#fffdf8] px-3 py-2 text-[13px] font-semibold text-[#161410] hover:bg-[#f2ece1] lg:hidden"
            onClick={() => setMenu((open) => !open)}
          >
            Menu
          </button>
          <label className="flex min-w-0 flex-1 max-w-xl items-center gap-2 rounded-xl border border-[#ddd4c6] bg-[#fffdf8] px-3 py-2 text-[#5a5247] shadow-[0_1px_3px_rgba(26,24,20,0.04)] transition-all focus-within:border-[#2a4427]/60 focus-within:ring-2 focus-within:ring-[#2a4427]/12 sm:gap-2.5 sm:px-4 sm:py-2.5">
            <Search className="size-4 shrink-0 text-[#72685c] sm:size-4.5" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, phone, seat..."
              className="min-w-0 w-full bg-transparent text-[14px] text-[#161410] placeholder:text-[#867c6f] outline-none sm:text-[15px]"
            />
          </label>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <span className="hidden items-center gap-2 px-2.5 text-[14px] font-medium text-[#4a4339] tabular-nums lg:inline-flex">
              <Calendar className="size-4 text-[#8a6624]" />
              {today}
            </span>
            <button
              type="button"
              aria-label="Notifications"
              className="relative grid size-9.5 shrink-0 place-items-center rounded-xl border border-[#ddd4c6] bg-[#fffdf8] text-[#2b2620] shadow-[0_1px_3px_rgba(26,24,20,0.04)] hover:border-[#c9bfae] hover:bg-[#f3ede2] sm:size-10"
              onClick={() => setView("notifications")}
            >
              <Bell className="size-4 sm:size-4.5" />
              {expiring.length > 0 ? (
                <span className="absolute -top-1 -right-1 grid size-4.5 place-items-center rounded-full bg-rose-500 text-[10px] font-semibold text-white tabular-nums">
                  {Math.min(expiring.length, 9)}
                </span>
              ) : null}
            </button>
            {view === "trash" ? null : (
              <button
                type="button"
                aria-label="Recycle Bin"
                onClick={() => setView("trash")}
                className="relative inline-flex h-9.5 shrink-0 items-center gap-2 rounded-xl border border-[#ddd4c6] bg-[#fffdf8] px-2.5 text-[13.5px] font-semibold text-[#231f1a] shadow-[0_1px_3px_rgba(26,24,20,0.04)] hover:border-[#c9bfae] hover:bg-[#f3ede2] sm:h-10 sm:px-3.5"
              >
                <Trash2 className="size-4 text-[#5a5247]" />
                <span className="hidden sm:inline">Bin</span>
                {(data.trash ?? []).length > 0 ? (
                  <span className="absolute -top-1 -right-1 grid size-4.5 place-items-center rounded-full bg-rose-600 text-[10px] font-semibold text-white tabular-nums">
                    {data.trash.length}
                  </span>
                ) : null}
              </button>
            )}
          </div>
        </header>
        <div className="flex gap-1.5 overflow-x-auto border-b border-[#e4ddd2] bg-[#fffdf8] px-3 py-2 lg:hidden">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                view === item.id
                  ? "bg-[#1b331a] text-[#fffdf8]"
                  : "border border-[#e4ddd2] bg-[#faf7f1] text-[#3c362e]"
              }`}
            >
              <item.icon className="size-3.5" />
              {item.label}
            </button>
          ))}
        </div>

        <main className="mx-auto max-w-[1380px] p-4 sm:p-6 lg:p-8">
          <div key={view} className="admin-view-enter space-y-6">
          {adminUsersLoaded && adminUsers.length === 0 && view !== "settings" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dfd5c4] bg-[#fffdf8] px-5 py-3.5 text-sm shadow-[0_1px_2px_rgba(26,24,20,0.03)]">
              <p className="text-[#1c1915]">
                Open Settings to activate your custom <strong className="font-semibold">Admin ID and Password</strong>.
              </p>
              <button
                type="button"
                onClick={() => setView("settings")}
                className="rounded-xl bg-[#1d321b] px-3.5 py-2 text-xs font-semibold text-[#fffdf8] hover:bg-[#2a4427]"
              >
                Open Settings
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
              onOpenShift={(next) => {
                setSeatShift(next);
                setView("seats");
              }}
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
              onUpdateRenewals={setMemberRenewals}
              renewId={renewId}
              onReceipt={(member, payment) => setSlip(slipOf(member, payment))}
              former={data.former ?? []}
              onRemoveFormer={removeFormer}
              onClearFormer={clearFormer}
            />
          ) : null}
          {view === "seats" ? (
            <Seats
              members={data.members}
              payments={data.payments}
              shift={seatShift}
              onShiftChange={setSeatShift}
              onMove={moveSeat}
              onSave={saveStudent}
              onUpdateRenewals={setMemberRenewals}
              onAddMember={() => setView("members")}
            />
          ) : null}
          {view === "shifts" ? (
            <Shifts
              members={data.members}
              onOpenShift={(next) => {
                setSeatShift(next);
                setView("seats");
              }}
            />
          ) : null}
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
              payments={data.payments}
              onRemind={remind}
              onRenew={(member) => {
                setRenewId(member.id);
                setView("members");
              }}
            />
          ) : null}
          {view === "notifications" ? (
            <Notifications
              expiring={expiring}
              expired={expired}
              pending={pending}
              onRemind={remind}
              onVerify={verify}
              onSaveNotice={(noticeText, noticeActive) => {
                commit(
                  (current) => ({
                    ...current,
                    config: {
                      ...configOf(current.config),
                      noticeText: noticeText.trim().slice(0, 220),
                      noticeActive,
                      at: Date.now(),
                    },
                  }),
                  noticeActive ? "Website Notice live ho gaya!" : "Website Notice hide ho gaya.",
                );
              }}
            />
          ) : null}
          {view === "whatsapp" ? (
            <WhatsApp
              members={[...data.members].sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry))}
              text={waText}
              expiredText={waExpiredText}
              onText={setWaText}
              onExpiredText={setWaExpiredText}
              onSend={(member) => remind(member)}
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
          </div>
        </main>
      </div>
      {toast ? <p className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-xl bg-[#162816] px-4 py-2.5 text-sm font-medium text-[#fffdf8] shadow-lg ring-1 ring-white/15">{toast}</p> : null}
      {slip ? <Receipt slip={slip} onClose={() => setSlip(null)} /> : null}
    </div>
    </DeskContext.Provider>
  );
}

function Guide({ onOpen }: { onOpen: (view: View) => void }) {
  const [lang, setLang] = useState<"en" | "hi">("en");
  const isHi = lang === "hi";

  const quickRules = isHi
    ? [
        "1 महीना (या प्लान) पूरा होते ही छात्र अपने-आप Expired हो जाता है और उसकी सीट गोल्ड (Held) रंग में दिखती है।",
        "छात्र को Delete करने से उसका पुराना पेमेंट नहीं हटता — Total Collection कम करने के लिए Payments टैब से एंट्री Delete करें।",
        "Renew / Edit करने से केवल तारीख (Start / Expiry) आगे बढ़ती है; नई फीस अलग से Payments टैब में जोड़ें।",
        "ऊपर दिए Search बॉक्स से किसी भी छात्र को नाम, फोन नंबर या सीट नंबर से तुरंत खोज सकते हैं।",
      ]
    : [
        "Students automatically turn Expired after their plan end date; their seat stays held in Gold until reassigned or deleted.",
        "Deleting a student does NOT erase past payments — delete entries inside the Payments tab to adjust Total Collection.",
        "Renew / Edit updates membership dates back to Active; always add the new fee separately in the Payments tab.",
        "Use the top Search bar anytime to quickly find any student by name, phone number, or seat number.",
      ];

  const steps: { title: string; icon: typeof Users; view: View; lines: string[] }[] = isHi
    ? [
        {
          title: "1. डैशबोर्ड (Dashboard)",
          icon: LayoutDashboard,
          view: "dashboard",
          lines: [
            "पूरी लाइब्रेरी का लाइव सारांश (छात्र, सीटें और कुल कलेक्शन) एक ही स्क्रीन पर देखें।",
            "Total Collection में केवल Confirmed Cash और UPI पेमेंट जुड़ते हैं। Pending पेमेंट वेरिफाई होने तक इसमें नहीं जुड़ता।",
            "Shift Overview के किसी भी कार्ड पर क्लिक करने से सीधे उसी शिफ्ट का सीट मैप खुल जाता है।",
          ],
        },
        {
          title: "2. नया एडमिशन (Student Admission)",
          icon: Users,
          view: "members",
          lines: [
            "साइडबार में Student Admission खोलें और New Admission फॉर्म भरें।",
            "पूरा नाम, 10 अंकों का मोबाइल नंबर, 1 या उससे ज़्यादा शिफ्ट (Night सहित कोई भी 2/3/4 शिफ्ट), खाली सीट (1–100), अवधि और फीस डालें।",
            "2 या ज़्यादा शिफ्ट चुनने पर आप सबके लिए एक ही सीट या हर शिफ्ट के लिए अलग-अलग सीट भी चुन सकते हैं।",
            "Confirmed पेमेंट के साथ सेव करते ही रसीद (Receipt) अपने-आप खुल जाती है — WhatsApp से भेजें या PDF डाउनलोड करें।",
            "भरी हुई (Occupied) सीट पर दोबारा एडमिशन अपने-आप रोका जाता है।",
          ],
        },
        {
          title: "3. सीट मैनेजमेंट (Seat Management)",
          icon: Armchair,
          view: "seats",
          lines: [
            "हर शिफ्ट में 100 अलग सीटें होती हैं: हरा (Open) = खाली, लाल = भरी हुई (Active), गोल्ड = एक्सपायर (Held)।",
            "किसी भी सीट पर क्लिक करके छात्र की पूरी जानकारी देखें, एडिट करें, सीट/शिफ्ट बदलें या Renew Plan करें।",
            "प्लान में Morning, Afternoon, Evening, Night, 10-घंटे, 15-घंटे या All shifts चुना जा सकता है।",
          ],
        },
        {
          title: "4. शिफ्ट टाइमिंग (Shift Management)",
          icon: Clock,
          view: "shifts",
          lines: [
            "Morning: 6:00 am – 11:00 am · Afternoon: 11:00 am – 4:00 pm",
            "Evening: 4:00 pm – 9:00 pm · Night: 9:00 pm – 6:00 am",
            "चारों शिफ्ट का रिकॉर्ड अलग-अलग चलता है। किसी भी शिफ्ट कार्ड पर क्लिक करके उसकी सीटें तुरंत खोलें।",
          ],
        },
        {
          title: "5. पेमेंट्स और कलेक्शन (Payments)",
          icon: CreditCard,
          view: "payments",
          lines: [
            "Cash या UPI पेमेंट दर्ज करें। अगर छात्र बाद में फीस देगा तो Pending चुनें।",
            "Pending पेमेंट पर Verify दबाते ही वह Confirmed होकर Total Collection में जुड़ जाता है।",
            "जरूरी नियम: छात्र Delete करने से पुराना पेमेंट नहीं हटता। Total Collection से कोई टेस्ट/गलत रकम हटाने के लिए Payments टैब में Delete दबाएं।",
          ],
        },
        {
          title: "6. रिन्यूअल और ऑटो एक्सपायरी (Renewals)",
          icon: Calendar,
          view: "renewals",
          lines: [
            "एक्सपायरी तारीख निकलते ही छात्र अपने-आप Expired सूची में चला जाता है (मैनुअल बदलने की ज़रूरत नहीं)।",
            "एक्सपायरी से 3 दिन पहले छात्र Expiring Soon और Notifications में दिखने लगता है।",
            "दोबारा फीस मिलने पर Edit / Renew Plan से तारीख आगे बढ़ाएं और नई फीस Payments टैब में दर्ज करें।",
          ],
        },
        {
          title: "7. नोटिफिकेशन और क्विक सर्च (Notifications)",
          icon: Bell,
          view: "notifications",
          lines: [
            "अगले 3 दिन में एक्सपायर होने वाले, एक्सपायर हो चुके छात्र और Pending पेमेंट एक ही जगह दिखते हैं।",
            "यहीं से एक क्लिक में WhatsApp रिमाइंडर भेजें या Pending पेमेंट Verify करें।",
            "ऊपर दाईं ओर घंटी (Bell) आइकन पर लाल नंबर आने वाले एक्सपायरी छात्रों की गिनती दिखाता है।",
          ],
        },
        {
          title: "8. WhatsApp रिमाइंडर",
          icon: MessageCircle,
          view: "whatsapp",
          lines: [
            "मैसेज में {name}, {date} और {seat} लिखने पर हर छात्र का डेटा अपने-आप भर जाता है।",
            "WhatsApp बटन दबाने पर पहले से भरा हुआ चैट खुलता है — बस Send दबा दें।",
            "रिमाइंडर लाइब्रेरी नंबर 93413 77075 से जुड़ा हुआ है।",
          ],
        },
        {
          title: "9. मासिक रिपोर्ट्स (PDF & Excel)",
          icon: Wallet,
          view: "reports",
          lines: [
            "Reports में किसी भी महीने को चुनकर उस महीने के सभी एडमिशन और कलेक्शन देखें।",
            "एक क्लिक में पूरा रजिस्टर PDF या Excel (CSV) फ़ाइल के रूप में डाउनलोड करें।",
          ],
        },
        {
          title: "10. रीसायकल बिन और पुराने छात्र (Bin & Archive)",
          icon: Trash2,
          view: "trash",
          lines: [
            "छात्र या पेमेंट Delete करने पर उसकी सीट तुरंत खाली हो जाती है और रिकॉर्ड 30 दिन तक Bin में सुरक्षित रहता है।",
            "ऊपर दाईं ओर Bin बटन से किसी भी रिकॉर्ड को Restore (वापस) कर सकते हैं या Delete Forever से हमेशा के लिए हटा सकते हैं।",
            "Student Admission पेज के नीचे Past & Former Students से भी एक-एक Delete या Clear All करके हमेशा के लिए हटाया जा सकता है।",
          ],
        },
      ]
    : [
        {
          title: "1. Dashboard Overview",
          icon: LayoutDashboard,
          view: "dashboard",
          lines: [
            "View your complete library summary (active students, seats, and fee totals) on one screen.",
            "Total Collection includes confirmed Cash and UPI payments only. Pending payments stay excluded until verified.",
            "Click any card inside Shift Overview to jump straight to that shift's 100-seat map.",
          ],
        },
        {
          title: "2. Student Admission",
          icon: Users,
          view: "members",
          lines: [
            "Open Student Admission from the sidebar and fill out the New Admission form.",
            "Enter Full Name, 10-digit mobile number, any 1 or more shifts (including Night or any 2-shift combo), seat (1–100), duration, and fee amount.",
            "When booking 2+ shifts, keep the same seat across shifts or turn on Different seat per shift.",
            "A receipt opens automatically for confirmed payments so you can share on WhatsApp or download as PDF.",
            "Booking an already occupied seat in the same shift is blocked automatically.",
          ],
        },
        {
          title: "3. Seat Management",
          icon: Armchair,
          view: "seats",
          lines: [
            "Each shift has its own 100-seat map: Green (Open) = available, Red = occupied (Active), Gold = expired hold.",
            "Click any seat to view full student details, edit profile, switch seat/shift, or renew their plan.",
            "Plans support Morning, Afternoon, Evening, Night, 10-hour, 15-hour, or All shifts.",
          ],
        },
        {
          title: "4. Shift Timings",
          icon: Clock,
          view: "shifts",
          lines: [
            "Morning: 6:00 am – 11:00 am · Afternoon: 11:00 am – 4:00 pm.",
            "Evening: 4:00 pm – 9:00 pm · Night: 9:00 pm – 6:00 am.",
            "All four shifts are tracked independently. Click any shift card to open its live seat map.",
          ],
        },
        {
          title: "5. Payments & Total Collection",
          icon: CreditCard,
          view: "payments",
          lines: [
            "Record Cash or UPI payments in Payments. Choose Pending when the student will pay later.",
            "Clicking Verify turns a pending payment into Confirmed and adds it to Total Collection.",
            "Important rule: Deleting a student does NOT delete old payments. Delete entries inside Payments to lower Total Collection.",
          ],
        },
        {
          title: "6. Renewals & Automatic Expiry",
          icon: Calendar,
          view: "renewals",
          lines: [
            "Memberships automatically move to Expired once their end date passes (no manual action required).",
            "Students within 3 days of expiry appear in Expiring Soon and Notifications.",
            "When a student pays again, update dates via Edit / Renew Plan and record the new fee in Payments.",
          ],
        },
        {
          title: "7. Notifications & Alerts",
          icon: Bell,
          view: "notifications",
          lines: [
            "See students expiring within 3 days, already expired memberships, and pending payments in one place.",
            "Send a WhatsApp reminder or Verify a pending payment directly from the list.",
            "The red badge on the top-right Bell icon shows how many memberships are expiring soon.",
          ],
        },
        {
          title: "8. WhatsApp Reminders",
          icon: MessageCircle,
          view: "whatsapp",
          lines: [
            "Placeholders {name}, {date}, and {seat} fill in automatically for each student.",
            "Click WhatsApp to open the pre-filled message, then tap Send.",
            "Reminders are linked to library number 93413 77075.",
          ],
        },
        {
          title: "9. Monthly Reports (PDF & Excel)",
          icon: Wallet,
          view: "reports",
          lines: [
            "Select any month in Reports to view all admissions and collections for that period.",
            "Download the monthly admission register as PDF or Excel (CSV) in one click.",
          ],
        },
        {
          title: "10. Recycle Bin & Past Students",
          icon: Trash2,
          view: "trash",
          lines: [
            "Deleting a student immediately frees their seat and keeps the record safe in Bin for 30 days.",
            "Open Bin from the top-right bar to Restore any item, or click Delete Forever to erase it permanently.",
            "You can also remove archived records directly under Past & Former Students on the Student Admission page (Delete or Clear All).",
          ],
        },
      ];

  return (
    <section className="space-y-5">
      <article className="relative overflow-hidden rounded-2xl border !border-[#2d4c2a]/50 bg-gradient-to-br from-[#193018] via-[#213d20] to-[#122212] p-6 text-[#f6f3ec] shadow-[0_10px_28px_rgba(20,38,20,0.14)] sm:p-7">
        <div className="pointer-events-none absolute -top-20 -right-14 size-64 rounded-full bg-[#e5c779]/10 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[12px] font-semibold tracking-[0.18em] text-[#e5c779]">NAMRATA STUDY LIBRARY</p>
            <h1 className="mt-1.5 text-[26px] leading-tight font-bold tracking-tight text-[#fffdf8] sm:text-[30px]">
              {isHi ? "एडमिन गाइड और पूरे नियम" : "Admin Guide & Complete Rules"}
            </h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#d7e3d4]">
              {isHi
                ? "यह एडमिन पैनल सभी अधिकृत डिवाइस पर रियल-टाइम सिंक होता है। छात्र, सीट या पेमेंट का हर बदलाव तुरंत सुरक्षित सेव होता है।"
                : "This workspace stays synced across all authorized admin devices in real time. Every student, seat, and payment update is saved automatically."}
            </p>
          </div>
          <div
            role="group"
            aria-label="Guide language"
            className="inline-flex shrink-0 items-center rounded-xl border !border-white/15 bg-black/25 p-1 backdrop-blur-xs"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-lg px-3.5 py-1.5 text-[13px] font-bold transition-colors ${
                lang === "en" ? "bg-[#e5c779] text-[#142414] shadow-xs" : "text-[#dde7da] hover:text-white"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang("hi")}
              className={`rounded-lg px-3.5 py-1.5 text-[13px] font-bold transition-colors ${
                lang === "hi" ? "bg-[#e5c779] text-[#142414] shadow-xs" : "text-[#dde7da] hover:text-white"
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>
      </article>

      <article className="rounded-2xl border border-[#dfd4be] bg-[#fbf6ea] p-5 shadow-[0_1px_4px_rgba(26,24,20,0.03)]">
        <h2 className="text-[15.5px] font-bold tracking-tight text-[#3d2d0d]">
          {isHi ? "ज़रूरी नियम (संक्षेप में)" : "Key Rules at a Glance"}
        </h2>
        <ul className="mt-2.5 grid gap-2 text-[14px] leading-relaxed text-[#4f3e19] md:grid-cols-2 md:gap-x-6">
          {quickRules.map((rule) => (
            <li key={rule} className="flex items-start gap-2">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-[#9a7224]" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </article>

      <div className="grid gap-4 md:grid-cols-2">
        {steps.map((step) => (
          <article
            key={step.title}
            className="flex flex-col justify-between rounded-2xl border border-[#e3dbce] bg-[#fffdf8] p-5 shadow-[0_2px_8px_rgba(26,24,20,0.035)]"
          >
            <div>
              <h3 className="flex items-center gap-2.5 text-[16.5px] font-bold tracking-tight text-[#14120e]">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[#d6e4d4] bg-[#edf4ec] text-[#1d321b]">
                  <step.icon className="size-4" />
                </span>
                {step.title}
              </h3>
              <ul className="mt-3 space-y-2 text-[14px] leading-relaxed text-[#4f473d]">
                {step.lines.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-[#2a4427]/50" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onOpen(step.view)}
              className="mt-4 self-start rounded-lg bg-[#1d321b] px-4 py-2 text-[13px] font-semibold text-[#fffdf8] transition-colors hover:bg-[#2a4427]"
            >
              {isHi ? "खोलें" : "Open"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  hint,
  tone: _tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: string;
}) {
  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#e3dbce] bg-[#fffdf8] p-4 text-[#161410] shadow-[0_2px_10px_rgba(26,24,20,0.035)] transition-all hover:border-[#cfc4b2] hover:shadow-[0_4px_14px_rgba(26,24,20,0.05)] sm:p-6">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] leading-snug font-semibold text-[#4c453c] sm:text-[14.5px]">{label}</p>
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#f3ede2] text-[#2a4427] sm:size-8 sm:rounded-xl">
          <StatIcon label={label} />
        </span>
      </div>
      <p className="mt-3 truncate text-[25px] leading-none font-bold tracking-tight text-[#14120e] tabular-nums sm:mt-3.5 sm:text-[34px]">
        {value}
      </p>
      <p className="mt-2 text-[12px] font-medium text-[#665e53] sm:mt-2.5 sm:text-[13px]">{hint}</p>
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
  return <Icon className="size-3.5 text-[#7a5a24]" />;
}

function ShiftCardsGrid({
  members,
  selectedShift,
  nested = false,
  onSelect,
}: {
  members: Member[];
  selectedShift?: Shift;
  nested?: boolean;
  onSelect: (shift: Shift) => void;
}) {
  const desk = useDesk();
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {SHIFTS.map((item) => {
        const takenNow = new Set(
          members
            .filter((member) => stillIn(member.expiry))
            .flatMap((member) => places(member).filter((hold) => hold.shift === item.id).map((hold) => hold.seat)),
        );
        const paused = new Set(
          members
            .filter((member) => held(member.expiry))
            .flatMap((member) =>
              places(member)
                .filter((hold) => hold.shift === item.id && !takenNow.has(hold.seat))
                .map((hold) => hold.seat),
            ),
        ).size;
        const count = takenNow.size;
        const freeCount = SEATS - count - paused;
        const isSelected = selectedShift === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`flex w-full flex-col items-start rounded-xl border p-4 text-left transition-all ${
              isSelected
                ? "border-[#2a4427] bg-[#edf4ec] ring-1 ring-[#2a4427]/15 shadow-[0_2px_8px_rgba(29,50,27,0.06)]"
                : nested
                  ? "border-[#e5ded3] bg-[#faf7f1] hover:border-[#cfc5b5] hover:bg-[#f4efe5]"
                  : "border-[#e3dbce] bg-[#fffdf8] shadow-[0_1px_3px_rgba(26,24,20,0.04)] hover:border-[#2a4427]/45 hover:bg-[#faf7f1]"
            }`}
          >
            <span className="flex w-full items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-[15.5px] font-bold tracking-tight text-[#14120e]">
                <Clock className={`size-4 ${isSelected ? "text-[#2a4427]" : "text-[#8a6624]"}`} />
                {desk.shifts.find((row) => row.id === item.id)?.label ?? item.id}
              </span>
              <span className="text-[13.5px] font-bold text-[#223c20] tabular-nums">
                {Math.round((count / SEATS) * 100)}%
              </span>
            </span>
            <span className="mt-1 text-[13px] font-medium text-[#5a5247]">
              {desk.shifts.find((row) => row.id === item.id)?.time ?? item.time}
            </span>
            <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#e6dfd2]">
              <div
                className={`h-full rounded-full transition-all ${isSelected ? "bg-[#2a4427]" : "bg-[#c4a35a]"}`}
                style={{ width: `${(count / SEATS) * 100}%` }}
              />
            </div>
            <div className={`mt-3.5 grid w-full grid-cols-3 divide-x border-t pt-3 tabular-nums ${isSelected ? "divide-[#cfe0cd] border-[#cfe0cd]" : "divide-[#e6dfd2] border-[#e6dfd2]"}`}>
              <div className="pr-2">
                <span className="block text-[11px] font-medium text-[#6b6256]">Occupied</span>
                <span className="mt-0.5 block text-[15px] leading-tight font-bold text-[#9f2c3a]">{count}</span>
              </div>
              <div className="px-2">
                <span className="block text-[11px] font-medium text-[#6b6256]">Expired</span>
                <span className="mt-0.5 block text-[15px] leading-tight font-bold text-[#85611f]">{paused}</span>
              </div>
              <div className="pl-2">
                <span className="block text-[11px] font-medium text-[#6b6256]">Available</span>
                <span className="mt-0.5 block text-[15px] leading-tight font-bold text-[#223c20]">{freeCount}</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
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
  onOpenShift: (shift: Shift) => void;
  members: Member[];
}) {
  const pie = [
    { label: "Active", value: props.active, color: "#2a4427" },
    { label: "Expiring Soon", value: props.expiring.length, color: "#e2b245" },
    { label: "Expired", value: props.expired.length, color: "#b54b3c" },
    { label: "Pending Payment", value: props.pending.length, color: "#d8cfc0" },
  ];
  const rawTotal = pie.reduce((sum, item) => sum + item.value, 0);
  const total = rawTotal || 1;
  let cursor = 0;
  const gradient = pie
    .map((item) => {
      const start = (cursor / total) * 100;
      cursor += item.value;
      return `${item.color} ${start}% ${(cursor / total) * 100}%`;
    })
    .join(", ");

  const totalMembersCount = props.active + props.expiring.length + props.expired.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight text-[#14120e] sm:text-[32px]">Dashboard</h1>
          <p className="mt-1 text-[15px] text-[#5a5247]">
            Library seats, active students, and fee collection overview
          </p>
        </div>
        <button
          type="button"
          onClick={() => props.onView("members")}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1a3019] px-5 py-2.5 text-[14px] font-semibold text-[#fffdf8] shadow-sm hover:bg-[#264224]"
        >
          <Plus className="size-4.5" />
          New Admission
        </button>
      </div>

      <article className="relative overflow-hidden rounded-2xl border !border-[#2d4c2a]/50 bg-gradient-to-br from-[#193018] via-[#213d20] to-[#122212] p-4 text-[#f6f3ec] shadow-[0_12px_32px_rgba(20,38,20,0.16)] sm:p-8">
        <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[#e5c779]/10 blur-3xl" />
        <div className="relative grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-6">
          <div>
            <p className="text-[13.5px] font-medium tracking-[0.01em] text-[#c7d7c3] sm:text-[14.5px]">Total Collection</p>
            <p className="mt-2 text-[36px] leading-none font-bold tracking-tight text-[#fffdf8] tabular-nums sm:text-[52px]">
              {rupee(props.books.total)}
            </p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#dde7da] sm:mt-3.5 sm:text-[15px]">
              This month <span className="font-semibold text-[#fffdf8] tabular-nums">{rupee(props.books.monthTotal)}</span>
              <span aria-hidden="true" className="mx-2 opacity-50 sm:mx-2.5">·</span>
              Pending <span className="font-semibold text-[#f5d484] tabular-nums">{rupee(props.books.pendingAmount)}</span> excluded from total
            </p>
          </div>
          <div className="grid grid-cols-3 divide-x divide-white/14 rounded-xl border !border-white/14 bg-white/[0.07] py-3 text-left backdrop-blur-xs sm:rounded-2xl sm:py-4">
            <div className="min-w-0 px-2.5 sm:px-5">
              <p className="text-[11.5px] font-medium text-[#c7d7c3] sm:text-[13px]">Cash</p>
              <p className="mt-1 truncate text-[16px] font-bold tracking-tight text-[#fffdf8] tabular-nums sm:mt-1.5 sm:text-[24px]">
                {rupee(props.books.cash)}
              </p>
              <p className="mt-0.5 truncate text-[10.5px] text-[#b1c4ad] tabular-nums sm:mt-1 sm:text-[12px]">{props.books.cashCount} confirmed</p>
            </div>
            <div className="min-w-0 px-2.5 sm:px-5">
              <p className="text-[11.5px] font-medium text-[#c7d7c3] sm:text-[13px]">UPI</p>
              <p className="mt-1 truncate text-[16px] font-bold tracking-tight text-[#fffdf8] tabular-nums sm:mt-1.5 sm:text-[24px]">
                {rupee(props.books.upi)}
              </p>
              <p className="mt-0.5 truncate text-[10.5px] text-[#b1c4ad] tabular-nums sm:mt-1 sm:text-[12px]">{props.books.upiCount} confirmed</p>
            </div>
            <div className="min-w-0 px-2.5 sm:px-5">
              <p className="text-[11.5px] font-medium text-[#c7d7c3] sm:text-[13px]">Pending</p>
              <p className="mt-1 truncate text-[16px] font-bold tracking-tight text-[#f5d484] tabular-nums sm:mt-1.5 sm:text-[24px]">
                {rupee(props.books.pendingAmount)}
              </p>
              <p className="mt-0.5 truncate text-[10.5px] text-[#b1c4ad] tabular-nums sm:mt-1 sm:text-[12px]">{props.books.pendingCount} pending</p>
            </div>
          </div>
        </div>
      </article>

      <div className="space-y-5">
        <div className="space-y-3">
          <h2 className="text-[15px] font-semibold text-[#474037]">Library Overview</h2>
          <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat label="Total Members" value={String(totalMembersCount)} hint="Active students" />
            <Stat label="Total Seats" value={String(SEATS)} hint="In each of the 4 shifts" />
            <Stat label="Expiring in 3 Days" value={String(props.expiring.length)} hint="Need renewal soon" />
            <Stat label="Expired Members" value={String(props.expired.length)} hint="Membership expired" />
          </section>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-[#474037]">Shift Overview</h2>
            <button
              type="button"
              onClick={() => props.onView("seats")}
              className="rounded-lg border border-[#dfd7c9] bg-[#fffdf8] px-3 py-1.5 text-[12.5px] font-semibold text-[#1d321b] hover:bg-[#f2ece1]"
            >
              Open Seat Map
            </button>
          </div>
          <div className="rounded-2xl border border-[#e3dbce] bg-[#fffdf8] p-4 shadow-[0_2px_10px_rgba(26,24,20,0.035)] sm:p-5">
            <ShiftCardsGrid members={props.members} nested onSelect={props.onOpenShift} />
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-[15px] font-semibold text-[#474037]">Collection Breakdown</h2>
          <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat label="Cash Collected" value={rupee(props.books.cash)} hint={`${props.books.cashCount} confirmed`} />
            <Stat label="UPI Collected" value={rupee(props.books.upi)} hint={`${props.books.upiCount} confirmed`} />
            <Stat label="Overall Collected" value={rupee(props.books.total)} hint="Cash + UPI, real records" />
            <Stat label="Pending Payments" value={rupee(props.books.pendingAmount)} hint={`${props.books.pendingCount} not confirmed yet`} />
          </section>
        </div>
      </div>

      <section className="grid gap-4 xl:grid-cols-2">
        <Panel title="Membership Expiring Soon (Next 3 Days)" action="View All" onAction={() => props.onView("renewals")}>
          {props.expiring.length === 0 ? (
            <p className="py-4 text-[13.5px] text-[#7c7367]">No memberships expiring in the next 3 days.</p>
          ) : (
            <ul className="divide-y divide-[#efe9de] text-sm">
              {props.expiring.slice(0, 5).map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-[#1c1915]">{member.name}</span>
                    <span className="mt-0.5 block text-xs text-[#736a5e] tabular-nums">
                      {placeText(member)} · {pretty(member.expiry)} · {daysLeft(member.expiry)} days left
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => props.onRemind(member)}
                    className="shrink-0 rounded-lg bg-[#1d321b] px-3 py-1.5 text-xs font-semibold text-[#fffdf8] hover:bg-[#2a4427]"
                  >
                    Remind
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Expired Members" action="View All" onAction={() => props.onView("renewals")}>
          {props.expired.length === 0 ? (
            <p className="py-4 text-[13.5px] text-[#7c7367]">No expired memberships right now.</p>
          ) : (
            <ul className="divide-y divide-[#efe9de] text-sm">
              {props.expired.slice(0, 5).map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-[#1c1915]">{member.name}</span>
                    <span className="mt-0.5 block text-xs text-[#736a5e] tabular-nums">
                      {placeText(member)} · {pretty(member.expiry)}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => props.onRemind(member)}
                      className="rounded-lg bg-[#1d321b] px-3 py-1.5 text-xs font-semibold text-[#fffdf8] hover:bg-[#2a4427]"
                    >
                      Remind
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onRenew(member)}
                      className="rounded-lg border border-[#dcd3c4] bg-[#faf7f1] px-3 py-1.5 text-xs font-semibold text-[#1c1915] hover:bg-[#f0e9dc]"
                    >
                      Edit
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Panel title="Recent Payments (Last 10)" action="View All" onAction={() => props.onView("payments")}>
          <PayTable payments={props.payments.slice(0, 5)} onVerify={props.onVerify} />
        </Panel>
        <Panel title="Pending Confirmations" action="View All" onAction={() => props.onView("payments")}>
          <PayTable payments={props.pending.slice(0, 5)} onVerify={props.onVerify} emptyLabel="No pending payments to confirm." />
        </Panel>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <article className="rounded-2xl border border-[#e5ded3] bg-[#fffdf8] p-5 shadow-[0_1px_2px_rgba(26,24,20,0.03)]">
          <h3 className="text-[15px] font-semibold tracking-tight text-[#1a1814]">Seat Occupancy (Shift Wise)</h3>
          <div className="mt-4 space-y-4">
            {SHIFTS.map((shift) => {
              const used = props.seats[shift.id];
              const pct = Math.round((used / SEATS) * 100);
              return (
                <div key={shift.id}>
                  <div className="flex items-baseline justify-between gap-2 text-[13.5px]">
                    <span className="min-w-0 font-medium text-[#1c1915]">
                      {shift.id}
                      <span className="ml-1.5 text-xs font-normal text-[#857b6e]">{shift.time}</span>
                    </span>
                    <span className="shrink-0 font-semibold text-[#1c1915] tabular-nums">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#efe9de]">
                    <div className={`h-full rounded-full transition-all ${shift.bar}`} style={{ width: `${(used / SEATS) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-[#7c7367] tabular-nums">{used} / {SEATS} seats filled</p>
                </div>
              );
            })}
          </div>
        </article>

        <article className="rounded-2xl border border-[#e5ded3] bg-[#fffdf8] p-5 shadow-[0_1px_2px_rgba(26,24,20,0.03)]">
          <h3 className="text-[15px] font-semibold tracking-tight text-[#1a1814]">Membership Status</h3>
          <div className="mt-5 flex items-center gap-5">
            <div
              className="relative grid size-28 shrink-0 place-items-center rounded-full"
              style={{ background: rawTotal > 0 ? `conic-gradient(${gradient})` : "#efe9de" }}
            >
              <div className="grid size-18 place-items-center rounded-full bg-[#fffdf8] text-center">
                <span className="text-lg leading-none font-bold text-[#1a1814] tabular-nums">{rawTotal}</span>
                <span className="mt-0.5 text-[10px] font-medium text-[#7c7367]">Total</span>
              </div>
            </div>
            <ul className="min-w-0 flex-1 space-y-2 text-[13px]">
              {pie.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 text-[#4c453c]">
                    <span className="size-2.5 shrink-0 rounded-sm" style={{ background: item.color }} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="font-semibold text-[#1a1814] tabular-nums">{item.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>

        <article className="rounded-2xl border border-[#e5ded3] bg-[#fffdf8] p-5 shadow-[0_1px_2px_rgba(26,24,20,0.03)]">
          <h3 className="text-[15px] font-semibold tracking-tight text-[#1a1814]">Quick Actions</h3>
          <div className="mt-4 grid gap-2">
            <button
              type="button"
              onClick={() => props.onView("members")}
              className="rounded-xl bg-[#1d321b] px-3.5 py-2.5 text-left text-[13px] font-semibold text-[#fffdf8] hover:bg-[#2a4427]"
            >
              New Admission
            </button>
            <button
              type="button"
              onClick={() => props.onView("payments")}
              className="rounded-xl border border-[#e2dad0] bg-[#faf7f1] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#1c1915] hover:border-[#cfc5b5] hover:bg-[#f2ece1]"
            >
              Record Cash Payment
            </button>
            <button
              type="button"
              onClick={() => props.onView("whatsapp")}
              className="rounded-xl border border-[#e2dad0] bg-[#faf7f1] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#1c1915] hover:border-[#cfc5b5] hover:bg-[#f2ece1]"
            >
              Send WhatsApp Reminder
            </button>
            <button
              type="button"
              onClick={() => props.onView("seats")}
              className="rounded-xl border border-[#e2dad0] bg-[#faf7f1] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#1c1915] hover:border-[#cfc5b5] hover:bg-[#f2ece1]"
            >
              Manage Seats
            </button>
            <button
              type="button"
              onClick={() => downloadAdmissions(props.members, dayStamp(0).slice(0, 7))}
              className="rounded-xl border border-[#e2dad0] bg-[#faf7f1] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#1c1915] hover:border-[#cfc5b5] hover:bg-[#f2ece1]"
            >
              Download This Month’s Admissions (PDF)
            </button>
            <button
              type="button"
              onClick={() => downloadAdmissionsExcel(props.members, dayStamp(0).slice(0, 7))}
              className="rounded-xl border border-[#e2dad0] bg-[#faf7f1] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#1c1915] hover:border-[#cfc5b5] hover:bg-[#f2ece1]"
            >
              Download This Month’s Admissions (Excel)
            </button>
          </div>
        </article>
      </section>
    </div>
  );
}

function Panel({
  title,
  children,
  tone: _tone,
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
    <section className="rounded-2xl border border-[#e3dbce] bg-[#fffdf8] p-5 text-[#161410] shadow-[0_2px_10px_rgba(26,24,20,0.035)] sm:p-6">
      <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-[#efe9de] pb-3.5">
        <h3 className="text-[17px] font-bold tracking-tight text-[#14120e]">{title}</h3>
        {action ? (
          <button
            type="button"
            onClick={onAction}
            className="shrink-0 rounded-xl border border-[#dcd3c4] bg-[#faf7f1] px-3.5 py-1.5 text-[13px] font-semibold text-[#2d2822] hover:border-[#c8beac] hover:bg-[#f0e9dc]"
          >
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
  emptyLabel = "No payments recorded yet.",
}: {
  payments: Payment[];
  onVerify: (payment: Payment) => void;
  onRemove?: (payment: Payment) => void;
  emptyLabel?: string;
}) {
  if (payments.length === 0) {
    return <p className="py-4 text-[14.5px] text-[#665e53]">{emptyLabel}</p>;
  }
  return (
    <ul className="divide-y divide-[#efe9de] text-[15px]">
      {payments.map((payment) => (
        <li key={payment.id} className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-0">
          <span className="min-w-0">
            <span className="block truncate font-semibold capitalize text-[#161410]">{payment.name}</span>
            <span className="mt-0.5 block text-[13.5px] text-[#5c5449] tabular-nums">
              <span className="font-semibold text-[#223c20]">{rupee(payment.amount)}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              {payment.mode}
              <span aria-hidden="true" className="mx-1.5">·</span>
              {pretty(payment.date)}
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span className={payment.status === "Confirmed" ? "font-medium text-[#223c20]" : "font-medium text-[#9a5b08]"}>
                {payment.status}
              </span>
            </span>
          </span>
          <span className="flex shrink-0 gap-1.5">
            {payment.status === "Pending" ? (
              <button
                type="button"
                onClick={() => onVerify(payment)}
                className="rounded-lg bg-[#1d321b] px-3 py-1.5 text-xs font-semibold text-[#fffdf8] hover:bg-[#2a4427]"
              >
                Verify
              </button>
            ) : null}
            {onRemove ? (
              <button
                type="button"
                onClick={() => onRemove(payment)}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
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
  onUpdateRenewals,
  onReceipt,
  renewId,
  former,
  onRemoveFormer,
  onClearFormer,
}: {
  members: Member[];
  query: string;
  payments: Payment[];
  onAdd: (member: Member, payment: Payment | null) => void;
  onRemove: (member: Member) => void;
  onRenew: (member: Member, plan: { joined: string; expiry: string; holds: Hold[]; renewals?: number; address?: string }) => boolean;
  onUpdateRenewals: (member: Member, count: number) => void;
  onReceipt: (member: Member, payment: Payment) => void;
  renewId: number | null;
  former: Member[];
  onRemoveFormer: (member: Member) => void;
  onClearFormer: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [confirmClearFormer, setConfirmClearFormer] = useState(false);
  const [error, setError] = useState("");
  const [renewFor, setRenewFor] = useState<number | null>(renewId);
  const [plan, setPlan] = useState({
    start: dayStamp(0),
    months: "1",
    expiry: addMonth(dayStamp(0)),
    renewals: "1",
    address: "",
    picks: { Morning: true, Afternoon: false, Evening: false, Night: false } as Record<Shift, boolean>,
    seats: { Morning: "1", Afternoon: "1", Evening: "1", Night: "1" } as Record<Shift, string>,
  });
  const [splitSeats, setSplitSeats] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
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
      renewals: String(Math.min(999, renewalCountOf(member, payments) + 1)),
      address: member.address ?? "",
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
        ...(form.address.trim() ? { address: form.address.trim() } : {}),
        seat: holds[0].seat,
        shift: holds[0].shift,
        joined: form.joined,
        expiry: form.expiry,
        renewals: 0,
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
    setSplitSeats(false);
    setForm({
      name: "",
      phone: "",
      address: "",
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

  const desk = useDesk();

  return (
    <section className="rounded-2xl border border-[#e3dbce] bg-[#fffdf8] p-3.5 shadow-[0_2px_10px_rgba(26,24,20,0.035)] sm:p-6">
      <div className={`flex flex-wrap items-center justify-between gap-3 ${open ? "hidden sm:flex" : "flex"}`}>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border border-[#d6e4d4] bg-[#edf4ec] text-[#1d321b] sm:size-10">
            <Users className="size-4.5 sm:size-5" />
          </span>
          <div>
            <h1 className="text-[22px] leading-tight font-bold tracking-tight text-[#14120e] sm:text-[30px]">Student Admission</h1>
            <p className="mt-0.5 text-[13px] text-[#5a5247] sm:text-[14.5px]">
              Add new student admissions, manage seats, and track active memberships.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1d321b] px-4 py-2 text-[14px] font-semibold text-[#fffdf8] shadow-xs hover:bg-[#2a4427] sm:px-4.5 sm:py-2.5 sm:text-[14.5px]"
        >
          <Plus className="size-4 sm:size-4.5" /> {open ? "Hide Form" : "New Admission"}
        </button>
      </div>
      {open ? (
        (() => {
          const cField =
            "mt-1 w-full rounded-xl border border-[#d8cfc0] bg-[#fffdf8] px-2.5 py-2 text-[16px] font-medium text-[#14120e] placeholder:text-[#92887a] shadow-[0_1px_2px_rgba(26,24,20,0.03)] transition-colors focus:border-[#2a4427] focus:outline-none focus:ring-2 focus:ring-[#2a4427]/15 sm:mt-1.5 sm:px-3.5 sm:py-2.5";
          const cLabel = "block min-w-0 text-[12px] font-semibold text-[#1c1915] sm:text-[14px]";
          const shiftTime = (id: Shift) =>
            desk.shifts.find((s) => s.id === id)?.time ?? SHIFTS.find((s) => s.id === id)?.time ?? "";
          const quickPlans: { id: string; label: string; time: string; shifts: Shift[] }[] = [
            ...desk.plans.slice(0, 3),
            { id: "Night", label: "Night shift", time: shiftTime("Night"), shifts: ["Night"] },
            ...desk.plans.slice(3, 4),
            { id: "AE", label: "Afternoon + Evening (10 hr)", time: "11:00 am – 9:00 pm", shifts: ["Afternoon", "Evening"] },
            { id: "ME", label: "Morning + Evening (10 hr)", time: `${shiftTime("Morning")} & ${shiftTime("Evening")}`, shifts: ["Morning", "Evening"] },
            { id: "EN", label: "Evening + Night", time: "4:00 pm – 6:00 am", shifts: ["Evening", "Night"] },
            ...desk.plans.slice(4),
          ];
          const chosenShifts = SHIFTS.map((item) => item.id).filter((shift) => form.picks[shift]);
          const matchedPreset = quickPlans.find(
            (p) => p.shifts.length === chosenShifts.length && p.shifts.every((s) => chosenShifts.includes(s)),
          );
          const sharedSeat = form.seats[chosenShifts[0] ?? "Morning"] || "1";
          const useSplit = splitSeats && chosenShifts.length > 1;

          function pickQuickPlan(planId: string) {
            if (planId === "Custom") return;
            const hit = quickPlans.find((p) => p.id === planId);
            if (!hit) return;
            const picks: Record<Shift, boolean> = { Morning: false, Afternoon: false, Evening: false, Night: false };
            for (const s of hit.shifts) picks[s] = true;
            const seats: Record<Shift, string> = useSplit
              ? { ...form.seats }
              : { Morning: sharedSeat, Afternoon: sharedSeat, Evening: sharedSeat, Night: sharedSeat };
            if (hit.shifts.length <= 1) setSplitSeats(false);
            setForm({ ...form, plan: planId, picks, seats });
          }

          function toggleShift(shift: Shift) {
            const nextPicks = { ...form.picks, [shift]: !form.picks[shift] };
            const nextChosen = SHIFTS.map((item) => item.id).filter((id) => nextPicks[id]);
            const nextSeats = !useSplit
              ? { Morning: sharedSeat, Afternoon: sharedSeat, Evening: sharedSeat, Night: sharedSeat }
              : { ...form.seats, [shift]: form.seats[shift] || sharedSeat };
            const hit = quickPlans.find(
              (p) => p.shifts.length === nextChosen.length && p.shifts.every((s) => nextChosen.includes(s)),
            );
            if (nextChosen.length <= 1) setSplitSeats(false);
            setForm({ ...form, plan: hit?.id ?? "Custom", picks: nextPicks, seats: nextSeats });
          }

          const shortShiftName: Record<Shift, string> = {
            Morning: "Morn",
            Afternoon: "Aft",
            Evening: "Eve",
            Night: "Night",
          };

          return (
            <form onSubmit={submit} className="rounded-2xl border border-[#e5ded3] bg-[#faf7f1] p-3 sm:mt-5 sm:p-6">
              <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-[#e8e1d5] pb-2 sm:mb-4 sm:pb-3">
                <h2 className="text-[16px] font-bold tracking-tight text-[#14120e] sm:text-[19px]">
                  New Student Admission
                </h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-[#dfd7ca] bg-white px-2.5 py-1 text-xs font-semibold text-[#5a5247] sm:hidden"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                <label className={cLabel}>
                  Full Name
                  <input
                    required
                    placeholder="Student name"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    className={cField}
                  />
                </label>

                <label className={cLabel}>
                  Phone Number
                  <input
                    required
                    inputMode="numeric"
                    placeholder="10-digit mobile"
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                    className={`tabular-nums ${cField}`}
                  />
                </label>

                <label className={`col-span-2 ${cLabel}`}>
                  Address <span className="font-normal text-[#7c7367]">(Optional)</span>
                  <input
                    maxLength={240}
                    placeholder="Village / Mohalla, City (e.g. Jamui, Bihar)"
                    value={form.address}
                    onChange={(event) => setForm({ ...form, address: event.target.value })}
                    className={cField}
                  />
                </label>

                <label className={cLabel}>
                  Plan / Shift
                  <select
                    value={matchedPreset?.id ?? "Custom"}
                    onChange={(event) => pickQuickPlan(event.target.value)}
                    className={cField}
                  >
                    {quickPlans.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                    <option value="Custom">
                      Custom ({chosenShifts.length ? chosenShifts.join("+") : "pick"})
                    </option>
                  </select>
                </label>

                {!useSplit ? (
                  <label className={cLabel}>
                    Seat (1–100)
                    <select
                      value={sharedSeat}
                      onChange={(event) => {
                        const s = event.target.value;
                        setForm({ ...form, seats: { Morning: s, Afternoon: s, Evening: s, Night: s } });
                      }}
                      className={`tabular-nums ${cField}`}
                    >
                      {Array.from({ length: SEATS }, (_, index) => {
                        const seat = index + 1;
                        const takenIn = chosenShifts.filter((shift) => seatTaken(members, shift, seat));
                        const note =
                          takenIn.length === 0
                            ? ""
                            : chosenShifts.length === 1
                              ? " (taken)"
                              : ` (${takenIn.join(",")})`;
                        return (
                          <option key={seat} value={seat}>
                            Seat {seat}
                            {note}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                ) : (
                  <div className="flex items-center rounded-xl border border-[#e7dfd1] bg-[#fffdf8] px-2.5 py-2 text-[11.5px] font-medium text-[#5a5247] sm:px-3 sm:text-[13px]">
                    Alag seat niche select karo
                  </div>
                )}

                {/* Compact 4-in-a-row Shifts Strip */}
                <div className="col-span-2 rounded-xl border border-[#dfd6c7] bg-[#fffdf8] p-2.5 sm:p-3.5">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold text-[#3f382f] sm:text-[13px]">
                      Shifts ({chosenShifts.length} selected{matchedPreset ? ` · ${matchedPreset.time}` : ""})
                    </span>
                    {chosenShifts.length > 1 ? (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#dcd2c2] bg-[#faf7f1] px-2 py-0.5 text-[11px] font-semibold text-[#1d321b] sm:text-[12px]">
                        <input
                          type="checkbox"
                          checked={splitSeats}
                          onChange={(event) => {
                            const next = event.target.checked;
                            setSplitSeats(next);
                            if (!next) {
                              setForm({
                                ...form,
                                seats: { Morning: sharedSeat, Afternoon: sharedSeat, Evening: sharedSeat, Night: sharedSeat },
                              });
                            }
                          }}
                          className="size-3.5 accent-[#1d321b]"
                        />
                        Diff seat
                      </label>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
                    {SHIFTS.map((item) => {
                      const checked = form.picks[item.id];
                      const time = shiftTime(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleShift(item.id)}
                          aria-pressed={checked}
                          className={`rounded-lg border px-1.5 py-1.5 text-center transition-colors sm:rounded-xl sm:px-3 sm:py-2 ${
                            checked
                              ? "border-[#2a4427] bg-[#1d321b] text-[#fffdf8] shadow-xs"
                              : "border-[#e3dbce] bg-[#faf7f1] text-[#2c261f] hover:border-[#cfc4b2]"
                          }`}
                        >
                          <span className="block text-[12px] font-bold leading-tight sm:hidden">
                            {shortShiftName[item.id]}
                          </span>
                          <span className="hidden text-[13.5px] font-bold leading-tight sm:block">{item.id}</span>
                          <span
                            className={`mt-0.5 hidden truncate text-[11px] sm:block ${
                              checked ? "text-[#e5c779]" : "text-[#645b4f]"
                            }`}
                          >
                            {time}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {useSplit ? (
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {chosenShifts.map((shiftId) => (
                        <label key={shiftId} className="block text-[11px] font-semibold text-[#3f382f]">
                          {shiftId} Seat
                          <select
                            aria-label={`${shiftId} seat`}
                            value={form.seats[shiftId]}
                            onChange={(event) =>
                              setForm({ ...form, seats: { ...form.seats, [shiftId]: event.target.value } })
                            }
                            className="mt-0.5 w-full rounded-lg border border-[#c9d8c7] bg-white px-2 py-1.5 text-[14px] font-semibold tabular-nums text-[#14120e] focus:border-[#2a4427] focus:outline-none"
                          >
                            {Array.from({ length: SEATS }, (_, index) => {
                              const seat = index + 1;
                              const taken = seatTaken(members, shiftId, seat);
                              return (
                                <option key={seat} value={seat}>
                                  Seat {seat}
                                  {taken ? " (taken)" : ""}
                                </option>
                              );
                            })}
                          </select>
                        </label>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Duration + Fee + Payment Mode in 1 compact row */}
                <div className="col-span-2 grid grid-cols-3 gap-2 sm:gap-4">
                  <label className={cLabel}>
                    Duration
                    <select
                      value={form.months}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          months: event.target.value,
                          expiry: addMonths(form.joined, Number(event.target.value) || 1),
                        })
                      }
                      className={cField}
                    >
                      {Array.from({ length: 12 }, (_, index) => (
                        <option key={index + 1} value={index + 1}>
                          {index + 1 === 12 ? "1 Year" : `${index + 1} Mo`}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={cLabel}>
                    Fee (₹)
                    <input
                      type="number"
                      min={0}
                      placeholder="500"
                      value={form.amount}
                      onChange={(event) => setForm({ ...form, amount: event.target.value })}
                      className={`tabular-nums ${cField}`}
                    />
                  </label>

                  <label className={cLabel}>
                    Mode
                    <select
                      value={form.pay}
                      onChange={(event) => setForm({ ...form, pay: event.target.value as "Cash" | "UPI" | "Pending" })}
                      className={cField}
                    >
                      <option>Cash</option>
                      <option>UPI</option>
                      <option>Pending</option>
                    </select>
                  </label>
                </div>

                {/* Joining + Expiry dates side-by-side */}
                <label className={cLabel}>
                  Joining Date
                  <input
                    required
                    type="date"
                    value={form.joined}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        joined: event.target.value,
                        expiry: event.target.value ? addMonths(event.target.value, Number(form.months) || 1) : form.expiry,
                      })
                    }
                    className={`tabular-nums ${cField}`}
                  />
                </label>

                <label className={cLabel}>
                  Expiry Date
                  <input
                    required
                    type="date"
                    value={form.expiry}
                    onChange={(event) => setForm({ ...form, expiry: event.target.value })}
                    className={`tabular-nums ${cField}`}
                  />
                </label>

                {error ? <p className="col-span-2 text-[13px] font-medium text-[#a12f3d] sm:text-[14.5px]">{error}</p> : null}

                <button
                  type="submit"
                  className="col-span-2 mt-0.5 rounded-xl bg-[#1d321b] py-2.5 text-[15px] font-bold tracking-tight text-[#fffdf8] shadow-sm transition-colors hover:bg-[#2a4427] sm:py-3.5 sm:text-[16px]"
                >
                  Save Admission
                </button>
              </div>
            </form>
          );
        })()
      ) : null}
      {members.length === 0 ? <p className="mt-5 text-[15px] text-[#6b6256]">No students admitted yet. Fill out the form above and click Save Admission.</p> : null}
      <ul className="mt-5 space-y-3">
        {members
          .filter((member) => !query || `${member.name} ${member.phone} ${member.seat} ${member.address ?? ""}`.toLowerCase().includes(query))
          .map((member) => {
            const active = stillIn(member.expiry);
            const start = monthBefore(member.expiry);
            const mine = payments.filter((payment) => payFor(member, payment));
            const confirmed = mine
              .filter((payment) => payment.status === "Confirmed" && payment.date >= start)
              .sort((a, b) => b.date.localeCompare(a.date))[0];
            const waiting = mine.find((payment) => payment.status === "Pending" && payment.date >= start);
            const paid = confirmed ? `Paid · ${pretty(confirmed.date)}` : waiting ? "Pending" : "Due";
            const totalRenewals = renewalCountOf(member, payments);
            return (
              <li key={member.id} className="rounded-xl border border-[#e5ded3] bg-[#faf7f1]/70 px-4 py-3.5 transition-colors hover:border-[#d5cbb9]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="flex flex-wrap items-baseline gap-2">
                      <span className="text-[17.5px] font-bold capitalize tracking-tight text-[#14120e]">{member.name}</span>
                      <span className="text-[13.5px] font-semibold text-[#85611f]">
                        · {planName(member, desk.plans)}
                      </span>
                    </span>
                    <span className="mt-1 block text-[14.5px] font-medium text-[#3d372e] tabular-nums">{member.phone}</span>
                    {member.address?.trim() ? (
                      <span className="mt-0.5 block text-[13px] font-medium text-[#6b6256]">{member.address}</span>
                    ) : null}
                    <span className="mt-1 block text-[14px] font-medium text-[#524a3f] tabular-nums">
                      {places(member).map((hold) => `${hold.shift} · Seat ${hold.seat}`).join("  |  ")}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-[13.5px] text-[#6b6256] tabular-nums">
                      <span>{monthSpan(member.joined || start, member.expiry)} month · {active ? `Renews ${pretty(member.expiry)}` : `Expired ${pretty(member.expiry)}`}</span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#d6e4d4] bg-[#edf4ec] px-2 py-0.5 text-[12px] font-semibold text-[#1d321b]">
                        <span>Renewals: {totalRenewals}</span>
                        <button
                          type="button"
                          aria-label={`Decrease renewals for ${member.name}`}
                          disabled={totalRenewals <= 0}
                          onClick={() => onUpdateRenewals(member, totalRenewals - 1)}
                          className="ml-0.5 rounded px-1 font-bold hover:bg-[#d8e9d6] disabled:opacity-35"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          aria-label={`Add renewal for ${member.name}`}
                          onClick={() => onUpdateRenewals(member, totalRenewals + 1)}
                          className="rounded bg-[#1d321b] px-1.5 py-0.5 text-[11px] font-bold text-[#fffdf8] hover:bg-[#2a4427]"
                        >
                          +1
                        </button>
                      </span>
                    </span>
                  </div>
                  <span className={`shrink-0 text-[13.5px] font-bold ${active ? "text-[#223c20]" : "text-[#a12f3d]"}`}>
                    {active ? "Active" : "Expired"}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#ece4d7] pt-2.5">
                  <span className={`text-[13.5px] font-semibold ${confirmed ? "text-[#223c20]" : "text-[#85611f]"}`}>{paid}</span>
                  <span className="flex gap-2">
                    {confirmed ? (
                      <button type="button" onClick={() => onReceipt(member, confirmed)} className="rounded-lg border border-[#d8cfc0] bg-[#fffdf8] px-3.5 py-1.5 text-[13px] font-semibold text-[#1c1915] hover:bg-[#f0e9dc]">
                        Receipt
                      </button>
                    ) : null}
                    <button type="button" onClick={() => (renewFor === member.id ? setRenewFor(null) : beginRenew(member))} className="rounded-lg bg-[#1d321b] px-3.5 py-1.5 text-[13px] font-semibold text-[#fffdf8] hover:bg-[#2a4427]">Edit</button>
                    <button type="button" onClick={() => onRemove(member)} className="rounded-lg bg-[#b93848] px-3.5 py-1.5 text-[13px] font-semibold text-[#fffdf8] hover:bg-[#9f2c3a]">Delete</button>
                  </span>
                </div>
              </li>
            );
          })}
      </ul>
      {(() => {
        const editingMember = renewFor == null ? null : members.find((item) => item.id === renewFor) ?? null;
        if (!editingMember || typeof document === "undefined") return null;
        return createPortal(
          <div
            className="modal-backdrop-smooth fixed inset-0 z-50 overflow-y-auto bg-[#162816]/45 p-3 backdrop-blur-[2px]"
            onClick={() => setRenewFor(null)}
          >
            <div className="flex min-h-full items-center justify-center py-4">
              <form
                onClick={(event) => event.stopPropagation()}
                onSubmit={(event) => {
                  event.preventDefault();
                  const holds = SHIFTS.filter((item) => plan.picks[item.id]).map((item) => ({ shift: item.id, seat: Number(plan.seats[item.id]) }));
                  const renewals = Math.min(999, Math.max(0, Math.round(Number(plan.renewals) || 0)));
                  if (onRenew(editingMember, { joined: plan.start, expiry: plan.expiry, holds, renewals, address: plan.address })) setRenewFor(null);
                }}
                className="modal-content-smooth w-full max-w-lg overflow-hidden rounded-2xl border border-[#e5ded3] bg-[#fffdf8] shadow-xl"
              >
                <header className="flex items-center justify-between gap-3 bg-[#1b331a] px-5 py-4 text-[#fffdf8]">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#e5c779]">EDIT / RENEW PLAN</p>
                    <p className="mt-0.5 truncate text-[18px] font-bold capitalize tracking-tight">{editingMember.name}</p>
                    <p className="text-xs text-[#b9cab5] tabular-nums">{editingMember.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRenewFor(null)}
                    className="shrink-0 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#fffdf8] hover:bg-white/20"
                  >
                    Close
                  </button>
                </header>
                <div className="space-y-4 p-5">
                  <p className="text-[12.5px] text-[#6b6256]">
                    Defaults to today’s date. Adjust the start date, duration, shifts, or assigned seats below.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-[13px] font-semibold text-[#3f382f]">
                      Start Date
                      <input
                        type="date"
                        value={plan.start}
                        onChange={(event) => setPlan({ ...plan, start: event.target.value, expiry: addMonths(event.target.value, Number(plan.months) || 1) })}
                        className="mt-1.5 w-full rounded-xl border border-[#d8cfc0] bg-[#faf7f1] px-3 py-2 text-[14.5px] font-medium tabular-nums text-[#14120e] focus:border-[#2a4427] focus:outline-none"
                      />
                    </label>
                    <label className="text-[13px] font-semibold text-[#3f382f]">
                      Duration (Months)
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={plan.months}
                        onChange={(event) => setPlan({ ...plan, months: event.target.value, expiry: addMonths(plan.start, Number(event.target.value) || 1) })}
                        className="mt-1.5 w-full rounded-xl border border-[#d8cfc0] bg-[#faf7f1] px-3 py-2 text-[14.5px] font-medium tabular-nums text-[#14120e] focus:border-[#2a4427] focus:outline-none"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block text-[13px] font-semibold text-[#3f382f]">
                      Expiry Date
                      <input
                        type="date"
                        value={plan.expiry}
                        onChange={(event) => setPlan({ ...plan, expiry: event.target.value })}
                        className="mt-1.5 w-full rounded-xl border border-[#d8cfc0] bg-[#faf7f1] px-3 py-2 text-[14.5px] font-medium tabular-nums text-[#14120e] focus:border-[#2a4427] focus:outline-none"
                      />
                    </label>
                    <div className="text-[13px] font-semibold text-[#3f382f]">
                      <label htmlFor="member-plan-renewals" className="block">Total Renewals (Auto +1)</label>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPlan({ ...plan, renewals: String(Math.max(0, (Number(plan.renewals) || 0) - 1)) })}
                          className="grid size-9.5 shrink-0 place-items-center rounded-xl border border-[#d8cfc0] bg-[#faf7f1] text-base font-bold text-[#1c1915] hover:bg-[#efe7d9]"
                          aria-label="Decrease total renewals"
                        >
                          −
                        </button>
                        <input
                          id="member-plan-renewals"
                          type="number"
                          min={0}
                          max={999}
                          value={plan.renewals}
                          onChange={(event) => setPlan({ ...plan, renewals: event.target.value })}
                          className="w-full min-w-0 rounded-xl border border-[#d8cfc0] bg-[#faf7f1] px-2.5 py-2 text-center text-[14.5px] font-bold tabular-nums text-[#14120e] focus:border-[#2a4427] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setPlan({ ...plan, renewals: String(Math.min(999, (Number(plan.renewals) || 0) + 1)) })}
                          className="grid size-9.5 shrink-0 place-items-center rounded-xl bg-[#1d321b] text-xs font-bold text-[#fffdf8] hover:bg-[#2a4427]"
                          aria-label="Add one renewal"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                  </div>
                  <label className="block text-[13px] font-semibold text-[#3f382f]">
                    Address
                    <input
                      maxLength={240}
                      placeholder="Village / Mohalla, City (e.g. Jamui, Bihar)"
                      value={plan.address}
                      onChange={(event) => setPlan({ ...plan, address: event.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-[#d8cfc0] bg-[#faf7f1] px-3 py-2 text-[14.5px] font-medium text-[#14120e] placeholder:text-[#92887a] focus:border-[#2a4427] focus:outline-none"
                    />
                  </label>
                  <div>
                    <p className="mb-2 text-[13px] font-semibold text-[#3f382f]">Shifts &amp; Seats</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {SHIFTS.map((item) => {
                        const checked = plan.picks[item.id];
                        const time = desk.shifts.find((s) => s.id === item.id)?.time ?? item.time;
                        return (
                          <div
                            key={item.id}
                            className={`rounded-xl border p-2.5 transition-colors ${
                              checked ? "border-[#2a4427] bg-[#edf4ec]/80" : "border-[#e3dbce] bg-[#faf7f1]"
                            }`}
                          >
                            <label className="flex cursor-pointer items-start gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => setPlan({ ...plan, picks: { ...plan.picks, [item.id]: !plan.picks[item.id] } })}
                                className="mt-0.5 size-4 shrink-0 accent-[#1d321b]"
                              />
                              <span className="min-w-0">
                                <span className="block text-[13.5px] font-bold leading-tight text-[#1c1915]">{item.id}</span>
                                <span className="mt-0.5 block text-[11px] font-medium text-[#645b4f]">{time}</span>
                              </span>
                            </label>
                            {checked ? (
                              <select
                                aria-label={`${item.id} seat`}
                                value={plan.seats[item.id]}
                                onChange={(event) => setPlan({ ...plan, seats: { ...plan.seats, [item.id]: event.target.value } })}
                                className="mt-2 w-full rounded-lg border border-[#c9d8c7] bg-white px-2 py-1.5 text-[13px] font-semibold tabular-nums text-[#14120e] focus:border-[#2a4427] focus:outline-none"
                              >
                                {Array.from({ length: SEATS }, (_, index) => (
                                  <option key={index + 1} value={index + 1}>Seat {index + 1}</option>
                                ))}
                              </select>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setRenewFor(null)}
                      className="flex-1 rounded-xl border border-[#d8cfc0] bg-[#faf7f1] py-2.5 text-[14px] font-semibold text-[#1c1915] hover:bg-[#f0e9dc]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 rounded-xl bg-[#1d321b] py-2.5 text-[14px] font-semibold text-[#fffdf8] hover:bg-[#2a4427]"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        );
      })()}
      <div className="mt-7 border-t border-[#ece4d7] pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-bold tracking-tight text-[#14120e]">Past &amp; Former Students</h3>
            <p className="mt-0.5 text-[13.5px] text-[#6b6256]">
              Removed students stay archived here for reference while their seats are freed up.
            </p>
          </div>
          {former.length > 0 ? (
            confirmClearFormer ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearFormer();
                    setConfirmClearFormer(false);
                  }}
                  className="rounded-lg bg-[#b93848] px-3 py-1.5 text-[12.5px] font-semibold text-[#fffdf8] hover:bg-[#9f2c3a]"
                >
                  Confirm Clear All ({former.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearFormer(false)}
                  className="rounded-lg border border-[#d8cfc0] bg-[#fffdf8] px-3 py-1.5 text-[12.5px] font-semibold text-[#1c1915] hover:bg-[#f0e9dc]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearFormer(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3c5c9] bg-[#fdf5f6] px-3 py-1.5 text-[12.5px] font-semibold text-[#9f2c3a] hover:bg-[#fae8ea]"
              >
                <Trash2 className="size-3.5" /> Clear All
              </button>
            )
          ) : null}
        </div>
        {former.filter((member) => !query || `${member.name} ${member.phone}`.toLowerCase().includes(query)).length === 0 ? (
          <p className="mt-3 text-[14px] text-[#6b6256]">No archived student records yet.</p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {former
              .filter((member) => !query || `${member.name} ${member.phone}`.toLowerCase().includes(query))
              .map((member) => (
                <li
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5ded3] bg-[#faf7f1]/70 px-4 py-3"
                >
                  <div className="min-w-0">
                    <span className="flex flex-wrap items-baseline gap-2">
                      <span className="text-[16px] font-bold capitalize text-[#14120e]">{member.name}</span>
                      <span className="text-[12.5px] font-semibold text-[#a12f3d]">· Archived</span>
                    </span>
                    <span className="mt-0.5 block text-[14px] font-medium text-[#474037] tabular-nums">{member.phone}</span>
                    <span className="mt-0.5 block text-[13px] text-[#6b6256] tabular-nums">
                      {placeText(member)} · {pretty(member.expiry)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveFormer(member)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#b93848] px-3.5 py-1.5 text-[13px] font-semibold text-[#fffdf8] hover:bg-[#9f2c3a]"
                  >
                    <Trash2 className="size-3.5" /> Delete
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function shiftIconOf(shift: Shift) {
  if (shift === "Morning") return Sun;
  if (shift === "Afternoon") return CloudSun;
  if (shift === "Evening") return Clock;
  return Moon;
}

function Seats({
  members,
  payments,
  shift,
  onShiftChange,
  onMove,
  onSave,
  onUpdateRenewals,
  onAddMember,
}: {
  members: Member[];
  payments: Payment[];
  shift: "All" | Shift;
  onShiftChange: (shift: "All" | Shift) => void;
  onMove: (member: Member, seat: number, shift: Shift, from?: Shift) => boolean;
  onSave: (member: Member, draft: { name: string; phone: string; joined: string; expiry: string; fee: number; holds: Hold[]; address: string; renewed?: boolean; renewals?: number }) => boolean;
  onUpdateRenewals: (member: Member, count: number) => void;
  onAddMember?: () => void;
}) {
  const setShift = onShiftChange;
  const [statusFilter, setStatusFilter] = useState<"all" | "available" | "occupied" | "expired">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [seatQuery, setSeatQuery] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const [inspectShift, setInspectShift] = useState<Shift | null>(null);
  const [who, setWho] = useState("");
  const [nextSeat, setNextSeat] = useState("1");
  const [nextShift, setNextShift] = useState<Shift>("Morning");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const seatGridRef = useRef<HTMLDivElement | null>(null);
  const [draft, setDraft] = useState({
    name: "",
    phone: "",
    joined: dayStamp(0),
    expiry: addMonth(dayStamp(0)),
    months: "1",
    fee: "0",
    renewals: "0",
    address: "Jamui, Bihar",
    picks: { Morning: true, Afternoon: false, Evening: false, Night: false } as Record<Shift, boolean>,
    seats: { Morning: "1", Afternoon: "1", Evening: "1", Night: "1" } as Record<Shift, string>,
  });

  function showAllShifts() {
    setShift("All");
    setStatusFilter("all");
    setPicked(null);
    setInspectShift(null);
  }

  function applyStatusFilter(next: "all" | "available" | "occupied" | "expired") {
    setStatusFilter((prev) => (next !== "all" && prev === next ? "all" : next));
    setPicked(null);
    setInspectShift(null);
    seatGridRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  const desk = useDesk();
  const todayKey = dayStamp(0);

  const seatShiftMap = useMemo(() => {
    const byShift: Record<Shift, { active: Map<number, Member>; heldMap: Map<number, Member> }> = {
      Morning: { active: new Map(), heldMap: new Map() },
      Afternoon: { active: new Map(), heldMap: new Map() },
      Evening: { active: new Map(), heldMap: new Map() },
      Night: { active: new Map(), heldMap: new Map() },
    };
    for (const member of members) {
      for (const hold of places(member)) {
        const bucket = byShift[hold.shift];
        if (!bucket) continue;
        if (stillIn(member.expiry)) bucket.active.set(hold.seat, member);
        else if (held(member.expiry) && !bucket.active.has(hold.seat)) bucket.heldMap.set(hold.seat, member);
      }
    }
    return byShift;
  }, [members]);

  const seatRows = useMemo(() => {
    return Array.from({ length: SEATS }, (_, index) => {
      const seat = index + 1;
      const slots = SHIFTS.map((s) => {
        const activeMember = seatShiftMap[s.id].active.get(seat);
        const heldMember = activeMember ? undefined : seatShiftMap[s.id].heldMap.get(seat);
        return {
          shift: s.id,
          short: s.id[0],
          member: activeMember ?? heldMember,
          isHeld: Boolean(heldMember),
        };
      });
      const occupiedSlots = slots.filter((slot) => Boolean(slot.member));
      const allVacant = occupiedSlots.length === 0;
      const heldOnly = occupiedSlots.length > 0 && occupiedSlots.every((slot) => slot.isHeld);
      const anyActive = occupiedSlots.some((slot) => !slot.isHeld);
      return { seat, slots, occupiedSlots, allVacant, heldOnly, anyActive };
    });
  }, [seatShiftMap]);

  const allFreeCount = useMemo(() => seatRows.filter((row) => row.allVacant).length, [seatRows]);
  const todayAdmissionsCount = useMemo(
    () => members.filter((member) => (member.joined || "") === todayKey).length,
    [members, todayKey],
  );

  const activeShiftBucket = shift === "All" ? null : seatShiftMap[shift];
  const sitting = activeShiftBucket ? activeShiftBucket.active : new Map<number, Member>();
  const waiting = activeShiftBucket ? activeShiftBucket.heldMap : new Map<number, Member>();

  const full =
    shift === "All"
      ? seatRows.filter((row) => row.anyActive).length
      : sitting.size;
  const parked =
    shift === "All"
      ? seatRows.filter((row) => row.heldOnly).length
      : [...waiting.keys()].filter((seat) => !sitting.has(seat)).length;
  const empty = SEATS - full - parked;

  const shiftStats = useMemo(() => {
    return SHIFTS.map((item) => {
      const configShift = desk.shifts.find((s) => s.id === item.id);
      const occupiedCount = seatShiftMap[item.id].active.size;
      const heldCount = [...seatShiftMap[item.id].heldMap.keys()].filter((seat) => !seatShiftMap[item.id].active.has(seat)).length;
      const usedCount = occupiedCount + heldCount;
      const freeCount = SEATS - usedCount;
      const pct = Math.min(100, Math.round((usedCount / SEATS) * 100));
      return {
        ...item,
        time: configShift?.time ?? item.time,
        occupiedCount,
        heldCount,
        usedCount,
        freeCount,
        pct,
      };
    });
  }, [desk.shifts, seatShiftMap]);

  const activeInspectShift: Shift | null = shift === "All" ? inspectShift : shift;
  const pickedRow = picked ? seatRows[picked - 1] : undefined;
  const chosenSlot =
    pickedRow && activeInspectShift
      ? pickedRow.slots.find((slot) => slot.shift === activeInspectShift)
      : undefined;
  const chosen = chosenSlot?.member;
  const people = members.filter((member) => stillIn(member.expiry));

  function primeDraftForMember(member: Member, seat: number) {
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
      renewals: String(renewalCountOf(member, payments)),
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

  function openSeat(seat: number, targetShift?: Shift) {
    const row = seatRows[seat - 1];
    setPicked(seat);
    setError("");
    setEditing(false);
    setRenewing(false);

    if (shift === "All" && !targetShift) {
      if (row.allVacant) {
        setInspectShift("Morning");
        setNextSeat(String(seat));
        setNextShift("Morning");
        setWho("");
      } else {
        setInspectShift(null);
      }
      return;
    }

    const useShift = targetShift ?? (shift === "All" ? "Morning" : shift);
    setInspectShift(useShift);
    const slot = row.slots.find((item) => item.shift === useShift);
    const member = slot?.member;
    setNextSeat(String(seat));
    setNextShift(useShift);
    setWho(member ? String(member.id) : "");
    if (member) primeDraftForMember(member, seat);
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
      renewed: renewing || draft.expiry > chosen.expiry,
      renewals: Math.min(999, Math.max(0, Math.round(Number(draft.renewals) || 0))),
    });
    setError(ok ? "" : "Save nahi hua. Upar wala message dekho.");
    if (ok) {
      setEditing(false);
      setRenewing(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const member = chosen ?? people.find((item) => String(item.id) === who);
    const seat = Number(nextSeat);
    if (!member) {
      setError("Pehle member chuno.");
      return;
    }
    if (!onMove(member, seat, nextShift, chosen && activeInspectShift ? activeInspectShift : undefined)) {
      setError(`Seat ${seat} ${nextShift} full hai.`);
      return;
    }
    setError("");
    setShift(nextShift);
    setInspectShift(nextShift);
    setPicked(seat);
  }

  const trimmedQuery = seatQuery.trim().toLowerCase();
  const visibleRows = useMemo(() => {
    return seatRows.filter((row) => {
      if (statusFilter !== "all") {
        if (shift === "All") {
          if (statusFilter === "available" && !row.allVacant) return false;
          if (statusFilter === "occupied" && !row.anyActive) return false;
          if (statusFilter === "expired" && !row.heldOnly) return false;
        } else {
          const slot = row.slots.find((item) => item.shift === shift);
          const isOccupied = Boolean(slot?.member) && !slot?.isHeld;
          const isExpired = Boolean(slot?.member) && Boolean(slot?.isHeld);
          const isAvailable = !slot?.member;
          if (statusFilter === "available" && !isAvailable) return false;
          if (statusFilter === "occupied" && !isOccupied) return false;
          if (statusFilter === "expired" && !isExpired) return false;
        }
      }
      if (!trimmedQuery) return true;
      if (String(row.seat) === trimmedQuery || `seat ${row.seat}`.includes(trimmedQuery)) return true;
      return row.occupiedSlots.some(
        (slot) =>
          slot.member &&
          (slot.member.name.toLowerCase().includes(trimmedQuery) ||
            slot.member.phone.toLowerCase().includes(trimmedQuery)),
      );
    });
  }, [seatRows, shift, statusFilter, trimmedQuery]);

  return (
    <section className="space-y-5">
      {/* Top Header with Search & Add Member */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e3dbce] bg-[#fffdf8] p-5 shadow-[0_2px_10px_rgba(26,24,20,0.035)] sm:p-6">
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl border border-[#d6e4d4] bg-[#edf4ec] text-[#1d321b]">
            <Armchair className="size-5" />
          </span>
          <div>
            <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#14120e] sm:text-[30px]">Seat Management</h1>
            <p className="mt-0.5 text-[14px] text-[#5a5247]">
              View, filter and manage all 100 seats across shifts.
            </p>
          </div>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#dcd3c4] bg-[#faf7f1] px-3 py-2 text-sm text-[#474037] focus-within:border-[#2a4427] focus-within:bg-[#fffdf8] sm:w-64 sm:flex-initial">
            <Search className="size-4 shrink-0 text-[#7c7367]" />
            <input
              value={seatQuery}
              onChange={(event) => setSeatQuery(event.target.value)}
              placeholder="Search Name, Phone or Seat..."
              className="min-w-0 flex-1 bg-transparent text-[13.5px] text-[#14120e] placeholder:text-[#867c6f] outline-none"
            />
            {seatQuery ? (
              <button
                type="button"
                aria-label="Clear seat search"
                onClick={() => setSeatQuery("")}
                className="rounded p-0.5 text-[#7c7367] hover:bg-[#ece4d7] hover:text-[#14120e]"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </label>
          {onAddMember ? (
            <button
              type="button"
              onClick={onAddMember}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1d321b] px-4 py-2.5 text-[13.5px] font-semibold text-[#fffdf8] shadow-xs transition-colors hover:bg-[#2a4427]"
            >
              <Plus className="size-4" />
              <span>Add Member</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* 4 KPI Summary Cards (Original Namrata Theme Colors) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <button
          type="button"
          onClick={() => applyStatusFilter("all")}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left shadow-[0_1px_4px_rgba(26,24,20,0.03)] transition-all ${
            statusFilter === "all"
              ? "border-[#1d321b] bg-[#f4f7f3] ring-1 ring-[#1d321b]"
              : "border-[#e3dbce] bg-[#fffdf8] hover:border-[#cfc5b5]"
          }`}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#d6e4d4] bg-[#edf4ec] text-[#1d321b]">
            <Armchair className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#6b6257]">Total Seats</p>
            <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#14120e] tabular-nums">{SEATS}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => applyStatusFilter("occupied")}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left shadow-[0_1px_4px_rgba(26,24,20,0.03)] transition-all ${
            statusFilter === "occupied"
              ? "border-[#b93848] bg-[#fdf5f6] ring-1 ring-[#b93848]"
              : "border-[#e3dbce] bg-[#fffdf8] hover:border-[#e6bcc2]"
          }`}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#f0cdd2] bg-[#fbecee] text-[#b93848]">
            <Armchair className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#6b6257]">{shift === "All" ? "Full (Any Shift)" : `${shift} Full`}</p>
            <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#14120e] tabular-nums">{full}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => applyStatusFilter("available")}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left shadow-[0_1px_4px_rgba(26,24,20,0.03)] transition-all ${
            statusFilter === "available"
              ? "border-[#1d321b] bg-[#edf5ec] ring-1 ring-[#1d321b]"
              : "border-[#e3dbce] bg-[#fffdf8] hover:border-[#c7ddc5]"
          }`}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#c7ddc5] bg-[#edf5ec] text-[#2a4427]">
            <Armchair className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#6b6257]">{shift === "All" ? "Sab Shift Khali" : "Khali Seats"}</p>
            <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#1a361b] tabular-nums">{shift === "All" ? allFreeCount : empty}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => {
            if (parked > 0 || statusFilter === "expired") applyStatusFilter("expired");
          }}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left shadow-[0_1px_4px_rgba(26,24,20,0.03)] transition-all ${
            statusFilter === "expired"
              ? "border-[#8a6624] bg-[#fbf4e4] ring-1 ring-[#8a6624]"
              : parked > 0
                ? "border-[#e3dbce] bg-[#fffdf8] hover:border-[#d9be83]"
                : "border-[#e3dbce] bg-[#fffdf8]"
          }`}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#ebdcb8] bg-[#fbf4e4] text-[#8a6624]">
            <Users className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#6b6257]">{parked > 0 ? "Expired (Held)" : "Today's Admissions"}</p>
            <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#14120e] tabular-nums">{parked > 0 ? parked : todayAdmissionsCount}</p>
          </div>
        </button>
      </div>

      {/* Filter Bar: Shift Mode + Seat Status Filter (All / Khali / Full / Expired) */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-[#e3dbce] bg-[#fffdf8] px-4 py-3 shadow-[0_1px_4px_rgba(26,24,20,0.03)] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-0.5 text-[11px] font-semibold tracking-wide text-[#5a5247] uppercase">Filter:</span>
          <button
            type="button"
            onClick={() => applyStatusFilter("all")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
              statusFilter === "all"
                ? "border-[#1d321b] bg-[#1d321b] text-[#fffdf8] shadow-xs"
                : "border-[#dcd3c4] bg-[#faf7f1] text-[#1c1915] hover:bg-[#f0e9dc]"
            }`}
          >
            {statusFilter === "all" ? <Check className="size-3.5" /> : null}
            <span>All ({SEATS})</span>
          </button>
          <button
            type="button"
            onClick={() => applyStatusFilter("available")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
              statusFilter === "available"
                ? "border-[#1d321b] bg-[#1d321b] text-[#fffdf8] shadow-xs"
                : "border-[#c7ddc5] bg-[#edf5ec]/70 text-[#1a361b] hover:bg-[#e1ede0]"
            }`}
          >
            <span className={`size-2 rounded-full ${statusFilter === "available" ? "bg-[#a7dca3]" : "bg-[#2a4427]"}`} />
            <span>Khali ({empty})</span>
          </button>
          <button
            type="button"
            onClick={() => applyStatusFilter("occupied")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
              statusFilter === "occupied"
                ? "border-[#a6303f] bg-[#b93848] text-[#fffdf8] shadow-xs"
                : "border-[#f0cdd2] bg-[#fbecee]/70 text-[#8e2230] hover:bg-[#f7dfe3]"
            }`}
          >
            <span className={`size-2 rounded-full ${statusFilter === "occupied" ? "bg-[#ffd8dc]" : "bg-[#b93848]"}`} />
            <span>Full ({full})</span>
          </button>
          <button
            type="button"
            onClick={() => applyStatusFilter("expired")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
              statusFilter === "expired"
                ? "border-[#8a6624] bg-[#8a6624] text-[#fffdf8] shadow-xs"
                : "border-[#ebdcb8] bg-[#fbf4e4]/80 text-[#6e5018] hover:bg-[#f5e7c4]"
            }`}
          >
            <span className={`size-2 rounded-full ${statusFilter === "expired" ? "bg-[#f8e1a6]" : "bg-[#b5872f]"}`} />
            <span>Expired ({parked})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#efe9de] pt-2 sm:border-t-0 sm:pt-0">
          <button
            type="button"
            onClick={showAllShifts}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              shift === "All"
                ? "border-[#1d321b] bg-[#f4f7f3] text-[#1d321b] ring-1 ring-[#1d321b]/40"
                : "border-[#dcd3c4] bg-[#faf7f1] text-[#1c1915] hover:bg-[#f0e9dc]"
            }`}
          >
            {shift === "All" ? <Check className="size-3.5" /> : null}
            <span>All Shifts</span>
          </button>
          {shift !== "All" ? (
            <span className="rounded-lg bg-[#f2ece1] px-2.5 py-1 text-[11px] font-semibold text-[#474037]">
              Shift: {shift}
            </span>
          ) : null}
        </div>
      </div>

      {/* Shift-wise Seat Status (Full-width 4-card bar above the 10-column grid) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {shiftStats.map((item) => {
          const Icon = shiftIconOf(item.id);
          const selected = shift === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setShift(item.id);
                setPicked(null);
                setInspectShift(null);
              }}
              className={`rounded-2xl border p-3.5 text-left transition-all ${
                selected
                  ? "border-[#1d321b] bg-[#f4f7f3] ring-1 ring-[#1d321b]"
                  : "border-[#e3dbce] bg-[#fffdf8] hover:border-[#cfc5b5]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-[#ebdcb8] bg-[#fbf4e4] text-[#8a6624]">
                    <Icon className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#14120e]">{item.id}</p>
                    <p className="truncate text-[11px] text-[#6b6257]">{item.time}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-[#edf5ec] px-2 py-0.5 text-[11px] font-bold text-[#1a361b] tabular-nums">
                  {item.freeCount} Free
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs font-semibold text-[#474037] tabular-nums">
                <span>{item.usedCount} / {SEATS}</span>
                <span>{item.pct}%</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e6dfd3]">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ease-out ${item.bar}`}
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Full-Width 10-Column Seat Map Container */}
      <div ref={seatGridRef} className="overflow-hidden rounded-2xl border border-[#e3dbce] bg-[#fffdf8] shadow-[0_2px_10px_rgba(26,24,20,0.035)]">
        {/* Legend & Grid/List View Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ece4d7] bg-[#faf7f1]/70 px-4 py-3.5 sm:px-5">
          {statusFilter !== "all" ? (
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-bold tabular-nums ${
                  statusFilter === "available"
                    ? "border-[#c7ddc5] bg-[#edf5ec] text-[#1a361b]"
                    : statusFilter === "occupied"
                      ? "border-[#f0cdd2] bg-[#fbecee] text-[#8e2230]"
                      : "border-[#ebdcb8] bg-[#fbf4e4] text-[#6e5018]"
                }`}
              >
                <Check className="size-3.5" />
                <span>
                  {statusFilter === "available"
                    ? shift === "All"
                      ? "Sab Shift Me Khali"
                      : `${shift} · Khali Seats`
                    : statusFilter === "occupied"
                      ? shift === "All"
                        ? "Full / Occupied Seats"
                        : `${shift} · Full Seats`
                      : shift === "All"
                        ? "Expired (Held) Seats"
                        : `${shift} · Expired Seats`}
                  {" · "}
                  {visibleRows.length} Seats
                </span>
              </span>
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className="rounded-lg border border-[#dcd3c4] bg-[#fffdf8] px-2.5 py-1 font-semibold text-[#1c1915] hover:bg-[#f0e9dc]"
              >
                Show All {SEATS} Seats
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#423c33] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-[#b93848]" />
                Occupied <strong className="font-bold text-[#14120e]">{full}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm border border-[#9ec29c] bg-[#edf5ec]" />
                {shift === "All" ? "Sab Shift Khali" : "Available"} <strong className="font-bold text-[#14120e]">{empty}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm border border-[#d1ad55] bg-[#f5e7c4]" />
                Expired <strong className="font-bold text-[#14120e]">{parked}</strong>
              </span>
            </div>
          )}

          <div className="inline-flex rounded-xl border border-[#dcd3c4] bg-[#fffdf8] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "grid"
                  ? "bg-[#1d321b] text-[#fffdf8]"
                  : "text-[#5a5247] hover:text-[#14120e]"
              }`}
            >
              <LayoutGrid className="size-3.5" />
              <span>Grid View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "list"
                  ? "bg-[#1d321b] text-[#fffdf8]"
                  : "text-[#5a5247] hover:text-[#14120e]"
              }`}
            >
              <List className="size-3.5" />
              <span>List View</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {visibleRows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#dcd3c4] bg-[#faf7f1] px-5 py-10 text-center">
              <p className="text-sm font-semibold text-[#1c1915]">
                {trimmedQuery
                  ? "Search se koi seat match nahi hui."
                  : statusFilter === "available"
                    ? shift === "All"
                      ? "Abhi koi seat sabhi 4 shift me khali nahi hai."
                      : `${shift} shift me abhi koi seat khali nahi hai.`
                    : statusFilter === "occupied"
                      ? `${shift === "All" ? "Abhi" : `${shift} shift me`} koi seat full (occupied) nahi hai.`
                      : `${shift === "All" ? "Abhi" : `${shift} shift me`} koi expired (held) seat nahi hai.`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSeatQuery("");
                }}
                className="mt-3 rounded-xl border border-[#dcd3c4] bg-[#fffdf8] px-3.5 py-1.5 text-xs font-semibold text-[#1c1915] hover:bg-[#f0e9dc]"
              >
                Reset Filter · Show All {SEATS} Seats
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8 lg:grid-cols-10">
              {visibleRows.map((row) => {
                const seat = row.seat;
                const slotForSelected = shift === "All" ? null : row.slots.find((s) => s.shift === shift);
                const member =
                  shift === "All"
                    ? row.occupiedSlots[0]?.member
                    : slotForSelected?.member;
                const parkedSeat =
                  shift === "All"
                    ? row.heldOnly
                    : Boolean(member) && Boolean(slotForSelected?.isHeld);
                const subLabel =
                  shift === "All"
                    ? row.allVacant
                      ? "All Free"
                      : row.occupiedSlots.map((s) => s.short).join("·")
                    : member
                      ? member.name.split(" ")[0]
                      : "Open";

                return (
                  <button
                    key={seat}
                    type="button"
                    onClick={() => openSeat(seat)}
                    title={
                      shift === "All"
                        ? row.allVacant
                          ? `Seat ${seat}: Sab shift me khali`
                          : row.occupiedSlots.map((s) => `${s.shift}: ${s.member?.name}`).join(" | ")
                        : member
                          ? `${member.name} (${member.phone})`
                          : "Available"
                    }
                    className={`flex min-h-[4.6rem] flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center leading-none transition-colors duration-150 sm:min-h-[4.9rem] ${
                      parkedSeat
                        ? "border-[#d1ad55] bg-[#f5e7c4] text-[#4e3911] hover:bg-[#edd9a8]"
                        : member
                          ? "border-[#a6303f] bg-[#b93848] text-[#fffdf8] shadow-xs hover:bg-[#a12f3d]"
                          : "border-[#c7ddc5] bg-[#edf5ec] text-[#1a361b] hover:border-[#2a4427]/65 hover:bg-[#e1ede0]"
                    } ${picked === seat ? "ring-2 ring-[#1d321b] ring-offset-1" : ""}`}
                  >
                    <Armchair className={`size-4 ${member && !parkedSeat ? "text-[#ffd8dc]" : parkedSeat ? "text-[#8a6624]" : "text-[#325930]"}`} />
                    <span className="mt-1.5 text-[16px] font-bold tabular-nums">{seat}</span>
                    <span className="mt-1 line-clamp-1 w-full text-[11.5px] font-semibold capitalize leading-tight opacity-90">
                      {subLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#ece4d7]">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ece4d7] bg-[#faf7f1] text-[11px] font-semibold tracking-wide text-[#5a5247] uppercase">
                    <th className="px-3.5 py-2.5">Seat</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    {SHIFTS.map((s) => (
                      <th key={s.id} className="px-3 py-2.5">{s.id}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe9de]">
                  {visibleRows.map((row) => (
                    <tr
                      key={row.seat}
                      onClick={() => openSeat(row.seat)}
                      className="cursor-pointer bg-[#fffdf8] transition-colors hover:bg-[#faf7f1]"
                    >
                      <td className="px-3.5 py-2.5 font-bold text-[#14120e] tabular-nums">
                        Seat {String(row.seat).padStart(2, "0")}
                      </td>
                      <td className="px-3.5 py-2.5">
                        {row.allVacant ? (
                          <span className="inline-flex rounded-full border border-[#c7ddc5] bg-[#edf5ec] px-2.5 py-0.5 text-[11px] font-semibold text-[#1a361b]">
                            Sab Shift Khali
                          </span>
                        ) : row.heldOnly ? (
                          <span className="inline-flex rounded-full border border-[#d1ad55] bg-[#f5e7c4] px-2.5 py-0.5 text-[11px] font-semibold text-[#4e3911]">
                            Expired Held
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full border border-[#f0cdd2] bg-[#fbecee] px-2.5 py-0.5 text-[11px] font-semibold text-[#b93848]">
                            {row.occupiedSlots.length}/4 Shifts Filled
                          </span>
                        )}
                      </td>
                      {row.slots.map((slot) => (
                        <td key={slot.shift} className="px-3 py-2.5">
                          {slot.member ? (
                            <span
                              className={`inline-block max-w-[120px] truncate rounded-md px-2 py-0.5 font-medium capitalize ${
                                slot.isHeld
                                  ? "bg-[#f5e7c4] text-[#4e3911]"
                                  : "bg-[#fbecee] text-[#8e2230]"
                              }`}
                            >
                              {slot.member.name}
                            </span>
                          ) : (
                            <span className="font-medium text-[#2a4427]">Vacant</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#f0eae0] pt-3.5 text-xs text-[#665e53]">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-[#9ec29c] bg-[#e6f1e4]" /> Available seat</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#b93848]" /> Occupied seat</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-[#d1ad55] bg-[#f5e7c4]" /> Expired (Held)</span>
          </div>
        </div>
      </div>

      {/* Bottom Summary Card: Sab Shift Me Khali or Occupied Seats in Selected Shift */}
      <div className="rounded-2xl border border-[#e5ded3] bg-[#fffdf8] p-5 shadow-[0_1px_2px_rgba(26,24,20,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold tracking-tight text-[#1a1814]">
            {shift === "All" ? "Sab Shift Me Khali Seats (All-Shift Vacant)" : `Occupied seats · ${shift}`}
          </h3>
          {shift === "All" ? (
            <span className="rounded-full border border-[#c7ddc5] bg-[#edf5ec] px-2.5 py-0.5 text-xs font-bold text-[#1a361b] tabular-nums">
              {allFreeCount} Seats
            </span>
          ) : null}
        </div>
        {shift === "All" ? (
          allFreeCount === 0 ? (
            <p className="mt-2 text-[13.5px] text-[#7c7367]">Abhi koi bhi seat sabhi 4 shift me khali nahi hai.</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {seatRows
                .filter((row) => row.allVacant)
                .map((row) => (
                  <button
                    key={row.seat}
                    type="button"
                    onClick={() => openSeat(row.seat)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#c7ddc5] bg-[#edf5ec] px-3 py-1.5 text-xs font-bold text-[#1a361b] hover:bg-[#e1ede0]"
                  >
                    <Armchair className="size-3.5 text-[#325930]" />
                    <span>Seat {row.seat}</span>
                  </button>
                ))}
            </div>
          )
        ) : full === 0 && parked === 0 ? (
          <p className="mt-2 text-[13.5px] text-[#7c7367]">All seats in this shift are currently available.</p>
        ) : (
          <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {[...sitting.entries()]
              .sort((a, b) => a[0] - b[0])
              .map(([seat, member]) => (
                <li key={member.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#eee8dd] bg-[#faf7f1] px-3 py-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <Armchair className="size-4 shrink-0 text-[#b93848]" />
                    <span className="truncate font-medium capitalize text-[#1c1915] tabular-nums">Seat {seat} · {member.name}</span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-[#70675b] tabular-nums">{places(member).length} shift</span>
                </li>
              ))}
            {[...waiting.entries()]
              .filter(([seat]) => !sitting.has(seat))
              .sort((a, b) => a[0] - b[0])
              .map(([seat, member]) => (
                <li key={`hold-${member.id}`} className="flex items-center justify-between gap-2 rounded-xl border border-[#ebdcb8] bg-[#fbf4e4] px-3 py-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <Armchair className="size-4 shrink-0 text-[#8a6624]" />
                    <span className="truncate font-medium capitalize text-[#1c1915] tabular-nums">Seat {seat} · {member.name}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-[#8a6624]">Expire</span>
                </li>
              ))}
          </ul>
        )}
      </div>

      {/* All-Shift Breakdown Modal when clicking an occupied seat in "All" mode */}
      {picked && pickedRow && shift === "All" && !activeInspectShift && typeof document !== "undefined"
        ? createPortal(
            <div
              className="modal-backdrop-smooth fixed inset-0 z-50 overflow-y-auto bg-[#162816]/45 p-3 backdrop-blur-[2px]"
              onClick={() => setPicked(null)}
            >
              <div className="flex min-h-full items-center justify-center py-4">
                <article
                  onClick={(event) => event.stopPropagation()}
                  className="modal-content-smooth w-full max-w-md overflow-hidden rounded-2xl border border-[#e5ded3] bg-[#fffdf8] shadow-xl"
                >
                  <header className="flex items-center justify-between gap-3 bg-[#1b331a] px-5 py-4 text-[#fffdf8]">
                    <div>
                      <p className="text-lg font-bold tabular-nums">Seat {String(picked).padStart(2, "0")} · All Shifts</p>
                      <p className="mt-0.5 text-xs text-[#b9cab5]">
                        {pickedRow.occupiedSlots.length}/4 shifts occupied
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPicked(null)}
                      className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                    >
                      Close
                    </button>
                  </header>
                  <div className="divide-y divide-[#efe9de] p-4">
                    {pickedRow.slots.map((slot) => {
                      const timeText = desk.shifts.find((item) => item.id === slot.shift)?.time ?? "";
                      return (
                        <div key={slot.shift} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#14120e]">
                              {slot.shift}{" "}
                              <span className="text-xs font-normal text-[#7c7367]">{timeText}</span>
                            </p>
                            <p className="mt-0.5 truncate text-xs font-medium text-[#474037] capitalize">
                              {slot.member
                                ? `${slot.member.name} (${slot.member.phone})${slot.isHeld ? " · Expire" : ""}`
                                : "Khali (Available)"}
                            </p>
                          </div>
                          {slot.member ? (
                            <button
                              type="button"
                              onClick={() => openSeat(picked, slot.shift)}
                              className="shrink-0 rounded-lg border border-[#dcd3c4] bg-[#faf7f1] px-3 py-1.5 text-xs font-semibold text-[#1c1915] hover:bg-[#f0e9dc]"
                            >
                              View / Edit
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openSeat(picked, slot.shift)}
                              className="shrink-0 rounded-lg bg-[#1d321b] px-3 py-1.5 text-xs font-semibold text-[#fffdf8] hover:bg-[#2a4427]"
                            >
                              Assign
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              </div>
            </div>,
            document.body,
          )
        : null}

      {/* Member View / Edit Modal */}
      {picked && activeInspectShift && chosen && typeof document !== "undefined"
        ? createPortal(
        <div
          className="modal-backdrop-smooth fixed inset-0 z-50 overflow-y-auto bg-[#162816]/45 p-3 backdrop-blur-[2px]"
          onClick={() => { setPicked(null); setInspectShift(null); setEditing(false); setRenewing(false); }}
        >
          <div className="flex min-h-full items-center justify-center py-4">
          <div className="modal-content-smooth w-full max-w-lg" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              onClick={() => { setPicked(null); setInspectShift(null); setEditing(false); setRenewing(false); }}
              className="mb-3 rounded-xl border border-[#e0d8cb] bg-[#fffdf8] px-4 py-2 text-xs font-semibold text-[#1c1915] shadow-sm hover:bg-[#f2ece1]"
            >
              Close
            </button>
            {!editing ? (() => {
              const totalRenewals = renewalCountOf(chosen, payments);
              return (
              <article className="overflow-hidden rounded-2xl border border-[#e5ded3] bg-[#fffdf8] shadow-xl">
                <header className="flex items-center gap-3.5 bg-[#1b331a] px-5 py-5 text-[#fffdf8]">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#e2c275]/20 text-[#e8ca7f]">
                    <UserRound className="size-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xl font-bold capitalize tracking-tight">{chosen.name}</p>
                    <p className="mt-0.5 text-xs text-[#b9cab5] tabular-nums">Seat {String(picked).padStart(2, "0")} · NL{String(picked).padStart(3, "0")}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${stillIn(chosen.expiry) ? "bg-white/15 text-[#fffdf8]" : "bg-[#e2c275] text-[#162816]"}`}>
                      {stillIn(chosen.expiry) ? "Active" : "Expire"}
                    </span>
                    <span className="rounded-md bg-[#e5c779]/20 px-2 py-0.5 text-[11px] font-semibold text-[#f3dca0] tabular-nums">
                      {totalRenewals} {totalRenewals === 1 ? "Renewal" : "Renewals"}
                    </span>
                  </div>
                </header>
                <div className="grid grid-cols-2 gap-x-5 gap-y-5 p-5">
                  {[
                    ["Phone", chosen.phone],
                    ["Address", chosen.address || "Jamui, Bihar"],
                    ["Shift", (desk.plans.find((plan) => plan.shifts.length === places(chosen).length && plan.shifts.every((item) => places(chosen).some((hold) => hold.shift === item)))?.time) || places(chosen).map((hold) => hold.shift).join(", ")],
                    ["Plan", `${monthSpan(chosen.joined || monthBefore(chosen.expiry), chosen.expiry)} Month`],
                    ["Admission", pretty(chosen.joined || monthBefore(chosen.expiry))],
                    ["Expiry", pretty(chosen.expiry)],
                    ["Fees", `${rupee(payments.filter((payment) => payment.status === "Confirmed" && payFor(chosen, payment)).reduce((sum, payment) => sum + Number(payment.amount || 0), 0))} · ${payments.some((payment) => payment.status === "Confirmed" && payFor(chosen, payment)) ? "Paid" : "Due"}`],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-xs font-medium text-[#7c7367]">{label}</p>
                      <p className="mt-1 text-[15px] leading-snug font-semibold text-[#1c1915] tabular-nums">{value}</p>
                    </div>
                  ))}
                  <div>
                    <p className="text-xs font-medium text-[#7c7367]">Total Renewals</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <p className={`text-[15px] leading-snug font-semibold tabular-nums ${totalRenewals > 0 ? "text-[#1d321b]" : "text-[#1c1915]"}`}>
                        {totalRenewals === 0 ? "0 (New)" : `${totalRenewals} ${totalRenewals === 1 ? "Time" : "Times"}`}
                      </p>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={totalRenewals <= 0}
                          onClick={() => onUpdateRenewals(chosen, totalRenewals - 1)}
                          aria-label="Decrease total renewals"
                          className="grid size-6 place-items-center rounded-md border border-[#d8cfc0] bg-[#faf7f1] text-xs font-bold text-[#1c1915] hover:bg-[#efe7d9] disabled:opacity-40"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateRenewals(chosen, totalRenewals + 1)}
                          aria-label="Add one renewal"
                          className="rounded-md bg-[#1d321b] px-2 py-0.5 text-[11px] font-bold text-[#fffdf8] hover:bg-[#2a4427]"
                        >
                          +1 Add
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                {held(chosen.expiry) ? <p className="px-5 text-xs font-medium text-[#8a6624]">Plan expired. This seat stays held in gold until reassigned.</p> : null}
                <div className="grid grid-cols-2 gap-2.5 border-t border-[#f0eae0] p-5">
                  <button type="button" onClick={() => { primeDraftForMember(chosen, picked); setRenewing(false); setEditing(true); }} className="rounded-xl border border-[#dcd3c4] bg-[#faf7f1] py-2.5 text-sm font-semibold text-[#1c1915] hover:bg-[#f0e9dc]">Edit Profile</button>
                  <button
                    type="button"
                    onClick={() => {
                      const today = dayStamp(0);
                      setDraft({
                        ...draft,
                        joined: today,
                        months: "1",
                        expiry: addMonth(today),
                        renewals: String(Math.min(999, totalRenewals + 1)),
                      });
                      setRenewing(true);
                      setEditing(true);
                    }}
                    className="rounded-xl bg-[#1d321b] py-2.5 text-sm font-semibold text-[#fffdf8] hover:bg-[#2a4427]"
                  >
                    Renew Plan
                  </button>
                </div>
              </article>
              );
            })() : (
              <form onSubmit={saveStudent} className="space-y-3 rounded-2xl border border-[#e5ded3] bg-[#fffdf8] p-5 text-sm shadow-xl">
                <p className="font-semibold text-[#1c1915]">Seat {picked} · {chosen.name} · {held(chosen.expiry) ? "Expired (Held)" : `${places(chosen).length} shift`} · {draft.months} month</p>
                {held(chosen.expiry) ? <p className="text-xs text-[#8a6624]">Extend the months and save to reactivate this seat for the same student.</p> : null}
                <label className="block text-[#5a5247]">Full Name
                  <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2 text-[#14120e]" />
                </label>
                <label className="block text-[#5a5247]">Mobile
                  <input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2 text-[#14120e]" />
                </label>
                <label className="block text-[#5a5247]">Address
                  <input value={draft.address} onChange={(event) => setDraft({ ...draft, address: event.target.value })} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2 text-[#14120e]" />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[#5a5247]">Fee Paid
                    <input type="number" min={0} value={draft.fee} onChange={(event) => setDraft({ ...draft, fee: event.target.value })} className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2 text-[#14120e]" />
                  </label>
                  <label className="text-[#5a5247]">Start Date
                    <input
                      type="date"
                      value={draft.joined}
                      onChange={(event) => setDraft({ ...draft, joined: event.target.value, expiry: addMonths(event.target.value, Number(draft.months) || 1) })}
                      className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2 text-[#14120e]"
                    />
                  </label>
                  <label className="text-[#5a5247]">Duration (Months)
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={draft.months}
                      onChange={(event) => {
                        const months = event.target.value;
                        setDraft({ ...draft, months, expiry: addMonths(draft.joined, Number(months) || 1) });
                      }}
                      className="mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2 text-[#14120e]"
                    />
                  </label>
                  <div className="text-[#5a5247]">
                    <label htmlFor="seat-edit-renewals" className="block">Total Renewals</label>
                    <div className="mt-1 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, renewals: String(Math.max(0, (Number(draft.renewals) || 0) - 1)) })}
                        className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#e4ddd2] bg-[#faf7f1] text-base font-bold text-[#1c1915] hover:bg-[#efe7d9]"
                        aria-label="Decrease total renewals"
                      >
                        −
                      </button>
                      <input
                        id="seat-edit-renewals"
                        type="number"
                        min={0}
                        max={999}
                        value={draft.renewals}
                        onChange={(event) => setDraft({ ...draft, renewals: event.target.value })}
                        className="w-full min-w-0 rounded-xl border border-[#e4ddd2] px-2 py-2 text-center font-semibold tabular-nums text-[#14120e]"
                      />
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, renewals: String(Math.min(999, (Number(draft.renewals) || 0) + 1)) })}
                        className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#1d321b] text-xs font-bold text-[#fffdf8] hover:bg-[#2a4427]"
                        aria-label="Add one renewal"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#7c7367]">{pretty(draft.joined)} to {pretty(draft.expiry)}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {SHIFTS.map((item) => (
                    <div key={item.id} className="rounded-xl border border-[#e4ddd2] p-2">
                      <label className="flex items-center gap-2 font-medium text-[#1c1915]">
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
                          className="mt-2 w-full rounded-xl border border-[#e4ddd2] px-3 py-2 text-[#14120e]"
                        >
                          {Array.from({ length: SEATS }, (_, index) => (
                            <option key={index + 1} value={index + 1}>Seat {index + 1}</option>
                          ))}
                        </select>
                      ) : null}
                    </div>
                  ))}
                </div>
                {error ? <p className="text-[#b93848]">{error}</p> : null}
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setEditing(false)} className="rounded-xl border border-[#e4ddd2] px-4 py-2">Back</button>
                  <button type="submit" className="rounded-xl bg-[#1d321b] px-4 py-2 text-[#f6f3ec]">Save student</button>
                </div>
              </form>
            )}
          </div>
          </div>
        </div>,
        document.body,
      ) : null}

      {/* Available Seat Assignment Modal */}
      {picked && activeInspectShift && !chosen && typeof document !== "undefined"
        ? createPortal(
        <div
          className="modal-backdrop-smooth fixed inset-0 z-50 overflow-y-auto bg-[#162816]/45 p-3 backdrop-blur-[2px]"
          onClick={() => { setPicked(null); setInspectShift(null); }}
        >
          <div className="flex min-h-full items-center justify-center py-4">
            <form
              onSubmit={save}
              onClick={(event) => event.stopPropagation()}
              className="modal-content-smooth w-full max-w-md rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-5 text-sm shadow-xl"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[17px] font-bold text-[#1c1915]">Seat {picked} is available</p>
                <button
                  type="button"
                  onClick={() => { setPicked(null); setInspectShift(null); }}
                  className="rounded-lg border border-[#e0d8cb] bg-[#faf7f1] px-3 py-1 text-xs font-semibold text-[#1c1915] hover:bg-[#f2ece1]"
                >
                  Close
                </button>
              </div>
              <label className="mt-3.5 block font-medium text-[#474037]">
                Assign Member
                <select value={who} onChange={(event) => setWho(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#e4ddd2] bg-[#faf7f1] px-3 py-2.5 text-[15px]">
                  <option value="">Select member</option>
                  {people.map((member) => (
                    <option key={member.id} value={member.id}>{member.name} · {placeText(member)}</option>
                  ))}
                </select>
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="font-medium text-[#474037]">
                  Seat
                  <select value={nextSeat} onChange={(event) => setNextSeat(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#e4ddd2] bg-[#faf7f1] px-3 py-2.5 text-[15px] tabular-nums">
                    {Array.from({ length: SEATS }, (_, index) => (
                      <option key={index + 1} value={index + 1}>
                        Seat {index + 1}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="font-medium text-[#474037]">
                  Shift
                  <select value={nextShift} onChange={(event) => setNextShift(event.target.value as Shift)} className="mt-1.5 w-full rounded-xl border border-[#e4ddd2] bg-[#faf7f1] px-3 py-2.5 text-[15px]">
                    {SHIFTS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.id}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {error ? <p className="mt-2.5 text-[#b93848]">{error}</p> : null}
              <button type="submit" className="mt-4 w-full rounded-xl bg-[#1d321b] px-4 py-2.5 text-sm font-semibold text-[#fffdf8] hover:bg-[#2a4427]">
                Save seat
              </button>
            </form>
          </div>
        </div>,
        document.body,
      ) : null}
    </section>
  );
}

function Shifts({
  members,
  onOpenShift,
}: {
  members: Member[];
  onOpenShift: (shift: Shift) => void;
}) {
  const totals = SHIFTS.reduce(
    (acc, item) => {
      const takenNow = new Set(
        members
          .filter((member) => stillIn(member.expiry))
          .flatMap((member) => places(member).filter((hold) => hold.shift === item.id).map((hold) => hold.seat)),
      );
      const paused = new Set(
        members
          .filter((member) => held(member.expiry))
          .flatMap((member) =>
            places(member)
              .filter((hold) => hold.shift === item.id && !takenNow.has(hold.seat))
              .map((hold) => hold.seat),
          ),
      ).size;
      const count = takenNow.size;
      acc.occupied += count;
      acc.expired += paused;
      acc.available += SEATS - count - paused;
      return acc;
    },
    { occupied: 0, expired: 0, available: 0 },
  );

  return (
    <section className="rounded-2xl border border-[#e3dbce] bg-[#fffdf8] p-5 shadow-[0_2px_10px_rgba(26,24,20,0.035)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl border border-[#d6e4d4] bg-[#edf4ec] text-[#1d321b]">
            <Clock className="size-5" />
          </span>
          <div>
            <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#14120e] sm:text-[30px]">Shift Management</h1>
            <p className="mt-1 text-[14.5px] text-[#5a5247]">
              Live seat occupancy across all 4 daily shifts. Click any shift to open its seat map.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-xl border border-[#ece4d7] bg-[#faf7f1] px-3 py-2 text-[12.5px] font-medium text-[#423c33] tabular-nums sm:gap-x-5 sm:px-3.5 sm:text-[13.5px]">
          <span className="inline-flex items-center gap-1.5 sm:gap-2">
            <span className="size-2.5 rounded-sm bg-[#b93848]" />
            Total Occupied <strong className="font-bold text-[#14120e]">{totals.occupied}</strong>
          </span>
          <span aria-hidden="true" className="hidden text-[#cfc5b5] sm:inline">·</span>
          <span className="inline-flex items-center gap-1.5 sm:gap-2">
            <span className="size-2.5 rounded-sm bg-[#d4ab4e]" />
            Expired <strong className="font-bold text-[#14120e]">{totals.expired}</strong>
          </span>
          <span aria-hidden="true" className="hidden text-[#cfc5b5] sm:inline">·</span>
          <span className="inline-flex items-center gap-1.5 sm:gap-2">
            <span className="size-2.5 rounded-sm border border-[#9ec29c] bg-[#e6f1e4]" />
            Available <strong className="font-bold text-[#14120e]">{totals.available}</strong>
          </span>
        </div>
      </div>
      <div className="mt-5">
        <ShiftCardsGrid members={members} nested onSelect={onOpenShift} />
      </div>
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
        <button type="submit" className="rounded-xl bg-[#1d321b] text-white">Save payment</button>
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
  payments,
  onRemind,
  onRenew,
}: {
  expiring: Member[];
  expired: Member[];
  former: Member[];
  payments: Payment[];
  onRemind: (member: Member) => void;
  onRenew: (member: Member) => void;
}) {
  const gone = former.filter((member) => !expired.some((item) => item.id === member.id));
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <Panel title="Expiring soon">
        <ul className="space-y-2 text-sm">
          {expiring.length === 0 ? <li className="text-slate-500">No memberships expiring in the next 3 days.</li> : null}
          {expiring.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-2 border-b border-slate-100 py-2">
              <span className="min-w-0">{member.name} · {placeText(member)} · {daysLeft(member.expiry)} {daysLeft(member.expiry) === 1 ? "day" : "days"} · {renewalCountOf(member, payments)} renewals</span>
              <button type="button" onClick={() => onRemind(member)} className="shrink-0 rounded-lg bg-[#1d321b] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2a4427]">Remind</button>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Expired">
        <ul className="space-y-2 text-sm">
          {expired.length === 0 ? <li className="text-slate-500">No expired members right now.</li> : null}
          {expired.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-2 border-b border-slate-100 py-2">
              <span className="min-w-0">{member.name} · {placeText(member)} · {renewalCountOf(member, payments)} renewals</span>
              <span className="flex shrink-0 items-center gap-1.5">
                <button type="button" onClick={() => onRemind(member)} className="rounded-lg bg-[#1d321b] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2a4427]">Remind</button>
                <button type="button" onClick={() => onRenew(member)} className="rounded-lg border border-[#dcd3c4] bg-[#faf7f1] px-2.5 py-1 text-xs font-medium text-[#1c1915] hover:bg-[#f0e9dc]">Edit</button>
              </span>
            </li>
          ))}
          {gone.map((member) => (
            <li key={member.id} className="border-b border-slate-100 py-2">
              <span className="block">{member.name} · {placeText(member)} · {pretty(member.expiry)} · {renewalCountOf(member, payments)} renewals</span>
              <span className="text-xs text-slate-500">Removed from active list. Seat is now open for reassignment.</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

const NOTICE_PRESETS = [
  {
    label: "Admission Open",
    text: "Admission Open · AC & Non-AC Seats Available · Free 10-Min Trial Visit Daily",
  },
  {
    label: "Sunday Test",
    text: "Sunday Special Exam Study Session · Library hall open 6:00 AM – 11:00 PM",
  },
  {
    label: "Holiday Notice",
    text: "Important Notice: Library will remain closed tomorrow. Regular timing resumes next day.",
  },
];

function PublicNoticeCard({
  onSaveNotice,
}: {
  onSaveNotice: (noticeText: string, noticeActive: boolean) => void;
}) {
  const desk = useDesk();
  const [text, setText] = useState(desk.noticeText ?? "");
  const [active, setActive] = useState(Boolean(desk.noticeActive));

  useEffect(() => {
    setText(desk.noticeText ?? "");
    setActive(Boolean(desk.noticeActive));
  }, [desk.noticeText, desk.noticeActive]);

  function handleSave(event: FormEvent) {
    event.preventDefault();
    onSaveNotice(text, active);
  }

  return (
    <form onSubmit={handleSave} className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4 shadow-[0_1px_2px_rgba(26,24,20,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#edf4ec] text-[#1d321b]">
            <Megaphone className="size-4.5" />
          </span>
          <div>
            <h3 className="text-[15.5px] font-bold text-[#14120e]">Live Website Notice Board</h3>
            <p className="text-xs text-[#645b4f]">Public homepage par upar yeh notice patti dikhegi.</p>
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#dfd7c9] bg-[#faf7f1] px-3 py-1.5 text-xs font-semibold text-[#14120e]">
          <input
            type="checkbox"
            checked={active}
            onChange={(event) => {
              const next = event.target.checked;
              setActive(next);
              onSaveNotice(text, next);
            }}
            className="size-4 accent-[#1d321b]"
          />
          {active ? "Live on Website (ON)" : "Hidden (OFF)"}
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {NOTICE_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setText(preset.text);
              setActive(true);
            }}
            className="rounded-lg border border-[#dfd7c9] bg-[#faf7f1] px-2.5 py-1 text-xs font-medium text-[#2c261f] hover:border-[#1d321b] hover:bg-[#edf4ec]"
          >
            + {preset.label}
          </button>
        ))}
      </div>

      <div className="mt-3">
        <textarea
          rows={2}
          maxLength={220}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Holiday notice, new AC batch offer, ya exam update likhein..."
          className="w-full rounded-xl border border-[#d8cfc0] bg-white px-3.5 py-2.5 text-[16px] text-[#14120e] placeholder:text-[#92887a] focus:border-[#2a4427] focus:outline-none focus:ring-2 focus:ring-[#2a4427]/15 sm:text-sm"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#6b6256] tabular-nums">{text.trim().length}/220 characters</span>
          <button
            type="submit"
            className="rounded-xl bg-[#1d321b] px-4 py-2 text-xs font-semibold text-[#fffdf8] hover:bg-[#2a4427] sm:text-sm"
          >
            Publish Notice
          </button>
        </div>
      </div>
    </form>
  );
}

function Notifications({
  expiring,
  expired,
  pending,
  onRemind,
  onVerify,
  onSaveNotice,
}: {
  expiring: Member[];
  expired: Member[];
  pending: Payment[];
  onRemind: (member: Member) => void;
  onVerify: (payment: Payment) => void;
  onSaveNotice: (noticeText: string, noticeActive: boolean) => void;
}) {
  const empty = expiring.length + expired.length + pending.length === 0;
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Notifications &amp; Live Website Notice</h2>
      <PublicNoticeCard onSaveNotice={onSaveNotice} />
      {empty ? (
        <p className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4 text-sm text-slate-500">
          No alerts right now. Upcoming renewals (within 3 days), expired memberships, and pending payments will appear here.
        </p>
      ) : null}
      {expiring.length > 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-white p-4">
          <h3 className="font-semibold">Expiring within 3 days</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {expiring.map((member) => (
              <li key={member.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2">
                <span>{member.name} · {pretty(member.expiry)} · {daysLeft(member.expiry)} days left</span>
                <button type="button" onClick={() => onRemind(member)} className="rounded-lg bg-[#1d321b] px-2 py-1 text-xs text-white">WhatsApp</button>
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
              <li key={member.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2">
                <span className="min-w-0">{member.name} · expired on {pretty(member.expiry)}</span>
                <button type="button" onClick={() => onRemind(member)} className="shrink-0 rounded-lg bg-[#1d321b] px-2 py-1 text-xs text-white hover:bg-[#2a4427]">WhatsApp</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {pending.length > 0 ? (
        <div className="rounded-2xl border border-violet-200 bg-white p-4">
          <h3 className="font-semibold">Pending Payments</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {pending.map((payment) => (
              <li key={payment.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2">
                <span>{payment.name} · {rupee(payment.amount)}</span>
                <button type="button" onClick={() => onVerify(payment)} className="rounded-lg bg-[#1d321b] px-2 py-1 text-xs text-white">Verify</button>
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
  expiredText,
  onText,
  onExpiredText,
  onSend,
}: {
  members: Member[];
  text: string;
  expiredText: string;
  onText: (value: string) => void;
  onExpiredText: (value: string) => void;
  onSend: (member: Member) => void;
}) {
  const [templateTab, setTemplateTab] = useState<"expiring" | "expired">("expiring");
  const isExpiredTab = templateTab === "expired";
  const currentValue = isExpiredTab ? expiredText : text;
  const defaultValue = isExpiredTab ? DEFAULT_WA_EXPIRED_TEMPLATE : DEFAULT_WA_TEMPLATE;
  const setCurrentValue = isExpiredTab ? onExpiredText : onText;

  return (
    <section className="rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4">
      <h2 className="text-lg font-semibold">WhatsApp Reminders</h2>
      <p className="mt-1 text-sm text-slate-500">
        Reminders are prepared for library number <b>93413 77075</b>. Expired students automatically receive the <b>Expired</b> message, and active/expiring students receive the <b>Expiring Soon</b> message.
      </p>
      <div
        role="group"
        aria-label="WhatsApp template type"
        className="mt-3 inline-flex rounded-xl border border-[#dcd3c4] bg-[#faf7f1] p-1"
      >
        <button
          type="button"
          onClick={() => setTemplateTab("expiring")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            !isExpiredTab ? "bg-[#1d321b] text-[#fffdf8] shadow-xs" : "text-[#474037] hover:text-[#14120e]"
          }`}
        >
          Expiring Soon
        </button>
        <button
          type="button"
          onClick={() => setTemplateTab("expired")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            isExpiredTab ? "bg-[#b93848] text-[#fffdf8] shadow-xs" : "text-[#474037] hover:text-[#14120e]"
          }`}
        >
          Expired
        </button>
      </div>
      <textarea
        value={currentValue}
        onChange={(event) => setCurrentValue(event.target.value)}
        className="mt-3 w-full rounded-xl border border-[#dcd3c4] bg-[#faf7f1] px-3.5 py-2.5 text-sm leading-relaxed text-[#14120e] focus:border-[#2a4427] focus:bg-white focus:outline-none"
        rows={6}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6b6257]">
        <span>Tip: <b>[Expiry Date]</b> (ya <b>{"{date}"}</b>), <b>{"{name}"}</b>, aur <b>{"{seat}"}</b> send karne par student ke hisab se apne-aap bhar jayenge.</span>
        {currentValue !== defaultValue ? (
          <button
            type="button"
            onClick={() => setCurrentValue(defaultValue)}
            className="rounded-lg border border-[#dcd3c4] bg-[#faf7f1] px-2.5 py-1 font-semibold text-[#1c1915] hover:bg-[#f0e9dc]"
          >
            Reset Template
          </button>
        ) : null}
      </div>
      <ul className="mt-3 space-y-2 text-sm">
        {members.length === 0 ? <li className="text-slate-500">Add members first to send WhatsApp reminders.</li> : null}
        {members.map((member) => {
          const left = daysLeft(member.expiry);
          const expired = left <= 0;
          const tag = expired ? "Expired" : left <= 3 ? `${left} ${left === 1 ? "day" : "days"} left` : "Active";
          return (
            <li key={member.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2">
              <span className="min-w-0">
                <span className="block font-medium">{member.name}</span>
                <span className="text-slate-500">
                  {member.phone} · {pretty(member.expiry)} ·{" "}
                  <span className={expired ? "font-semibold text-[#a12f3d]" : left <= 3 ? "font-semibold text-[#85611f]" : ""}>
                    {tag}
                  </span>
                </span>
              </span>
              <button
                type="button"
                onClick={() => onSend(member)}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium text-white ${
                  expired ? "bg-[#b93848] hover:bg-[#9f2c3a]" : "bg-[#1d321b] hover:bg-[#2a4427]"
                }`}
              >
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
        <h2 className="text-lg font-semibold">Monthly Admissions</h2>
        <p className="mt-1 text-sm text-slate-500">All students who joined in the selected month are automatically included in the PDF and Excel exports.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="rounded-xl border border-[#e4ddd2] px-3 py-2" />
          <button type="button" onClick={() => downloadAdmissions(members, month)} className="rounded-xl bg-[#1d321b] px-4 py-2 text-sm font-semibold text-[#f6f3ec] hover:bg-[#2a4427]">
            Download PDF
          </button>
          <button type="button" onClick={() => downloadAdmissionsExcel(members, month)} className="rounded-xl border border-[#dfd7ca] bg-[#faf7f1] px-4 py-2 text-sm font-medium text-[#1c1915] hover:bg-[#f0e9dc]">
            Export Excel
          </button>
        </div>
        <p className="mt-4 text-3xl font-bold tabular-nums">{joined.length}</p>
        <p className="text-sm text-slate-500">{label}</p>
        <ul className="mt-3 space-y-2 text-sm">
          {joined.length === 0 ? <li className="text-slate-500">No new admissions in this month.</li> : null}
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
        <Stat label="Morning fill" value={`${seats.Morning}/${SEATS}`} hint="6:00 am – 11:00 am" tone="bg-white" />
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
        Deleted items stay here for 30 days before permanent removal. Restore any record before then.
      </p>
      {items.length === 0 ? <p className="mt-4 text-sm text-slate-500">Recycle Bin is empty.</p> : null}
      <ul className="mt-4 space-y-2 text-sm">
        {items.map((item) => {
          const name = item.kind === "member" ? item.member?.name : item.payment?.name;
          const detail = item.kind === "member" && item.member ? placeText(item.member) : item.kind === "payment" ? rupee(item.payment?.amount ?? 0) : "";
          return (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2">
              <span>
                <span className="block font-medium">{name}</span>
                <span className="text-slate-500 tabular-nums">
                  {item.kind === "member" ? "Member" : "Payment"} · {detail} · deleted {pretty(item.deletedOn)} · removes {pretty(addMonth(item.deletedOn))}
                </span>
              </span>
              <span className="flex gap-1.5">
                <button type="button" onClick={() => onRestore(item)} className="rounded-lg bg-[#1d321b] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2a4427]">
                  Restore
                </button>
                <button type="button" onClick={() => onPurge(item)} className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700">
                  Delete Forever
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
    <div className="fixed inset-0 z-50 grid place-items-end bg-[#1d321b]/45 p-3 sm:place-items-center" onClick={onClose}>
      <article className="w-full max-w-sm rounded-2xl bg-[#fffdf8] p-5 text-[#1a1814] shadow-xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center gap-3">
          <img src="/namrata-icon.png" alt="Namrata Library" className="size-11 shrink-0 rounded-xl object-cover ring-1 ring-[#c4a35a]/40" />
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#8a6624]">NAMRATA STUDY LIBRARY</p>
            <h2 className="text-xl leading-tight font-bold">Fee Receipt</h2>
            <p className="text-xs text-[#6b6256] tabular-nums">{slip.no} · Jamui</p>
          </div>
        </div>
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
          <button type="button" onClick={send} className="rounded-xl bg-[#1d321b] py-2 text-xs font-semibold text-[#f6f3ec] hover:bg-[#2a4427]">WhatsApp</button>
          <button type="button" onClick={() => downloadSlip(slip)} className="rounded-xl border border-[#dfd7ca] bg-[#faf7f1] py-2 text-xs font-medium text-[#1c1915] hover:bg-[#f0e9dc]">PDF</button>
          <button type="button" onClick={onClose} className="rounded-xl border border-[#e4ddd2] py-2 text-xs font-medium text-[#5c5449] hover:bg-[#f6f2ea]">Close</button>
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
      setAdminErr("Please enter an Admin ID.");
      return;
    }
    if (newAdminPass.length < 6) {
      setAdminErr("Password must be at least 6 characters long.");
      return;
    }
    setAdminBusy(true);
    setAdminErr("");
    setAdminMsg("");
    try {
      const created = await createOrAuthorizeAdminId(id, newAdminPass);
      await onRefreshAdmins();
      const label = formatAdminIdLabel(created.email);
      setAdminMsg(`Admin ID "${label}" is now active. You can sign in using this ID and password.`);
      onNotify(`Admin ID ${label} activated`);
      setNewAdminId("");
      setNewAdminPass("");
    } catch (err) {
      setAdminErr(err instanceof Error ? err.message : "Could not activate Admin ID.");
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
      onNotify(`${formatAdminIdLabel(email)} removed`);
    } catch (err) {
      setAdminErr(err instanceof Error ? err.message : "Remove failed");
    } finally {
      setAdminBusy(false);
    }
  }

  async function handleChangeOwnPassword(event: FormEvent) {
    event.preventDefault();
    if (myNewPass.length < 6) {
      setAdminErr("New password must be at least 6 characters long.");
      return;
    }
    setAdminBusy(true);
    setAdminErr("");
    setAdminMsg("");
    try {
      await updatePassword(currentUser, myNewPass);
      setMyNewPass("");
      setAdminMsg("Your password has been updated.");
      onNotify("Password updated");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Password update failed";
      if (msg.includes("auth/requires-recent-login")) {
        setAdminErr("For security, please sign out and sign back in before changing your password.");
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
              placeholder="Minimum 6 characters"
              className={field}
            />
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={adminBusy}
              className="w-full rounded-xl bg-[#14332a] px-4 py-2.5 text-sm font-medium text-[#fffdf8] disabled:opacity-60"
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
              New password for {formatAdminIdLabel(currentUser.email)}
              <input
                type="password"
                value={myNewPass}
                onChange={(event) => setMyNewPass(event.target.value)}
                placeholder="Enter new password"
                className={field}
              />
            </label>
            <button
              type="submit"
              disabled={adminBusy}
              className="rounded-xl border border-[#14332a] px-4 py-2.5 text-sm font-medium text-[#14332a] disabled:opacity-60"
            >
              Update Password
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
          <div className="mt-3 border-t border-[#e8e1d5] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-700">Live Website Notice Banner</span>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1d321b]">
                <input
                  type="checkbox"
                  checked={Boolean(form.noticeActive)}
                  onChange={(event) => setForm({ ...form, noticeActive: event.target.checked })}
                  className="size-4 accent-[#1d321b]"
                />
                {form.noticeActive ? "Visible on Homepage" : "Hidden"}
              </label>
            </div>
            <input
              maxLength={220}
              value={form.noticeText ?? ""}
              onChange={(event) => setForm({ ...form, noticeText: event.target.value })}
              placeholder="Holiday, Sunday test, ya new batch notice likhein..."
              className={`mt-1.5 ${field}`}
            />
          </div>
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
        <button type="submit" className="rounded-xl bg-[#1d321b] px-4 py-3 text-[#f6f3ec]">Save settings</button>
      </form>
    </div>
  );
}
