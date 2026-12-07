import { a as deleteApp, c as initializeApp, o as getApp, s as getApps } from "../_libs/@firebase/app+[...].mjs";
import { l as signOut, n as createUserWithEmailAndPassword, r as getAuth, s as signInWithEmailAndPassword, t as GoogleAuthProvider } from "../_libs/firebase__auth.mjs";
import "../_libs/firebase.mjs";
import { a as limit, c as setDoc, d as collection, f as doc, i as getDocs, l as updateDoc, m as serverTimestamp, n as getDoc, o as onSnapshot, p as getFirestore, r as getDocFromServer, s as query, t as deleteDoc, u as writeBatch } from "../_libs/@firebase/firestore+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/library-desk-firebase-D5-l74s7.js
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
var db = getFirestore(app, firebase_applet_config_default.firestoreDatabaseId);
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
async function testConnection() {
	try {
		await getDocFromServer(doc(db, "test", "connection"));
	} catch (error) {
		if (error instanceof Error && error.message.includes("the client is offline")) console.error("Please check your Firebase configuration.");
	}
}
if (typeof window !== "undefined") testConnection();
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
		time: "6:00 am – 12:00 pm"
	},
	{
		id: "Afternoon",
		label: "Afternoon shift",
		time: "12:00 pm – 6:00 pm"
	},
	{
		id: "Evening",
		label: "Evening shift",
		time: "6:00 pm – 9:00 pm"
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
		time: "6:00 am – 12:00 pm",
		shifts: ["Morning"]
	},
	{
		id: "Afternoon",
		label: "Afternoon shift",
		time: "12:00 pm – 6:00 pm",
		shifts: ["Afternoon"]
	},
	{
		id: "Evening",
		label: "Evening shift",
		time: "6:00 pm – 9:00 pm",
		shifts: ["Evening"]
	},
	{
		id: "12",
		label: "12 hour shift",
		time: "6:00 am – 6:00 pm",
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
		const { id, name, phone, seat, shift, holds, expiry, joined, address, idProof, idNumber } = cleanMemberPayload(item.member);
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
			...idNumber !== void 0 ? { idNumber } : {}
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
	const path = `${PUBLIC_COLLECTION}/${PUBLIC_DOC_ID}`;
	try {
		const snap = await getDoc(doc(db, PUBLIC_COLLECTION, PUBLIC_DOC_ID));
		if (!snap.exists()) return null;
		const raw = snap.data();
		return {
			phone: typeof raw.phone === "string" ? raw.phone : void 0,
			place: typeof raw.place === "string" ? raw.place : void 0
		};
	} catch (error) {
		handleFirestoreError(error, OperationType.GET, path);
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
			updatedBy: uid,
			updatedAt: serverTimestamp()
		}));
	} else {
		if (!prevSummary || JSON.stringify(prevSummary) !== JSON.stringify(nextSummary)) ops.push((batch) => batch.update(deskRef, {
			...nextSummary,
			updatedAt: serverTimestamp()
		}));
		if (!prevSummary || prevSummary.phone !== nextSummary.phone || prevSummary.place !== nextSummary.place) ops.push((batch) => batch.set(publicRef, {
			phone: nextSummary.phone,
			place: nextSummary.place,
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
export { formatAdminIdLabel as a, readDeskFromFirestore as c, resolveAdminLoginEmail as d, saveDeskToFirestore as f, createOrAuthorizeAdminId as i, readPublicLibraryInfo as l, auth as n, googleAuthProvider as o, subscribeDeskFromFirestore as p, checkIsAdmin as r, listAdminUsers as s, ADMIN_ID_DOMAIN as t, removeAdminUser as u };
