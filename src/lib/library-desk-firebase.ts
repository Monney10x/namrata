import { deleteApp, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentSnapshot,
  type QuerySnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db, firebaseConfig, handleFirestoreError, OperationType } from "@/lib/firebase";

export type Shift = "Morning" | "Afternoon" | "Evening" | "Night";

export type Hold = { shift: Shift; seat: number };

export type Member = {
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

export type Payment = {
  id: number;
  name: string;
  phone: string;
  amount: number;
  mode: "Cash" | "UPI";
  date: string;
  status: "Confirmed" | "Pending";
};

export type Notice = { id: number; text: string; at: string };

export type Trash = {
  id: number;
  kind: "member" | "payment";
  deletedOn: string;
  member?: Member;
  payment?: Payment;
};

export type Attendance = {
  id: number;
  memberId: number;
  date: string;
  status: "Present" | "Absent";
  at: string;
};

export type DeskConfig = {
  at: number;
  phone: string;
  place: string;
  noticeText?: string;
  noticeActive?: boolean;
  shifts: { id: Shift; label: string; time: string }[];
  plans: { id: string; label: string; time: string; shifts: Shift[] }[];
};

export type DeskData = {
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

const DESK_COLLECTION = "library_admin";
const DESK_ID = "desk";
const PUBLIC_COLLECTION = "library_public";
const PUBLIC_DOC_ID = "info";
const BOOTSTRAPPED_ADMIN_EMAIL = "monney10x@gmail.com";
export const ADMIN_ID_DOMAIN = "namrata-library.admin";

export function resolveAdminLoginEmail(input: string): string {
  const clean = input.trim().toLowerCase();
  if (!clean) return "";
  return clean.includes("@") ? clean : `${clean}@${ADMIN_ID_DOMAIN}`;
}

export function formatAdminIdLabel(email?: string | null): string {
  if (!email) return "";
  const suffix = `@${ADMIN_ID_DOMAIN}`;
  return email.toLowerCase().endsWith(suffix) ? email.slice(0, -suffix.length) : email;
}

const VALID_SHIFTS: Shift[] = ["Morning", "Afternoon", "Evening", "Night"];
const DEFAULT_PHONE = "9341377075";
const DEFAULT_PLACE = "Near MBS Mall, Jhajha Bus Stand, Jamui, Bihar";

const DEFAULT_SHIFTS: { id: Shift; label: string; time: string }[] = [
  { id: "Morning", label: "Morning shift", time: "6:00 am – 11:00 am" },
  { id: "Afternoon", label: "Afternoon shift", time: "11:00 am – 4:00 pm" },
  { id: "Evening", label: "Evening shift", time: "4:00 pm – 9:00 pm" },
  { id: "Night", label: "Night shift", time: "9:00 pm – 6:00 am" },
];

const DEFAULT_PLANS: { id: string; label: string; time: string; shifts: Shift[] }[] = [
  { id: "Morning", label: "Morning shift", time: "6:00 am – 11:00 am", shifts: ["Morning"] },
  { id: "Afternoon", label: "Afternoon shift", time: "11:00 am – 4:00 pm", shifts: ["Afternoon"] },
  { id: "Evening", label: "Evening shift", time: "4:00 pm – 9:00 pm", shifts: ["Evening"] },
  { id: "12", label: "10 hour shift", time: "6:00 am – 4:00 pm", shifts: ["Morning", "Afternoon"] },
  { id: "15", label: "15 hour shift", time: "6:00 am – 9:00 pm", shifts: ["Morning", "Afternoon", "Evening"] },
  { id: "All", label: "All shift", time: "24 hours", shifts: ["Morning", "Afternoon", "Evening", "Night"] },
];

function sanitizePhone10(value?: string): string {
  const digits = String(value ?? "").replace(/\D/g, "").slice(-10);
  return /^[0-9]{10}$/.test(digits) ? digits : DEFAULT_PHONE;
}

function sanitizePlace(value?: string): string {
  const trimmed = String(value ?? "").trim();
  if (trimmed.length < 2) return DEFAULT_PLACE;
  return trimmed.slice(0, 240);
}

function sanitizeDate(value?: string, fallback = "2026-01-01"): string {
  const v = String(value ?? "").trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : fallback;
}

function sanitizeOptionalDate(value?: string): string {
  const v = String(value ?? "").trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
}

function sanitizeShift(value?: string): Shift {
  return VALID_SHIFTS.includes(value as Shift) ? (value as Shift) : "Morning";
}

function sanitizeHolds(member: Member): Hold[] {
  const raw = Array.isArray(member.holds) ? member.holds : [];
  const clean = raw
    .filter((h) => VALID_SHIFTS.includes(h.shift) && Number(h.seat) >= 1 && Number(h.seat) <= 100)
    .slice(0, 4)
    .map((h) => ({ shift: h.shift, seat: Math.round(Number(h.seat)) }));
  if (clean.length > 0) return clean;
  const seatNum = Math.min(100, Math.max(1, Math.round(Number(member.seat) || 1)));
  return [{ shift: sanitizeShift(member.shift), seat: seatNum }];
}

function cleanMemberPayload(member: Member) {
  const holds = sanitizeHolds(member);
  const base: Record<string, unknown> = {
    id: Math.max(1, Math.round(Number(member.id) || Date.now())),
    name: String(member.name || "Member").trim().slice(0, 120) || "Member",
    phone: String(member.phone || "0000000000").trim().slice(0, 15).padEnd(10, "0"),
    seat: holds[0].seat,
    shift: holds[0].shift,
    holds,
    expiry: sanitizeDate(member.expiry),
  };
  if (member.joined !== undefined) base.joined = sanitizeOptionalDate(member.joined);
  if (member.address !== undefined) base.address = String(member.address).trim().slice(0, 240);
  if (member.idProof !== undefined) base.idProof = String(member.idProof).trim().slice(0, 60);
  if (member.idNumber !== undefined) base.idNumber = String(member.idNumber).trim().slice(0, 60);
  if (member.renewals !== undefined) base.renewals = Math.min(999, Math.max(0, Math.round(Number(member.renewals) || 0)));
  return base;
}

function cleanPaymentPayload(payment: Payment) {
  return {
    id: Math.max(1, Math.round(Number(payment.id) || Date.now())),
    name: String(payment.name || "Payment").trim().slice(0, 120) || "Payment",
    phone: String(payment.phone ?? "").trim().slice(0, 15),
    amount: Math.max(0, Number(payment.amount) || 0),
    mode: payment.mode === "UPI" ? "UPI" : "Cash",
    date: sanitizeDate(payment.date),
    status: payment.status === "Pending" ? "Pending" : "Confirmed",
  };
}

function cleanNoticePayload(notice: Notice) {
  return {
    id: Math.max(1, Math.round(Number(notice.id) || Date.now())),
    text: String(notice.text || "Notice").trim().slice(0, 500) || "Notice",
    at: String(notice.at || new Date().toISOString()).trim().slice(0, 64) || new Date().toISOString(),
  };
}

function cleanAttendancePayload(row: Attendance) {
  return {
    id: Math.max(1, Math.round(Number(row.id) || Date.now())),
    memberId: Math.max(1, Math.round(Number(row.memberId) || 1)),
    date: sanitizeDate(row.date),
    status: row.status === "Absent" ? "Absent" : "Present",
    at: String(row.at || new Date().toISOString()).trim().slice(0, 64) || new Date().toISOString(),
  };
}

function cleanTrashPayload(item: Trash) {
  const payload: Record<string, unknown> = {
    id: Math.max(1, Math.round(Number(item.id) || Date.now())),
    kind: item.kind === "payment" ? "payment" : "member",
    deletedOn: sanitizeDate(item.deletedOn),
  };
  if (item.member) {
    const {
      id,
      name,
      phone,
      seat,
      shift,
      holds,
      expiry,
      joined,
      address,
      idProof,
      idNumber,
      renewals,
    } = cleanMemberPayload(item.member) as Member;
    payload.member = {
      id,
      name,
      phone,
      seat,
      shift,
      holds,
      expiry,
      ...(joined !== undefined ? { joined } : {}),
      ...(address !== undefined ? { address } : {}),
      ...(idProof !== undefined ? { idProof } : {}),
      ...(idNumber !== undefined ? { idNumber } : {}),
      ...(renewals !== undefined ? { renewals } : {}),
    };
  }
  if (item.payment) {
    payload.payment = cleanPaymentPayload(item.payment);
  }
  return payload;
}

function cleanSummaryPayload(data: DeskData) {
  const cfg = data.config;
  const shifts = (cfg?.shifts?.length ? cfg.shifts : DEFAULT_SHIFTS).slice(0, 4).map((s) => ({
    id: sanitizeShift(s.id),
    label: String(s.label || `${s.id} shift`).trim().slice(0, 60),
    time: String(s.time || "").trim().slice(0, 60),
  }));
  const plans = (cfg?.plans?.length ? cfg.plans : DEFAULT_PLANS).slice(0, 6).map((p) => ({
    id: String(p.id).trim().slice(0, 32),
    label: String(p.label || p.id).trim().slice(0, 60),
    time: String(p.time || "").trim().slice(0, 60),
    shifts: (p.shifts ?? ["Morning"]).filter((s): s is Shift => VALID_SHIFTS.includes(s)).slice(0, 4),
  }));
  return {
    version: 2,
    phone: sanitizePhone10(cfg?.phone),
    place: sanitizePlace(cfg?.place),
    noticeText: String(cfg?.noticeText ?? "").trim().slice(0, 220),
    noticeActive: Boolean(cfg?.noticeActive),
    configAt: Math.max(0, Number(cfg?.at ?? 0)),
    shifts,
    plans,
    seats: {
      Morning: Math.max(0, Number(data.seats?.Morning ?? 0)),
      Afternoon: Math.max(0, Number(data.seats?.Afternoon ?? 0)),
      Evening: Math.max(0, Number(data.seats?.Evening ?? 0)),
      Night: Math.max(0, Number(data.seats?.Night ?? 0)),
    },
    cashTotal: Math.max(0, Number(data.cashTotal ?? 0)),
    cashCount: Math.max(0, Number(data.cashCount ?? 0)),
    upiTotal: Math.max(0, Number(data.upiTotal ?? 0)),
    upiCount: Math.max(0, Number(data.upiCount ?? 0)),
  };
}

export type PublicLibraryInfo = {
  phone?: string;
  place?: string;
  noticeText?: string;
  noticeActive?: boolean;
};

export async function readPublicLibraryInfo(): Promise<PublicLibraryInfo | null> {
  try {
    const snap = await getDoc(doc(db, PUBLIC_COLLECTION, PUBLIC_DOC_ID));
    if (!snap.exists()) return null;
    const raw = snap.data() as {
      phone?: string;
      place?: string;
      noticeText?: string;
      noticeActive?: boolean;
    };
    return {
      phone: typeof raw.phone === "string" ? raw.phone : undefined,
      place: typeof raw.place === "string" ? raw.place : undefined,
      noticeText: typeof raw.noticeText === "string" ? raw.noticeText : undefined,
      noticeActive: typeof raw.noticeActive === "boolean" ? raw.noticeActive : undefined,
    };
  } catch {
    return null;
  }
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, "admins", user.uid));
    return snap.exists() && snap.data()?.role === "admin";
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export type AdminUserEntry = {
  uid: string;
  email: string;
  role: string;
};

export async function listAdminUsers(): Promise<AdminUserEntry[]> {
  try {
    const snap = await getDocs(query(collection(db, "admins"), limit(20)));
    return snap.docs.map((item) => {
      const raw = item.data() as { email?: string; role?: string };
      return {
        uid: item.id,
        email: String(raw.email ?? ""),
        role: String(raw.role ?? "admin"),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "admins");
  }
}

export async function createOrAuthorizeAdminId(
  idOrEmail: string,
  password: string,
): Promise<{ uid: string; email: string }> {
  const email = resolveAdminLoginEmail(idOrEmail);
  if (!email || email.length < 3 || email.length > 254) {
    throw new Error("Sahi Admin ID ya Email likhein.");
  }
  if (password.length < 6) {
    throw new Error("Password kam se kam 6 characters ka hona chahiye.");
  }

  const helperApp = initializeApp(firebaseConfig, `admin-helper-${Date.now()}`);
  const helperAuth = getAuth(helperApp);
  let uid = "";

  try {
    try {
      const cred = await createUserWithEmailAndPassword(helperAuth, email, password);
      uid = cred.user.uid;
    } catch (createErr) {
      const msg = createErr instanceof Error ? createErr.message : String(createErr);
      if (msg.includes("auth/email-already-in-use")) {
        try {
          const existingCred = await signInWithEmailAndPassword(helperAuth, email, password);
          uid = existingCred.user.uid;
        } catch {
          throw new Error(
            "Yeh Admin ID pehle se exist karti hai par password match nahi hua. Sahi password daalein ya Firebase Console se reset karein.",
          );
        }
      } else {
        throw createErr;
      }
    }
  } finally {
    await firebaseSignOut(helperAuth).catch(() => {});
    await deleteApp(helperApp).catch(() => {});
  }

  const adminRef = doc(db, "admins", uid);
  const path = `admins/${uid}`;
  try {
    const existing = await getDoc(adminRef);
    if (existing.exists()) {
      await updateDoc(adminRef, { email, role: "admin" });
    } else {
      await setDoc(adminRef, {
        email,
        role: "admin",
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return { uid, email };
}

export async function removeAdminUser(uid: string): Promise<void> {
  if (auth.currentUser?.uid === uid) {
    throw new Error("Aap apna khud ka active admin access remove nahi kar sakte.");
  }
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, "admins", uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function stripTimestamps<T extends Record<string, unknown>>(raw: T): Omit<T, "createdAt" | "updatedAt"> {
  const rest = { ...raw };
  delete rest.createdAt;
  delete rest.updatedAt;
  return rest;
}

export async function readDeskFromFirestore(): Promise<{ data: DeskData | null; exists: boolean }> {
  const deskPath = `${DESK_COLLECTION}/${DESK_ID}`;
  let deskSnap: DocumentSnapshot;
  try {
    deskSnap = await getDoc(doc(db, DESK_COLLECTION, DESK_ID));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, deskPath);
  }
  if (!deskSnap.exists()) return { data: null, exists: false };

  const summary = deskSnap.data() as Record<string, unknown>;
  const fetchSub = async (sub: string, max: number): Promise<QuerySnapshot> => {
    const subPath = `${deskPath}/${sub}`;
    try {
      return await getDocs(query(collection(db, deskPath, sub), limit(max)));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, subPath);
    }
  };

  const [membersSnap, paymentsSnap, noticesSnap, attendanceSnap, trashSnap, formerSnap] =
    await Promise.all([
      fetchSub("members", 1000),
      fetchSub("payments", 2000),
      fetchSub("notices", 200),
      fetchSub("attendance", 4000),
      fetchSub("trash", 500),
      fetchSub("former", 1000),
    ]);

  const data: DeskData = {
    version: 2,
    members: membersSnap.docs.map((d) => stripTimestamps(d.data()) as unknown as Member),
    payments: paymentsSnap.docs.map((d) => stripTimestamps(d.data()) as unknown as Payment),
    notices: noticesSnap.docs.map((d) => stripTimestamps(d.data()) as unknown as Notice),
    attendance: attendanceSnap.docs.map((d) => stripTimestamps(d.data()) as unknown as Attendance),
    trash: trashSnap.docs.map((d) => stripTimestamps(d.data()) as unknown as Trash),
    former: formerSnap.docs.map((d) => stripTimestamps(d.data()) as unknown as Member),
    cashTotal: Number(summary.cashTotal ?? 0),
    cashCount: Number(summary.cashCount ?? 0),
    upiTotal: Number(summary.upiTotal ?? 0),
    upiCount: Number(summary.upiCount ?? 0),
    seats: (summary.seats as DeskData["seats"]) ?? { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 },
    config: {
      at: Number(summary.configAt ?? 0),
      phone: String(summary.phone ?? DEFAULT_PHONE),
      place: String(summary.place ?? DEFAULT_PLACE),
      noticeText: typeof summary.noticeText === "string" ? summary.noticeText : "",
      noticeActive: typeof summary.noticeActive === "boolean" ? summary.noticeActive : false,
      shifts: (summary.shifts as DeskConfig["shifts"]) ?? DEFAULT_SHIFTS,
      plans: (summary.plans as DeskConfig["plans"]) ?? DEFAULT_PLANS,
    },
  };
  return { data, exists: true };
}

export function subscribeDeskFromFirestore(
  onUpdate: (data: DeskData) => void,
): Unsubscribe {
  const deskPath = `${DESK_COLLECTION}/${DESK_ID}`;
  let current: DeskData | null = null;
  const loaded = {
    desk: false,
    members: false,
    payments: false,
    notices: false,
    attendance: false,
    trash: false,
    former: false,
  };

  const emitIfReady = () => {
    if (
      current &&
      loaded.desk &&
      loaded.members &&
      loaded.payments &&
      loaded.notices &&
      loaded.attendance &&
      loaded.trash &&
      loaded.former
    ) {
      onUpdate({ ...current });
    }
  };

  const ensureCurrent = (): DeskData => {
    if (!current) {
      current = {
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
    return current;
  };

  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, DESK_COLLECTION, DESK_ID),
      (snap) => {
        if (snap.exists()) {
          const summary = snap.data() as Record<string, unknown>;
          const target = ensureCurrent();
          target.cashTotal = Number(summary.cashTotal ?? 0);
          target.cashCount = Number(summary.cashCount ?? 0);
          target.upiTotal = Number(summary.upiTotal ?? 0);
          target.upiCount = Number(summary.upiCount ?? 0);
          target.seats = (summary.seats as DeskData["seats"]) ?? {
            Morning: 0,
            Afternoon: 0,
            Evening: 0,
            Night: 0,
          };
          target.config = {
            at: Number(summary.configAt ?? 0),
            phone: String(summary.phone ?? DEFAULT_PHONE),
            place: String(summary.place ?? DEFAULT_PLACE),
            noticeText: typeof summary.noticeText === "string" ? summary.noticeText : "",
            noticeActive: typeof summary.noticeActive === "boolean" ? summary.noticeActive : false,
            shifts: (summary.shifts as DeskConfig["shifts"]) ?? DEFAULT_SHIFTS,
            plans: (summary.plans as DeskConfig["plans"]) ?? DEFAULT_PLANS,
          };
          loaded.desk = true;
          emitIfReady();
        }
      },
      (error) => {
        if (!auth.currentUser) return;
        handleFirestoreError(error, OperationType.GET, deskPath);
      },
    ),
  );

  const subConfigs: {
    name: "members" | "payments" | "notices" | "attendance" | "trash" | "former";
    max: number;
  }[] = [
    { name: "members", max: 1000 },
    { name: "payments", max: 2000 },
    { name: "notices", max: 200 },
    { name: "attendance", max: 4000 },
    { name: "trash", max: 500 },
    { name: "former", max: 1000 },
  ];

  for (const sub of subConfigs) {
    const subPath = `${deskPath}/${sub.name}`;
    unsubs.push(
      onSnapshot(
        query(collection(db, deskPath, sub.name), limit(sub.max)),
        (snap) => {
          const target = ensureCurrent();
          (target[sub.name] as unknown[]) = snap.docs.map((d) => stripTimestamps(d.data()));
          loaded[sub.name] = true;
          emitIfReady();
        },
        (error) => {
          if (!auth.currentUser) return;
          handleFirestoreError(error, OperationType.LIST, subPath);
        },
      ),
    );
  }

  return () => {
    for (const unsub of unsubs) unsub();
  };
}

type BatchOp = (batch: ReturnType<typeof writeBatch>) => void;

async function commitBatchedOps(ops: BatchOp[], path: string) {
  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      for (const op of ops.slice(i, i + CHUNK_SIZE)) op(batch);
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveDeskToFirestore(
  prev: DeskData | null,
  next: DeskData,
  uid: string,
  deskExistsOnServer: boolean,
): Promise<void> {
  const deskPath = `${DESK_COLLECTION}/${DESK_ID}`;
  const deskRef = doc(db, DESK_COLLECTION, DESK_ID);
  const publicRef = doc(db, PUBLIC_COLLECTION, PUBLIC_DOC_ID);
  const ops: BatchOp[] = [];

  const nextSummary = cleanSummaryPayload(next);
  const prevSummary = prev ? cleanSummaryPayload(prev) : null;

  if (!deskExistsOnServer) {
    ops.push((batch) =>
      batch.set(deskRef, {
        ...nextSummary,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    ops.push((batch) =>
      batch.set(publicRef, {
        phone: nextSummary.phone,
        place: nextSummary.place,
        noticeText: nextSummary.noticeText,
        noticeActive: nextSummary.noticeActive,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      }),
    );
  } else {
    if (!prevSummary || JSON.stringify(prevSummary) !== JSON.stringify(nextSummary)) {
      ops.push((batch) =>
        batch.update(deskRef, {
          ...nextSummary,
          updatedAt: serverTimestamp(),
        }),
      );
    }
    if (
      !prevSummary ||
      prevSummary.phone !== nextSummary.phone ||
      prevSummary.place !== nextSummary.place ||
      prevSummary.noticeText !== nextSummary.noticeText ||
      prevSummary.noticeActive !== nextSummary.noticeActive
    ) {
      ops.push((batch) =>
        batch.set(publicRef, {
          phone: nextSummary.phone,
          place: nextSummary.place,
          noticeText: nextSummary.noticeText,
          noticeActive: nextSummary.noticeActive,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        }),
      );
    }
  }

  function diffCollection<T extends { id: number }>(
    subName: string,
    prevRows: T[],
    nextRows: T[],
    cleanFn: (item: T) => Record<string, unknown>,
  ) {
    const prevMap = new Map<number, Record<string, unknown>>();
    for (const item of prevRows) prevMap.set(item.id, cleanFn(item));
    const nextMap = new Map<number, Record<string, unknown>>();
    for (const item of nextRows) nextMap.set(item.id, cleanFn(item));

    for (const [id, cleanNext] of nextMap) {
      const ref = doc(db, deskPath, subName, String(id));
      const cleanPrev = prevMap.get(id);
      if (!cleanPrev) {
        ops.push((batch) =>
          batch.set(ref, {
            ...cleanNext,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
        );
      } else if (JSON.stringify(cleanPrev) !== JSON.stringify(cleanNext)) {
        const updateFields = { ...cleanNext };
        delete updateFields.id;
        ops.push((batch) =>
          batch.update(ref, {
            ...updateFields,
            updatedAt: serverTimestamp(),
          }),
        );
      }
    }

    for (const id of prevMap.keys()) {
      if (!nextMap.has(id)) {
        const ref = doc(db, deskPath, subName, String(id));
        ops.push((batch) => batch.delete(ref));
      }
    }
  }

  diffCollection("members", prev?.members ?? [], next.members, cleanMemberPayload);
  diffCollection("payments", prev?.payments ?? [], next.payments, cleanPaymentPayload);
  diffCollection("notices", prev?.notices ?? [], next.notices, cleanNoticePayload);
  diffCollection("attendance", prev?.attendance ?? [], next.attendance, cleanAttendancePayload);
  diffCollection("trash", prev?.trash ?? [], next.trash, cleanTrashPayload);
  diffCollection("former", prev?.former ?? [], next.former ?? [], cleanMemberPayload);

  if (ops.length === 0) return;
  await commitBatchedOps(ops, deskPath);
}
