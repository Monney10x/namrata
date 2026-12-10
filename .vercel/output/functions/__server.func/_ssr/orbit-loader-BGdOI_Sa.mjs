import { o as __toESM } from "../_runtime.mjs";
import { Ht as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as deleteApp, c as initializeApp, o as getApp, s as getApps } from "../_libs/@firebase/app+[...].mjs";
import { c as signInWithEmailAndPassword, d as signOut, n as createUserWithEmailAndPassword, r as getAuth, t as GoogleAuthProvider } from "../_libs/firebase__auth.mjs";
import "../_libs/firebase.mjs";
import { a as onSnapshot, c as updateDoc, d as doc, f as getFirestore, i as limit, l as writeBatch, m as serverTimestamp, n as getDoc, o as query, p as initializeFirestore, r as getDocs, s as setDoc, t as deleteDoc, u as collection } from "../_libs/@firebase/firestore+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/orbit-loader-BGdOI_Sa.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var firebase_applet_config_default = {
	projectId: "gen-lang-client-0040244411",
	appId: "1:204795191888:web:464c9f4bc9cecb8ae0a755",
	apiKey: "AIzaSyDR7XPX2Ey7d5614XelU58m3dniPobzr0Y",
	authDomain: "gen-lang-client-0040244411.firebaseapp.com",
	firestoreDatabaseId: "ai-studio-namrata-2ede1b43-5496-4273-8d78-c026d5a7e5b2",
	storageBucket: "gen-lang-client-0040244411.firebasestorage.app",
	messagingSenderId: "204795191888",
	measurementId: "",
	oAuthClientId: "204795191888-9b98k3hnc2jnt970s64c2as54drs69fe.apps.googleusercontent.com",
	recaptchaSiteKey: ""
};
var app = getApps().length > 0 ? getApp() : initializeApp(firebase_applet_config_default);
var db;
try {
	db = initializeFirestore(app, { experimentalForceLongPolling: true }, firebase_applet_config_default.firestoreDatabaseId);
} catch {
	db = getFirestore(app, firebase_applet_config_default.firestoreDatabaseId);
}
var auth = getAuth(app);
var googleAuthProvider = new GoogleAuthProvider();
var OperationType = /* @__PURE__ */ function(OperationType) {
	OperationType["CREATE"] = "create";
	OperationType["UPDATE"] = "update";
	OperationType["DELETE"] = "delete";
	OperationType["LIST"] = "list";
	OperationType["GET"] = "get";
	OperationType["WRITE"] = "write";
	return OperationType;
}({});
function handleFirestoreError(error, operationType, path) {
	const errInfo = {
		error: error instanceof Error ? error.message : String(error),
		authInfo: {
			userId: auth.currentUser?.uid,
			email: auth.currentUser?.email,
			emailVerified: auth.currentUser?.emailVerified,
			isAnonymous: auth.currentUser?.isAnonymous,
			tenantId: auth.currentUser?.tenantId,
			providerInfo: auth.currentUser?.providerData?.map((provider) => ({
				providerId: provider.providerId,
				email: provider.email
			})) || []
		},
		operationType,
		path
	};
	console.error("Firestore Error: ", JSON.stringify(errInfo));
	throw new Error(JSON.stringify(errInfo));
}
var DESK_COLLECTION = "library_admin";
var DESK_ID = "desk";
var PUBLIC_COLLECTION = "library_public";
var PUBLIC_DOC_ID = "info";
var BOOTSTRAPPED_ADMIN_EMAIL = "monney10x@gmail.com";
var ADMIN_ID_DOMAIN = "namrata-library.admin";
function resolveAdminLoginEmail(input) {
	const clean = input.trim().toLowerCase();
	if (!clean) return "";
	return clean.includes("@") ? clean : `${clean}@${ADMIN_ID_DOMAIN}`;
}
function formatAdminIdLabel(email) {
	if (!email) return "";
	const suffix = `@${ADMIN_ID_DOMAIN}`;
	return email.toLowerCase().endsWith(suffix) ? email.slice(0, -suffix.length) : email;
}
var VALID_SHIFTS = [
	"Morning",
	"Afternoon",
	"Evening",
	"Night"
];
var DEFAULT_PHONE = "9341377075";
var DEFAULT_PLACE = "Near MBS Mall, Jhajha Bus Stand, Jamui, Bihar";
var DEFAULT_SHIFTS = [
	{
		id: "Morning",
		label: "Morning shift",
		time: "6:00 am – 11:00 am"
	},
	{
		id: "Afternoon",
		label: "Afternoon shift",
		time: "11:00 am – 4:00 pm"
	},
	{
		id: "Evening",
		label: "Evening shift",
		time: "4:00 pm – 9:00 pm"
	},
	{
		id: "Night",
		label: "Night shift",
		time: "9:00 pm – 6:00 am"
	}
];
var DEFAULT_PLANS = [
	{
		id: "Morning",
		label: "Morning shift",
		time: "6:00 am – 11:00 am",
		shifts: ["Morning"]
	},
	{
		id: "Afternoon",
		label: "Afternoon shift",
		time: "11:00 am – 4:00 pm",
		shifts: ["Afternoon"]
	},
	{
		id: "Evening",
		label: "Evening shift",
		time: "4:00 pm – 9:00 pm",
		shifts: ["Evening"]
	},
	{
		id: "12",
		label: "10 hour shift",
		time: "6:00 am – 4:00 pm",
		shifts: ["Morning", "Afternoon"]
	},
	{
		id: "15",
		label: "15 hour shift",
		time: "6:00 am – 9:00 pm",
		shifts: [
			"Morning",
			"Afternoon",
			"Evening"
		]
	},
	{
		id: "All",
		label: "All shift",
		time: "24 hours",
		shifts: [
			"Morning",
			"Afternoon",
			"Evening",
			"Night"
		]
	}
];
function sanitizePhone10(value) {
	const digits = String(value ?? "").replace(/\D/g, "").slice(-10);
	return /^[0-9]{10}$/.test(digits) ? digits : DEFAULT_PHONE;
}
function sanitizePlace(value) {
	const trimmed = String(value ?? "").trim();
	if (trimmed.length < 2) return DEFAULT_PLACE;
	return trimmed.slice(0, 240);
}
function sanitizeDate(value, fallback = "2026-01-01") {
	const v = String(value ?? "").trim().slice(0, 10);
	return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : fallback;
}
function sanitizeOptionalDate(value) {
	const v = String(value ?? "").trim().slice(0, 10);
	return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
}
function sanitizeShift(value) {
	return VALID_SHIFTS.includes(value) ? value : "Morning";
}
function sanitizeHolds(member) {
	const clean = (Array.isArray(member.holds) ? member.holds : []).filter((h) => VALID_SHIFTS.includes(h.shift) && Number(h.seat) >= 1 && Number(h.seat) <= 100).slice(0, 4).map((h) => ({
		shift: h.shift,
		seat: Math.round(Number(h.seat))
	}));
	if (clean.length > 0) return clean;
	const seatNum = Math.min(100, Math.max(1, Math.round(Number(member.seat) || 1)));
	return [{
		shift: sanitizeShift(member.shift),
		seat: seatNum
	}];
}
function cleanMemberPayload(member) {
	const holds = sanitizeHolds(member);
	const base = {
		id: Math.max(1, Math.round(Number(member.id) || Date.now())),
		name: String(member.name || "Member").trim().slice(0, 120) || "Member",
		phone: String(member.phone || "0000000000").trim().slice(0, 15).padEnd(10, "0"),
		seat: holds[0].seat,
		shift: holds[0].shift,
		holds,
		expiry: sanitizeDate(member.expiry)
	};
	if (member.joined !== void 0) base.joined = sanitizeOptionalDate(member.joined);
	if (member.address !== void 0) base.address = String(member.address).trim().slice(0, 240);
	if (member.idProof !== void 0) base.idProof = String(member.idProof).trim().slice(0, 60);
	if (member.idNumber !== void 0) base.idNumber = String(member.idNumber).trim().slice(0, 60);
	if (member.renewals !== void 0) base.renewals = Math.min(999, Math.max(0, Math.round(Number(member.renewals) || 0)));
	return base;
}
function cleanPaymentPayload(payment) {
	return {
		id: Math.max(1, Math.round(Number(payment.id) || Date.now())),
		name: String(payment.name || "Payment").trim().slice(0, 120) || "Payment",
		phone: String(payment.phone ?? "").trim().slice(0, 15),
		amount: Math.max(0, Number(payment.amount) || 0),
		mode: payment.mode === "UPI" ? "UPI" : "Cash",
		date: sanitizeDate(payment.date),
		status: payment.status === "Pending" ? "Pending" : "Confirmed"
	};
}
function cleanNoticePayload(notice) {
	return {
		id: Math.max(1, Math.round(Number(notice.id) || Date.now())),
		text: String(notice.text || "Notice").trim().slice(0, 500) || "Notice",
		at: String(notice.at || (/* @__PURE__ */ new Date()).toISOString()).trim().slice(0, 64) || (/* @__PURE__ */ new Date()).toISOString()
	};
}
function cleanAttendancePayload(row) {
	return {
		id: Math.max(1, Math.round(Number(row.id) || Date.now())),
		memberId: Math.max(1, Math.round(Number(row.memberId) || 1)),
		date: sanitizeDate(row.date),
		status: row.status === "Absent" ? "Absent" : "Present",
		at: String(row.at || (/* @__PURE__ */ new Date()).toISOString()).trim().slice(0, 64) || (/* @__PURE__ */ new Date()).toISOString()
	};
}
function cleanTrashPayload(item) {
	const payload = {
		id: Math.max(1, Math.round(Number(item.id) || Date.now())),
		kind: item.kind === "payment" ? "payment" : "member",
		deletedOn: sanitizeDate(item.deletedOn)
	};
	if (item.member) {
		const { id, name, phone, seat, shift, holds, expiry, joined, address, idProof, idNumber, renewals } = cleanMemberPayload(item.member);
		payload.member = {
			id,
			name,
			phone,
			seat,
			shift,
			holds,
			expiry,
			...joined !== void 0 ? { joined } : {},
			...address !== void 0 ? { address } : {},
			...idProof !== void 0 ? { idProof } : {},
			...idNumber !== void 0 ? { idNumber } : {},
			...renewals !== void 0 ? { renewals } : {}
		};
	}
	if (item.payment) payload.payment = cleanPaymentPayload(item.payment);
	return payload;
}
function cleanSummaryPayload(data) {
	const cfg = data.config;
	const shifts = (cfg?.shifts?.length ? cfg.shifts : DEFAULT_SHIFTS).slice(0, 4).map((s) => ({
		id: sanitizeShift(s.id),
		label: String(s.label || `${s.id} shift`).trim().slice(0, 60),
		time: String(s.time || "").trim().slice(0, 60)
	}));
	const plans = (cfg?.plans?.length ? cfg.plans : DEFAULT_PLANS).slice(0, 6).map((p) => ({
		id: String(p.id).trim().slice(0, 32),
		label: String(p.label || p.id).trim().slice(0, 60),
		time: String(p.time || "").trim().slice(0, 60),
		shifts: (p.shifts ?? ["Morning"]).filter((s) => VALID_SHIFTS.includes(s)).slice(0, 4)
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
			Night: Math.max(0, Number(data.seats?.Night ?? 0))
		},
		cashTotal: Math.max(0, Number(data.cashTotal ?? 0)),
		cashCount: Math.max(0, Number(data.cashCount ?? 0)),
		upiTotal: Math.max(0, Number(data.upiTotal ?? 0)),
		upiCount: Math.max(0, Number(data.upiCount ?? 0))
	};
}
async function readPublicLibraryInfo() {
	try {
		const snap = await getDoc(doc(db, PUBLIC_COLLECTION, PUBLIC_DOC_ID));
		if (!snap.exists()) return null;
		const raw = snap.data();
		return {
			phone: typeof raw.phone === "string" ? raw.phone : void 0,
			place: typeof raw.place === "string" ? raw.place : void 0,
			noticeText: typeof raw.noticeText === "string" ? raw.noticeText : void 0,
			noticeActive: typeof raw.noticeActive === "boolean" ? raw.noticeActive : void 0
		};
	} catch {
		return null;
	}
}
async function checkIsAdmin(user) {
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
async function listAdminUsers() {
	try {
		return (await getDocs(query(collection(db, "admins"), limit(20)))).docs.map((item) => {
			const raw = item.data();
			return {
				uid: item.id,
				email: String(raw.email ?? ""),
				role: String(raw.role ?? "admin")
			};
		});
	} catch (error) {
		handleFirestoreError(error, OperationType.LIST, "admins");
	}
}
async function createOrAuthorizeAdminId(idOrEmail, password) {
	const email = resolveAdminLoginEmail(idOrEmail);
	if (!email || email.length < 3 || email.length > 254) throw new Error("Sahi Admin ID ya Email likhein.");
	if (password.length < 6) throw new Error("Password kam se kam 6 characters ka hona chahiye.");
	const helperApp = initializeApp(firebase_applet_config_default, `admin-helper-${Date.now()}`);
	const helperAuth = getAuth(helperApp);
	let uid = "";
	try {
		try {
			uid = (await createUserWithEmailAndPassword(helperAuth, email, password)).user.uid;
		} catch (createErr) {
			if ((createErr instanceof Error ? createErr.message : String(createErr)).includes("auth/email-already-in-use")) try {
				uid = (await signInWithEmailAndPassword(helperAuth, email, password)).user.uid;
			} catch {
				throw new Error("Yeh Admin ID pehle se exist karti hai par password match nahi hua. Sahi password daalein ya Firebase Console se reset karein.");
			}
			else throw createErr;
		}
	} finally {
		await signOut(helperAuth).catch(() => {});
		await deleteApp(helperApp).catch(() => {});
	}
	const adminRef = doc(db, "admins", uid);
	const path = `admins/${uid}`;
	try {
		if ((await getDoc(adminRef)).exists()) await updateDoc(adminRef, {
			email,
			role: "admin"
		});
		else await setDoc(adminRef, {
			email,
			role: "admin",
			createdAt: serverTimestamp()
		});
	} catch (error) {
		handleFirestoreError(error, OperationType.WRITE, path);
	}
	return {
		uid,
		email
	};
}
async function removeAdminUser(uid) {
	if (auth.currentUser?.uid === uid) throw new Error("Aap apna khud ka active admin access remove nahi kar sakte.");
	const path = `admins/${uid}`;
	try {
		await deleteDoc(doc(db, "admins", uid));
	} catch (error) {
		handleFirestoreError(error, OperationType.DELETE, path);
	}
}
function stripTimestamps(raw) {
	const rest = { ...raw };
	delete rest.createdAt;
	delete rest.updatedAt;
	return rest;
}
async function readDeskFromFirestore() {
	const deskPath = `${DESK_COLLECTION}/${DESK_ID}`;
	let deskSnap;
	try {
		deskSnap = await getDoc(doc(db, DESK_COLLECTION, DESK_ID));
	} catch (error) {
		handleFirestoreError(error, OperationType.GET, deskPath);
	}
	if (!deskSnap.exists()) return {
		data: null,
		exists: false
	};
	const summary = deskSnap.data();
	const fetchSub = async (sub, max) => {
		const subPath = `${deskPath}/${sub}`;
		try {
			return await getDocs(query(collection(db, deskPath, sub), limit(max)));
		} catch (error) {
			handleFirestoreError(error, OperationType.LIST, subPath);
		}
	};
	const [membersSnap, paymentsSnap, noticesSnap, attendanceSnap, trashSnap, formerSnap] = await Promise.all([
		fetchSub("members", 1e3),
		fetchSub("payments", 2e3),
		fetchSub("notices", 200),
		fetchSub("attendance", 4e3),
		fetchSub("trash", 500),
		fetchSub("former", 1e3)
	]);
	return {
		data: {
			version: 2,
			members: membersSnap.docs.map((d) => stripTimestamps(d.data())),
			payments: paymentsSnap.docs.map((d) => stripTimestamps(d.data())),
			notices: noticesSnap.docs.map((d) => stripTimestamps(d.data())),
			attendance: attendanceSnap.docs.map((d) => stripTimestamps(d.data())),
			trash: trashSnap.docs.map((d) => stripTimestamps(d.data())),
			former: formerSnap.docs.map((d) => stripTimestamps(d.data())),
			cashTotal: Number(summary.cashTotal ?? 0),
			cashCount: Number(summary.cashCount ?? 0),
			upiTotal: Number(summary.upiTotal ?? 0),
			upiCount: Number(summary.upiCount ?? 0),
			seats: summary.seats ?? {
				Morning: 0,
				Afternoon: 0,
				Evening: 0,
				Night: 0
			},
			config: {
				at: Number(summary.configAt ?? 0),
				phone: String(summary.phone ?? DEFAULT_PHONE),
				place: String(summary.place ?? DEFAULT_PLACE),
				noticeText: typeof summary.noticeText === "string" ? summary.noticeText : "",
				noticeActive: typeof summary.noticeActive === "boolean" ? summary.noticeActive : false,
				shifts: summary.shifts ?? DEFAULT_SHIFTS,
				plans: summary.plans ?? DEFAULT_PLANS
			}
		},
		exists: true
	};
}
function subscribeDeskFromFirestore(onUpdate) {
	const deskPath = `${DESK_COLLECTION}/${DESK_ID}`;
	let current = null;
	const loaded = {
		desk: false,
		members: false,
		payments: false,
		notices: false,
		attendance: false,
		trash: false,
		former: false
	};
	const emitIfReady = () => {
		if (current && loaded.desk && loaded.members && loaded.payments && loaded.notices && loaded.attendance && loaded.trash && loaded.former) onUpdate({ ...current });
	};
	const ensureCurrent = () => {
		if (!current) current = {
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
			seats: {
				Morning: 0,
				Afternoon: 0,
				Evening: 0,
				Night: 0
			}
		};
		return current;
	};
	const unsubs = [];
	unsubs.push(onSnapshot(doc(db, DESK_COLLECTION, DESK_ID), (snap) => {
		if (snap.exists()) {
			const summary = snap.data();
			const target = ensureCurrent();
			target.cashTotal = Number(summary.cashTotal ?? 0);
			target.cashCount = Number(summary.cashCount ?? 0);
			target.upiTotal = Number(summary.upiTotal ?? 0);
			target.upiCount = Number(summary.upiCount ?? 0);
			target.seats = summary.seats ?? {
				Morning: 0,
				Afternoon: 0,
				Evening: 0,
				Night: 0
			};
			target.config = {
				at: Number(summary.configAt ?? 0),
				phone: String(summary.phone ?? DEFAULT_PHONE),
				place: String(summary.place ?? DEFAULT_PLACE),
				noticeText: typeof summary.noticeText === "string" ? summary.noticeText : "",
				noticeActive: typeof summary.noticeActive === "boolean" ? summary.noticeActive : false,
				shifts: summary.shifts ?? DEFAULT_SHIFTS,
				plans: summary.plans ?? DEFAULT_PLANS
			};
			loaded.desk = true;
			emitIfReady();
		}
	}, (error) => {
		if (!auth.currentUser) return;
		handleFirestoreError(error, OperationType.GET, deskPath);
	}));
	for (const sub of [
		{
			name: "members",
			max: 1e3
		},
		{
			name: "payments",
			max: 2e3
		},
		{
			name: "notices",
			max: 200
		},
		{
			name: "attendance",
			max: 4e3
		},
		{
			name: "trash",
			max: 500
		},
		{
			name: "former",
			max: 1e3
		}
	]) {
		const subPath = `${deskPath}/${sub.name}`;
		unsubs.push(onSnapshot(query(collection(db, deskPath, sub.name), limit(sub.max)), (snap) => {
			const target = ensureCurrent();
			target[sub.name] = snap.docs.map((d) => stripTimestamps(d.data()));
			loaded[sub.name] = true;
			emitIfReady();
		}, (error) => {
			if (!auth.currentUser) return;
			handleFirestoreError(error, OperationType.LIST, subPath);
		}));
	}
	return () => {
		for (const unsub of unsubs) unsub();
	};
}
async function commitBatchedOps(ops, path) {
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
async function saveDeskToFirestore(prev, next, uid, deskExistsOnServer) {
	const deskPath = `${DESK_COLLECTION}/${DESK_ID}`;
	const deskRef = doc(db, DESK_COLLECTION, DESK_ID);
	const publicRef = doc(db, PUBLIC_COLLECTION, PUBLIC_DOC_ID);
	const ops = [];
	const nextSummary = cleanSummaryPayload(next);
	const prevSummary = prev ? cleanSummaryPayload(prev) : null;
	if (!deskExistsOnServer) {
		ops.push((batch) => batch.set(deskRef, {
			...nextSummary,
			ownerId: uid,
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		}));
		ops.push((batch) => batch.set(publicRef, {
			phone: nextSummary.phone,
			place: nextSummary.place,
			noticeText: nextSummary.noticeText,
			noticeActive: nextSummary.noticeActive,
			updatedBy: uid,
			updatedAt: serverTimestamp()
		}));
	} else {
		if (!prevSummary || JSON.stringify(prevSummary) !== JSON.stringify(nextSummary)) ops.push((batch) => batch.update(deskRef, {
			...nextSummary,
			updatedAt: serverTimestamp()
		}));
		if (!prevSummary || prevSummary.phone !== nextSummary.phone || prevSummary.place !== nextSummary.place || prevSummary.noticeText !== nextSummary.noticeText || prevSummary.noticeActive !== nextSummary.noticeActive) ops.push((batch) => batch.set(publicRef, {
			phone: nextSummary.phone,
			place: nextSummary.place,
			noticeText: nextSummary.noticeText,
			noticeActive: nextSummary.noticeActive,
			updatedBy: uid,
			updatedAt: serverTimestamp()
		}));
	}
	function diffCollection(subName, prevRows, nextRows, cleanFn) {
		const prevMap = /* @__PURE__ */ new Map();
		for (const item of prevRows) prevMap.set(item.id, cleanFn(item));
		const nextMap = /* @__PURE__ */ new Map();
		for (const item of nextRows) nextMap.set(item.id, cleanFn(item));
		for (const [id, cleanNext] of nextMap) {
			const ref = doc(db, deskPath, subName, String(id));
			const cleanPrev = prevMap.get(id);
			if (!cleanPrev) ops.push((batch) => batch.set(ref, {
				...cleanNext,
				createdAt: serverTimestamp(),
				updatedAt: serverTimestamp()
			}));
			else if (JSON.stringify(cleanPrev) !== JSON.stringify(cleanNext)) {
				const updateFields = { ...cleanNext };
				delete updateFields.id;
				ops.push((batch) => batch.update(ref, {
					...updateFields,
					updatedAt: serverTimestamp()
				}));
			}
		}
		for (const id of prevMap.keys()) if (!nextMap.has(id)) {
			const ref = doc(db, deskPath, subName, String(id));
			ops.push((batch) => batch.delete(ref));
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
var audioCtx = null;
var soundEnabled = true;
function getCtx() {
	if (typeof window === "undefined") return null;
	if (!soundEnabled) return null;
	if (!audioCtx) {
		const Ctor = window.AudioContext || window.webkitAudioContext;
		if (!Ctor) return null;
		audioCtx = new Ctor();
	}
	if (audioCtx.state === "suspended") audioCtx.resume().catch(() => void 0);
	return audioCtx;
}
function isSoundEnabled() {
	if (typeof window === "undefined") return soundEnabled;
	try {
		const saved = localStorage.getItem("namrata-sound");
		if (saved === "off") soundEnabled = false;
		else if (saved === "on") soundEnabled = true;
	} catch {}
	return soundEnabled;
}
function setSoundEnabled(next) {
	soundEnabled = next;
	if (typeof window !== "undefined") try {
		localStorage.setItem("namrata-sound", next ? "on" : "off");
	} catch {}
}
function unlockSound() {
	const ctx = getCtx();
	return Boolean(ctx);
}
/** Realistic soft water bubble "bloop" */
function playBubbleSound(pitchScale = 1) {
	const ctx = getCtx();
	if (!ctx) return;
	try {
		const now = ctx.currentTime;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "sine";
		const startFreq = 360 * pitchScale;
		const endFreq = 860 * pitchScale;
		osc.frequency.setValueAtTime(startFreq, now);
		osc.frequency.exponentialRampToValueAtTime(endFreq, now + .09);
		gain.gain.setValueAtTime(.001, now);
		gain.gain.linearRampToValueAtTime(.075, now + .015);
		gain.gain.exponentialRampToValueAtTime(1e-4, now + .11);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now);
		osc.stop(now + .12);
	} catch {}
}
/** Gentle multi-bubble ripple used when loader appears / fish swims */
function playWaterRipple() {
	if (!soundEnabled) return;
	playBubbleSound(.9);
	if (typeof window !== "undefined") {
		window.setTimeout(() => playBubbleSound(1.22), 110);
		window.setTimeout(() => playBubbleSound(1.48), 230);
	}
}
/** Subtle crisp tap sound for buttons, FAQs, tabs, and cards */
function playTapSound() {
	const ctx = getCtx();
	if (!ctx) return;
	try {
		const now = ctx.currentTime;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "triangle";
		osc.frequency.setValueAtTime(520, now);
		osc.frequency.exponentialRampToValueAtTime(240, now + .045);
		gain.gain.setValueAtTime(.001, now);
		gain.gain.linearRampToValueAtTime(.045, now + .006);
		gain.gain.exponentialRampToValueAtTime(1e-4, now + .05);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now);
		osc.stop(now + .055);
	} catch {}
}
/** Warm ascending two-note chime for seat enquiry submission */
function playSuccessChime() {
	const ctx = getCtx();
	if (!ctx) return;
	try {
		const now = ctx.currentTime;
		[
			523.25,
			659.25,
			783.99
		].forEach((freq, i) => {
			const t = now + i * .085;
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = "sine";
			osc.frequency.setValueAtTime(freq, t);
			gain.gain.setValueAtTime(.001, t);
			gain.gain.linearRampToValueAtTime(.06, t + .018);
			gain.gain.exponentialRampToValueAtTime(1e-4, t + .28);
			osc.connect(gain);
			gain.connect(ctx.destination);
			osc.start(t);
			osc.stop(t + .3);
		});
	} catch {}
}
var REAL_BUBBLES = [
	{
		angle: 22,
		r: 95,
		size: 5.2,
		opacity: .96,
		delay: "0s"
	},
	{
		angle: 28,
		r: 99,
		size: 2.6,
		opacity: .85,
		delay: "0.2s"
	},
	{
		angle: 34,
		r: 92,
		size: 3.4,
		opacity: .9,
		delay: "0.4s"
	},
	{
		angle: 42,
		r: 97,
		size: 6.4,
		opacity: .95,
		delay: "0.1s"
	},
	{
		angle: 50,
		r: 93,
		size: 2.4,
		opacity: .82,
		delay: "0.5s"
	},
	{
		angle: 58,
		r: 98,
		size: 7.2,
		opacity: .96,
		delay: "0.25s"
	},
	{
		angle: 66,
		r: 92,
		size: 4.5,
		opacity: .9,
		delay: "0.6s"
	},
	{
		angle: 74,
		r: 99,
		size: 6.6,
		opacity: .92,
		delay: "0.15s"
	},
	{
		angle: 83,
		r: 95,
		size: 3,
		opacity: .82,
		delay: "0.7s"
	},
	{
		angle: 92,
		r: 97,
		size: 5,
		opacity: .88,
		delay: "0.35s"
	},
	{
		angle: 102,
		r: 93,
		size: 2.5,
		opacity: .76,
		delay: "0.8s"
	},
	{
		angle: 112,
		r: 98,
		size: 4.6,
		opacity: .8,
		delay: "0.45s"
	},
	{
		angle: 122,
		r: 94,
		size: 3.2,
		opacity: .72,
		delay: "0.9s"
	},
	{
		angle: 133,
		r: 97,
		size: 5.4,
		opacity: .76,
		delay: "0.3s"
	},
	{
		angle: 144,
		r: 92,
		size: 2.8,
		opacity: .65,
		delay: "0.65s"
	},
	{
		angle: 155,
		r: 96,
		size: 4.3,
		opacity: .68,
		delay: "0.15s"
	},
	{
		angle: 166,
		r: 94,
		size: 2.2,
		opacity: .56,
		delay: "0.55s"
	},
	{
		angle: 177,
		r: 97,
		size: 3.8,
		opacity: .54,
		delay: "0.85s"
	},
	{
		angle: 189,
		r: 93,
		size: 2.5,
		opacity: .48,
		delay: "0.4s"
	},
	{
		angle: 201,
		r: 96,
		size: 3.4,
		opacity: .42,
		delay: "0.75s"
	},
	{
		angle: 214,
		r: 94,
		size: 2.1,
		opacity: .36,
		delay: "0.2s"
	},
	{
		angle: 227,
		r: 96,
		size: 2.8,
		opacity: .3,
		delay: "0.6s"
	},
	{
		angle: 240,
		r: 94,
		size: 1.9,
		opacity: .22,
		delay: "0.35s"
	},
	{
		angle: 254,
		r: 95,
		size: 2.2,
		opacity: .16,
		delay: "0.9s"
	},
	{
		angle: 268,
		r: 93,
		size: 1.6,
		opacity: .12,
		delay: "0.5s"
	}
];
function OrbitLoader({ caption, label = "Loading" }) {
	(0, import_react.useEffect)(() => {
		if (!isSoundEnabled()) return;
		playWaterRipple();
		const interval = window.setInterval(() => {
			if (isSoundEnabled()) playBubbleSound(.95 + Math.random() * .45);
		}, 520);
		return () => window.clearInterval(interval);
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid h-full min-h-svh w-full place-items-center overflow-hidden bg-white px-6 text-[#1b241b]",
		role: "status",
		"aria-live": "polite",
		"aria-label": "Loading Namrata Study Library",
		onClick: () => {
			if (isSoundEnabled()) {
				unlockSound();
				playWaterRipple();
			}
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative size-76 sm:size-84",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					viewBox: "0 0 260 260",
					className: "orbit-spin size-full",
					"aria-hidden": "true",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("defs", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
								id: "koiBodyGrad",
								x1: "0%",
								y1: "15%",
								x2: "100%",
								y2: "85%",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "0%",
										stopColor: "#fde1a6"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "45%",
										stopColor: "#f3a81e"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "100%",
										stopColor: "#cf660c"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
								id: "koiBellyHighlight",
								x1: "0%",
								y1: "0%",
								x2: "100%",
								y2: "0%",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "0%",
										stopColor: "#ffffff",
										stopOpacity: "0.92"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "65%",
										stopColor: "#ffffff",
										stopOpacity: "0.35"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "100%",
										stopColor: "#ffffff",
										stopOpacity: "0"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
								id: "koiFinGrad",
								x1: "0%",
								y1: "0%",
								x2: "100%",
								y2: "100%",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
									offset: "0%",
									stopColor: "#f3a81e",
									stopOpacity: "0.88"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
									offset: "100%",
									stopColor: "#2a4427",
									stopOpacity: "0.22"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
								id: "koiTailGrad",
								x1: "0%",
								y1: "50%",
								x2: "100%",
								y2: "50%",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "0%",
										stopColor: "#d87010",
										stopOpacity: "0.95"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "60%",
										stopColor: "#f3a81e",
										stopOpacity: "0.72"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "100%",
										stopColor: "#fbd384",
										stopOpacity: "0.28"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("radialGradient", {
								id: "realBubbleGrad",
								cx: "34%",
								cy: "30%",
								r: "68%",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "0%",
										stopColor: "#ffffff",
										stopOpacity: "0.98"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "48%",
										stopColor: "#e8f1ea",
										stopOpacity: "0.35"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "80%",
										stopColor: "#2a4427",
										stopOpacity: "0.14"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "94%",
										stopColor: "#2a4427",
										stopOpacity: "0.42"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "100%",
										stopColor: "#f3a81e",
										stopOpacity: "0.58"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("filter", {
								id: "fishDropGlow",
								x: "-20%",
								y: "-20%",
								width: "140%",
								height: "140%",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("feDropShadow", {
									dx: "0",
									dy: "2",
									stdDeviation: "2.2",
									floodColor: "#2a4427",
									floodOpacity: "0.22"
								})
							})
						] }),
						REAL_BUBBLES.map((b, idx) => {
							const rad = (b.angle - 90) * Math.PI / 180;
							const cx = 130 + b.r * Math.cos(rad);
							const cy = 130 + b.r * Math.sin(rad);
							const highlightR = Math.max(.6, b.size * .28);
							const f = (n) => n.toFixed(2);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
								opacity: b.opacity,
								className: "bubble-anim",
								style: { animationDelay: b.delay },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
										cx: f(cx),
										cy: f(cy),
										r: f(b.size),
										fill: "url(#realBubbleGrad)",
										stroke: "#2a4427",
										strokeWidth: b.size > 4 ? "0.9" : "0.65",
										strokeOpacity: .48
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
										cx: f(cx - b.size * .34),
										cy: f(cy - b.size * .34),
										r: f(highlightR),
										fill: "#ffffff",
										fillOpacity: .98
									}),
									b.size >= 4 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
										cx: f(cx + b.size * .28),
										cy: f(cy + b.size * .3),
										r: f(highlightR * .65),
										fill: "#f3a81e",
										fillOpacity: .65
									}) : null
								]
							}, idx);
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
							transform: "translate(130 35)",
							filter: "url(#fishDropGlow)",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
								className: "fish-body-anim",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M-11 -7 C-4 -18, 6 -21, 11 -13 C6 -8, -3 -6, -11 -7 Z",
										fill: "url(#koiFinGrad)",
										className: "fish-fin-left"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M-11 7 C-4 18, 6 21, 11 13 C6 8, -3 6, -11 7 Z",
										fill: "url(#koiFinGrad)",
										className: "fish-fin-right"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M12 -5 C16 -12, 22 -12, 23 -6 C19 -4, 15 -4, 12 -5 Z",
										fill: "url(#koiFinGrad)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M12 5 C16 12, 22 12, 23 6 C19 4, 15 4, 12 5 Z",
										fill: "url(#koiFinGrad)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
										transform: "translate(27 0)",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
											d: "M-2 0 C7 -9, 18 -13, 25 -10 C20 -4, 19 -1, 21 0 C19 1, 20 4, 25 10 C18 13, 7 9, -2 0 Z",
											fill: "url(#koiTailGrad)",
											className: "fish-tail-anim"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M-33 0 C-31 -7, -19 -11, -3 -10 C11 -9, 21 -4, 29 0 C21 4, 11 9, -3 10 C-19 11, -31 7, -33 0 Z",
										fill: "url(#koiBodyGrad)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M-17 -5 C-11 -8, -2 -7, 2 -3 C-2 0, -10 1, -16 -2 Z",
										fill: "#2a4427",
										fillOpacity: "0.82"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M5 1 C11 -1, 17 1, 19 4 C14 6, 8 6, 5 1 Z",
										fill: "#b85309",
										fillOpacity: "0.78"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M-26 -1 C-14 -4, 2 -4, 19 -1 C8 -1, -10 -1, -26 -1 Z",
										fill: "url(#koiBellyHighlight)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M-4 0 C3 -2, 13 -1.5, 19 0 C13 1.5, 3 2, -4 0 Z",
										fill: "#ffffff",
										fillOpacity: "0.75"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M-18 -6 C-15 -3, -15 3, -18 6",
										fill: "none",
										stroke: "#7b3c07",
										strokeWidth: "0.95",
										strokeOpacity: "0.55",
										strokeLinecap: "round"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
										cx: "-24",
										cy: "-5.2",
										r: "2.1",
										fill: "#172415"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
										cx: "-24.6",
										cy: "-5.8",
										r: "0.75",
										fill: "#ffffff"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
										cx: "-24",
										cy: "5.2",
										r: "2.1",
										fill: "#172415"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
										cx: "-24.6",
										cy: "4.6",
										r: "0.75",
										fill: "#ffffff"
									})
								]
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-10 text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "namrata-blink font-accent-italic text-2xl font-bold tracking-tight text-forest-deep sm:text-3xl",
						children: "Namrata"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-site mt-1 text-xs font-bold tracking-[0.22em] text-amber-deep uppercase",
						children: label
					})]
				})]
			}), caption ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-[11px] font-semibold tracking-[0.22em] text-forest/65 uppercase",
				children: caption
			}) : null]
		})
	});
}
export { saveDeskToFirestore as _, createOrAuthorizeAdminId as a, unlockSound as b, isSoundEnabled as c, playSuccessChime as d, playTapSound as f, resolveAdminLoginEmail as g, removeAdminUser as h, checkIsAdmin as i, listAdminUsers as l, readPublicLibraryInfo as m, OrbitLoader as n, formatAdminIdLabel as o, readDeskFromFirestore as p, auth as r, googleAuthProvider as s, ADMIN_ID_DOMAIN as t, playBubbleSound as u, setSoundEnabled as v, subscribeDeskFromFirestore as y };
