import { o as __toESM } from "../_runtime.mjs";
import { Vt as require_react, b as require_jsx_runtime, v as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { E as Bell, O as Armchair, S as CircleHelp, T as BookOpen, a as UserRound, b as CreditCard, c as Settings, d as Plus, g as LogOut, i as Users, p as MessageCircle, r as Wallet, s as Trash2, u as Search, v as LayoutDashboard, w as Calendar, x as Clock } from "../_libs/lucide-react.mjs";
import { a as sendEmailVerification, c as signInWithPopup, i as onAuthStateChanged, l as signOut, o as sendPasswordResetEmail, s as signInWithEmailAndPassword, u as updatePassword } from "../_libs/firebase__auth.mjs";
import "../_libs/firebase.mjs";
import { a as formatAdminIdLabel, c as readDeskFromFirestore, d as resolveAdminLoginEmail, f as saveDeskToFirestore, i as createOrAuthorizeAdminId, n as auth, o as googleAuthProvider, p as subscribeDeskFromFirestore, r as checkIsAdmin, s as listAdminUsers, t as ADMIN_ID_DOMAIN, u as removeAdminUser } from "./library-desk-firebase-D5-l74s7.mjs";
// node_modules/.nitro/vite/services/ssr/assets/admin-D-pK1n2Y.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var FirebaseErrorBoundary = class extends import_react.Component {
	state = { error: null };
	static getDerivedStateFromError(error) {
		return { error };
	}
	componentDidCatch(error, info) {
		console.error("Admin ErrorBoundary caught:", error, info);
	}
	render() {
		if (this.state.error) {
			let friendly = this.state.error.message;
			try {
				const parsed = JSON.parse(friendly);
				if (parsed?.error) friendly = `${parsed.error}${parsed.path ? ` (${parsed.operationType ?? "op"} on ${parsed.path})` : ""}`;
			} catch {}
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "desk-bg grid min-h-svh place-items-center p-6 text-[#1a1814]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-6 shadow-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-medium tracking-[0.26em] text-[#7a5a24]",
							children: "NAMRATA STUDY LIBRARY"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "mt-2 text-2xl font-semibold",
							children: "Firestore Error"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 break-words text-sm text-slate-600",
							children: friendly
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => window.location.reload(),
							className: "mt-4 rounded-xl bg-[#12110e] px-4 py-2.5 text-sm text-[#f6f3ec]",
							children: "Reload Admin"
						})
					]
				})
			});
		}
		return this.props.children;
	}
};
var SEATS = 100;
var SHIFTS = [
	{
		id: "Morning",
		time: "6:00 am – 12:00 pm",
		bar: "bg-[#c4a35a]"
	},
	{
		id: "Afternoon",
		time: "12:00 pm – 6:00 pm",
		bar: "bg-[#c4a35a]"
	},
	{
		id: "Evening",
		time: "6:00 pm – 9:00 pm",
		bar: "bg-[#c4a35a]"
	},
	{
		id: "Night",
		time: "9:00 pm – 6:00 am",
		bar: "bg-[#7a5a24]"
	}
];
var PLANS = [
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
function applyPlan(planId, seat, plans = PLANS) {
	const plan = plans.find((item) => item.id === planId) ?? plans[0];
	const picks = {
		Morning: false,
		Afternoon: false,
		Evening: false,
		Night: false
	};
	const seats = {
		Morning: seat,
		Afternoon: seat,
		Evening: seat,
		Night: seat
	};
	for (const shift of plan.shifts) picks[shift] = true;
	return {
		picks,
		seats
	};
}
function planName(member, plans = PLANS) {
	const ids = places(member).map((hold) => hold.shift);
	return plans.find((plan) => plan.shifts.length === ids.length && plan.shifts.every((shift) => ids.includes(shift)))?.label ?? `${ids.length} shift`;
}
function defaultConfig() {
	return {
		at: 0,
		phone: "9341377075",
		place: "Near MBS Mall, Jhajha Bus Stand, Jamui, Bihar",
		shifts: SHIFTS.map((shift) => ({
			id: shift.id,
			label: `${shift.id} shift`,
			time: shift.time
		})),
		plans: PLANS.map((plan) => ({
			id: plan.id,
			label: plan.label,
			time: plan.time,
			shifts: [...plan.shifts]
		}))
	};
}
function configOf(raw) {
	const base = defaultConfig();
	if (!raw) return base;
	return {
		at: raw.at || 0,
		phone: (raw.phone || base.phone).replace(/\D/g, "").slice(-10) || base.phone,
		place: raw.place?.trim() || base.place,
		shifts: base.shifts.map((shift) => {
			const hit = raw.shifts?.find((item) => item.id === shift.id);
			return {
				id: shift.id,
				label: hit?.label?.trim() || shift.label,
				time: hit?.time?.trim() || shift.time
			};
		}),
		plans: base.plans.map((plan) => {
			const hit = raw.plans?.find((item) => item.id === plan.id);
			const shifts = (hit?.shifts ?? plan.shifts).filter((id) => base.shifts.some((shift) => shift.id === id));
			return {
				id: plan.id,
				label: hit?.label?.trim() || plan.label,
				time: hit?.time?.trim() || plan.time,
				shifts: shifts.length ? shifts : plan.shifts
			};
		})
	};
}
var DeskContext = (0, import_react.createContext)(defaultConfig());
function useDesk() {
	return (0, import_react.useContext)(DeskContext);
}
var NAV = [
	{
		id: "guide",
		label: "Guide",
		icon: CircleHelp
	},
	{
		id: "dashboard",
		label: "Dashboard",
		icon: LayoutDashboard
	},
	{
		id: "members",
		label: "Members",
		icon: Users
	},
	{
		id: "seats",
		label: "Seat Management",
		icon: Armchair
	},
	{
		id: "shifts",
		label: "Shift Management",
		icon: Clock
	},
	{
		id: "payments",
		label: "Payments",
		icon: CreditCard
	},
	{
		id: "renewals",
		label: "Renewal / Expiry",
		icon: Calendar
	},
	{
		id: "notifications",
		label: "Notifications",
		icon: Bell
	},
	{
		id: "whatsapp",
		label: "WhatsApp Messages",
		icon: MessageCircle
	},
	{
		id: "reports",
		label: "Reports",
		icon: Wallet
	},
	{
		id: "settings",
		label: "Settings",
		icon: Settings
	}
];
function dayStamp(offset) {
	const date = /* @__PURE__ */ new Date();
	date.setHours(12, 0, 0, 0);
	date.setDate(date.getDate() + offset);
	return date.toISOString().slice(0, 10);
}
function daysLeft(expiry) {
	const end = /* @__PURE__ */ new Date(`${expiry}T00:00:00`);
	const today = /* @__PURE__ */ new Date();
	today.setHours(0, 0, 0, 0);
	return Math.round((end.getTime() - today.getTime()) / 864e5);
}
function addMonth(iso) {
	const date = /* @__PURE__ */ new Date(`${iso}T12:00:00`);
	const day = date.getDate();
	date.setMonth(date.getMonth() + 1);
	if (date.getDate() !== day) date.setDate(0);
	return date.toISOString().slice(0, 10);
}
function monthBefore(iso) {
	const date = /* @__PURE__ */ new Date(`${iso}T12:00:00`);
	const day = date.getDate();
	date.setMonth(date.getMonth() - 1);
	if (date.getDate() !== day) date.setDate(0);
	return date.toISOString().slice(0, 10);
}
function places(member) {
	const rows = (member.holds ?? []).filter((hold) => SHIFTS.some((item) => item.id === hold.shift) && hold.seat >= 1 && hold.seat <= SEATS);
	if (rows.length) {
		const seen = /* @__PURE__ */ new Set();
		return rows.filter((hold) => seen.has(hold.shift) ? false : (seen.add(hold.shift), true));
	}
	return [{
		shift: member.shift,
		seat: member.seat
	}];
}
function placeText(member) {
	const rows = places(member);
	return `${rows.length} shift · ${rows.map((hold) => `${hold.shift} ${hold.seat}`).join(" · ")}`;
}
function seatTaken(members, shift, seat, exceptId) {
	return members.some((member) => member.id !== exceptId && (stillIn(member.expiry) || held(member.expiry)) && places(member).some((hold) => hold.shift === shift && hold.seat === seat));
}
function monthSpan(from, to) {
	let count = 0;
	let cursor = from;
	while (cursor < to && count < 36) {
		cursor = addMonth(cursor);
		count += 1;
	}
	return Math.max(count, 1);
}
function addMonths(iso, count) {
	let cursor = iso;
	for (let index = 0; index < Math.max(count, 1); index += 1) cursor = addMonth(cursor);
	return cursor;
}
function payFor(member, payment) {
	if (payment.phone) return payment.phone === member.phone && payment.name === member.name;
	return payment.name === member.name;
}
function withHolds(member, holds) {
	const first = holds[0];
	return {
		...member,
		holds,
		shift: first.shift,
		seat: first.seat
	};
}
function stillIn(expiry) {
	return daysLeft(expiry) > 0;
}
function held(expiry) {
	return daysLeft(expiry) <= 0;
}
function pretty(iso) {
	return (/* @__PURE__ */ new Date(`${iso}T00:00:00`)).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric"
	});
}
function slipOf(member, payment) {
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
		till: member.expiry
	};
}
function downloadSlip(slip) {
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
		"This slip shows the fee was received."
	];
	const file = new Blob([makePdf(lines)], { type: "application/pdf" });
	const url = URL.createObjectURL(file);
	const link = document.createElement("a");
	link.href = url;
	link.download = `receipt-${slip.no}.pdf`;
	link.click();
	URL.revokeObjectURL(url);
}
function rupee(value) {
	return `₹ ${Math.round(value).toLocaleString("en-IN")}`;
}
function booksOf(payments) {
	const confirmed = payments.filter((payment) => payment.status === "Confirmed");
	const waiting = payments.filter((payment) => payment.status === "Pending");
	const sum = (rows) => rows.reduce((total, payment) => total + Number(payment.amount || 0), 0);
	const cashRows = confirmed.filter((payment) => payment.mode === "Cash");
	const upiRows = confirmed.filter((payment) => payment.mode === "UPI");
	const now = /* @__PURE__ */ new Date();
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
		pendingCount: waiting.length
	};
}
function empty() {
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
		seats: {
			Morning: 0,
			Afternoon: 0,
			Evening: 0,
			Night: 0
		}
	};
}
function normalize(raw) {
	const fallback = empty();
	if (!raw || typeof raw !== "object") return fallback;
	const parsed = raw;
	if (parsed.version !== 2) return fallback;
	if (!Array.isArray(parsed.members) || !Array.isArray(parsed.payments)) return fallback;
	parsed.seats = {
		Morning: parsed.seats?.Morning ?? 0,
		Afternoon: parsed.seats?.Afternoon ?? 0,
		Evening: parsed.seats?.Evening ?? 0,
		Night: parsed.seats?.Night ?? 0
	};
	parsed.notices = Array.isArray(parsed.notices) ? parsed.notices : [];
	parsed.attendance = Array.isArray(parsed.attendance) ? parsed.attendance : [];
	parsed.trash = (Array.isArray(parsed.trash) ? parsed.trash : []).filter((item) => item?.deletedOn && daysLeft(addMonth(item.deletedOn)) > 0);
	const archived = Array.isArray(parsed.former) ? parsed.former : [];
	for (const item of parsed.trash) if (item.kind === "member" && item.member && !archived.some((member) => member.id === item.member?.id)) archived.push(item.member);
	parsed.former = archived.filter((member) => !parsed.members.some((row) => row.id === member.id));
	return parsed;
}
var SPLASH_MS = 2200;
function DeskSplash() {
	const [left, setLeft] = (0, import_react.useState)(SPLASH_MS / 1e3);
	(0, import_react.useEffect)(() => {
		const start = performance.now();
		const timer = window.setInterval(() => {
			const gone = performance.now() - start;
			setLeft(Math.max(0, (SPLASH_MS - gone) / 1e3));
		}, 80);
		return () => window.clearInterval(timer);
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative grid min-h-svh place-items-center overflow-hidden bg-[#12110e] px-6 text-[#f6f3ec]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(196,163,90,0.18),transparent_58%)]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative w-full max-w-sm text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: "/favicon.svg",
					alt: "",
					className: "mx-auto size-20 rounded-[1.4rem] shadow-[0_0_0_1px_rgba(196,163,90,0.45)]"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-8 text-[11px] font-medium tracking-[0.32em] text-[#c4a35a]",
					children: "NAMRATA"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-2 text-4xl font-semibold tracking-tight",
					children: "Study Library"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto mt-4 h-px w-14 bg-[#c4a35a]" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-5 text-sm text-[#cfc6b8]",
					children: "Jamui · Desk khul raha hai"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto mt-4 h-[3px] w-44 overflow-hidden rounded-full bg-white/10",
					"aria-hidden": true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "desk-fill h-full rounded-full bg-[#c4a35a]" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 text-xs tabular-nums tracking-[0.2em] text-[#c4a35a]",
					children: [left.toFixed(1), "s"]
				})
			]
		})]
	});
}
function AdminPanel() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FirebaseErrorBoundary, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminDesk, {}) });
}
function AdminDesk() {
	const [authReady, setAuthReady] = (0, import_react.useState)(false);
	const [user, setUser] = (0, import_react.useState)(null);
	const [isAdmin, setIsAdmin] = (0, import_react.useState)(false);
	const [signingIn, setSigningIn] = (0, import_react.useState)(false);
	const [authError, setAuthError] = (0, import_react.useState)("");
	const [authInfo, setAuthInfo] = (0, import_react.useState)("");
	const [loginEmail, setLoginEmail] = (0, import_react.useState)("");
	const [loginPassword, setLoginPassword] = (0, import_react.useState)("");
	const [showPassword, setShowPassword] = (0, import_react.useState)(false);
	const [adminUsers, setAdminUsers] = (0, import_react.useState)([]);
	const [adminUsersLoaded, setAdminUsersLoaded] = (0, import_react.useState)(false);
	const [asyncError, setAsyncError] = (0, import_react.useState)(null);
	const [ready, setReady] = (0, import_react.useState)(false);
	const [shown, setShown] = (0, import_react.useState)(false);
	const [view, setView] = (0, import_react.useState)("dashboard");
	const [query, setQuery] = (0, import_react.useState)("");
	const [data, setData] = (0, import_react.useState)(empty);
	const [menu, setMenu] = (0, import_react.useState)(false);
	const [toast, setToast] = (0, import_react.useState)("");
	const [waText, setWaText] = (0, import_react.useState)("Namrata Library: {name}, aapka membership {date} ko khatam ho raha hai. Seat {seat}. Renew kar lijiye.");
	const [slip, setSlip] = (0, import_react.useState)(null);
	const [renewId, setRenewId] = (0, import_react.useState)(null);
	const skipSave = (0, import_react.useRef)(true);
	const dirty = (0, import_react.useRef)(false);
	const fromServer = (0, import_react.useRef)(false);
	const deskExistsRef = (0, import_react.useRef)(false);
	const lastSavedRef = (0, import_react.useRef)(null);
	if (asyncError) throw asyncError;
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => setShown(true), SPLASH_MS);
		return () => window.clearTimeout(timer);
	}, []);
	(0, import_react.useEffect)(() => {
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
	(0, import_react.useEffect)(() => {
		if (!authReady || !isAdmin || !user) return;
		let stop = false;
		let unsubSnapshot = null;
		readDeskFromFirestore().then(async (remote) => {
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
		}).catch((err) => {
			if (!stop) setAsyncError(err instanceof Error ? err : new Error(String(err)));
		});
		return () => {
			stop = true;
			if (unsubSnapshot) unsubSnapshot();
		};
	}, [
		authReady,
		isAdmin,
		user
	]);
	(0, import_react.useEffect)(() => {
		if (!authReady || !isAdmin || !user) {
			setAdminUsers([]);
			setAdminUsersLoaded(false);
			return;
		}
		let stop = false;
		listAdminUsers().then((rows) => {
			if (!stop) {
				setAdminUsers(rows);
				setAdminUsersLoaded(true);
			}
		}).catch(() => {
			if (!stop) setAdminUsersLoaded(true);
		});
		return () => {
			stop = true;
		};
	}, [
		authReady,
		isAdmin,
		user
	]);
	(0, import_react.useEffect)(() => {
		if (!ready || !isAdmin || !user) return;
		if (skipSave.current) {
			skipSave.current = false;
			return;
		}
		if (fromServer.current) {
			fromServer.current = false;
			return;
		}
		dirty.current = true;
		const timer = window.setTimeout(() => {
			const mine = dataRef.current;
			saveDeskToFirestore(lastSavedRef.current, mine, user.uid, deskExistsRef.current).then(() => {
				deskExistsRef.current = true;
				lastSavedRef.current = mine;
			}).catch((err) => {
				setAsyncError(err instanceof Error ? err : new Error(String(err)));
			}).finally(() => {
				dirty.current = false;
			});
		}, 1e3);
		return () => window.clearTimeout(timer);
	}, [
		data,
		ready,
		isAdmin,
		user
	]);
	const dataRef = (0, import_react.useRef)(data);
	dataRef.current = data;
	function commit(recipe, message) {
		const next = recipe(dataRef.current);
		dataRef.current = next;
		dirty.current = true;
		setData(next);
		if (message) {
			setToast(message);
			window.setTimeout(() => setToast(""), 2200);
		}
	}
	function note(text) {
		setToast(text);
		window.setTimeout(() => setToast(""), 2200);
	}
	function remind(member, custom) {
		const phone = member.phone.replace(/\D/g, "").slice(-10);
		if (!/^[6-9]\d{9}$/.test(phone)) {
			note(`${member.name} ka phone number sahi nahi hai`);
			return;
		}
		const body = (custom?.trim() || "Namrata Library: {name}, aapka membership {date} ko khatam ho raha hai. Seat {seat}. Renew kar lijiye.").replaceAll("{name}", member.name).replaceAll("{seat}", placeText(member)).replaceAll("{date}", pretty(member.expiry));
		note(`WhatsApp khul gaya · ${member.name}`);
		const url = `https://wa.me/91${phone}?text=${encodeURIComponent(body)}`;
		if (!window.open(url, "_blank", "noopener,noreferrer")) window.location.href = url;
	}
	function renew(member, plan) {
		if (!plan.holds.length || !plan.joined || !plan.expiry || plan.expiry <= plan.joined) {
			note("Nayi date aur kam se kam ek seat chuno.");
			return false;
		}
		const blocked = plan.holds.find((hold) => seatTaken(dataRef.current.members, hold.shift, hold.seat, member.id));
		if (blocked) {
			note(`Seat ${blocked.seat} ${blocked.shift} full hai. Doosri seat chuno.`);
			return false;
		}
		commit((current) => ({
			...current,
			members: current.members.map((item) => item.id === member.id ? withHolds({
				...item,
				joined: plan.joined,
				expiry: plan.expiry
			}, plan.holds) : item)
		}), `${member.name} ab ${pretty(plan.joined)} se ${pretty(plan.expiry)} tak`);
		return true;
	}
	function moveSeat(member, seat, shift, from) {
		if (seatTaken(dataRef.current.members, shift, seat, member.id)) {
			note(`Seat ${seat} ${shift} full hai. Doosri seat chuno.`);
			return false;
		}
		let holds = places(member);
		if (from && from !== shift) holds = holds.filter((hold) => hold.shift !== from);
		holds = [...holds.filter((hold) => hold.shift !== shift), {
			shift,
			seat
		}];
		commit((current) => ({
			...current,
			members: current.members.map((row) => row.id === member.id ? withHolds(row, holds) : row)
		}), `${member.name} ab ${placeText(withHolds(member, holds))} par hai`);
		return true;
	}
	function saveStudent(member, draft) {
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
			const nextMember = withHolds({
				...member,
				name: draft.name.trim(),
				phone,
				joined: draft.joined,
				expiry: draft.expiry,
				address: draft.address.trim()
			}, draft.holds);
			let payments = current.payments.map((payment) => payFor(member, payment) ? {
				...payment,
				name: nextMember.name,
				phone
			} : payment);
			const confirmed = payments.filter((payment) => payment.phone === phone && payment.name === nextMember.name && payment.status === "Confirmed");
			const oldTotal = confirmed.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
			if (confirmed.length) {
				const latest = [...confirmed].sort((a, b) => b.date.localeCompare(a.date))[0];
				payments = payments.map((payment) => payment.id === latest.id ? {
					...payment,
					amount: Math.max(0, Number(latest.amount) + (draft.fee - oldTotal))
				} : payment);
			} else if (draft.fee > 0) payments = [{
				id: Date.now(),
				name: nextMember.name,
				phone,
				amount: draft.fee,
				mode: "Cash",
				date: draft.joined || dayStamp(0),
				status: "Confirmed"
			}, ...payments];
			return {
				...current,
				members: current.members.map((row) => row.id === member.id ? nextMember : row),
				payments
			};
		}, `${draft.name.trim()} har jagah update ho gaya`);
		return true;
	}
	function removeMember(member) {
		commit((current) => ({
			...current,
			members: current.members.filter((item) => item.id !== member.id),
			former: [member, ...(current.former ?? []).filter((item) => item.id !== member.id)],
			trash: [{
				id: Date.now(),
				kind: "member",
				deletedOn: dayStamp(0),
				member
			}, ...current.trash ?? []]
		}), `${member.name} recycle bin mein chala gaya`);
	}
	function removePayment(payment) {
		commit((current) => ({
			...current,
			payments: current.payments.filter((item) => item.id !== payment.id),
			trash: [{
				id: Date.now(),
				kind: "payment",
				deletedOn: dayStamp(0),
				payment
			}, ...current.trash ?? []]
		}), `${payment.name} ka payment recycle bin mein chala gaya`);
	}
	function restoreTrash(item) {
		if (item.kind === "member" && item.member && stillIn(item.member.expiry)) {
			if (item.member ? places(item.member).some((hold) => seatTaken(dataRef.current.members, hold.shift, hold.seat)) : false) {
				note(`${item.member.name} ki koi seat full hai. Pehle use khali karo.`);
				return;
			}
		}
		commit((current) => ({
			...current,
			trash: current.trash.filter((row) => row.id !== item.id),
			members: item.kind === "member" && item.member ? [item.member, ...current.members.filter((row) => row.id !== item.member?.id)] : current.members,
			former: item.kind === "member" && item.member ? (current.former ?? []).filter((row) => row.id !== item.member?.id) : current.former,
			payments: item.kind === "payment" && item.payment ? [item.payment, ...current.payments.filter((row) => row.id !== item.payment?.id)] : current.payments
		}), "Wapas la diya");
	}
	function purgeTrash(item) {
		commit((current) => ({
			...current,
			trash: current.trash.filter((row) => row.id !== item.id)
		}), "Hamesha ke liye hata diya");
	}
	function verify(payment) {
		commit((current) => ({
			...current,
			payments: current.payments.map((item) => item.id === payment.id ? {
				...item,
				status: "Confirmed"
			} : item)
		}), `${payment.name} payment confirmed`);
	}
	const q = query.trim().toLowerCase();
	(0, import_react.useMemo)(() => {
		if (!q) return data.members;
		return data.members.filter((member) => `${member.name} ${member.phone} ${member.seat}`.toLowerCase().includes(q));
	}, [data.members, q]);
	const expiring = data.members.filter((member) => {
		const left = daysLeft(member.expiry);
		return left > 0 && left <= 7;
	});
	const expired = data.members.filter((member) => !stillIn(member.expiry));
	const active = data.members.filter((member) => daysLeft(member.expiry) > 7).length;
	const pending = data.payments.filter((payment) => payment.status === "Pending");
	const books = (0, import_react.useMemo)(() => booksOf(data.payments), [data.payments]);
	const filled = (0, import_react.useMemo)(() => {
		const seats = {
			Morning: 0,
			Afternoon: 0,
			Evening: 0,
			Night: 0
		};
		const seen = /* @__PURE__ */ new Set();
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
	const today = (/* @__PURE__ */ new Date()).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric"
	});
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
	async function handlePasswordSignIn(event) {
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
			if (msg.includes("auth/operation-not-allowed")) setAuthError("Firebase Console mein Email/Password provider abhi enable nahi hai.");
			else if (msg.includes("auth/invalid-credential") || msg.includes("auth/wrong-password") || msg.includes("auth/user-not-found")) {
				if (!rawId.includes("@")) setAuthError("Admin ID ya password galat hai. Pehli baar setup ke liye 'Sign in with Google' se login karke Settings mein Admin ID activate karein.");
				else setAuthError("Email ID ya password galat hai.");
			} else setAuthError(msg);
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
				if (!current.emailVerified) setAuthError("Email abhi verify nahi hua hai. Inbox/Spam check karke link open karein.");
			}
		} catch (err) {
			setAuthError(err instanceof Error ? err.message : "Verification check failed");
		} finally {
			setSigningIn(false);
		}
	}
	if (!authReady || !shown) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DeskSplash, {});
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative grid min-h-svh place-items-center overflow-hidden bg-[#12110e] px-6 py-8 text-[#f6f3ec]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(196,163,90,0.18),transparent_58%)]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative w-full max-w-sm rounded-3xl border border-[#c4a35a]/30 bg-[#1a1814] p-7 text-center shadow-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: "/favicon.svg",
					alt: "",
					className: "mx-auto size-16 rounded-2xl shadow-[0_0_0_1px_rgba(196,163,90,0.45)]"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-5 text-[11px] font-medium tracking-[0.3em] text-[#c4a35a]",
					children: "NAMRATA STUDY LIBRARY"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-2 text-2xl font-semibold",
					children: "Admin Desk Login"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-[#cfc6b8]",
					children: "Apne admin ID aur password se login karein."
				}),
				authError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 rounded-xl bg-rose-950/60 px-3 py-2 text-xs text-rose-200",
					children: authError
				}) : null,
				authInfo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 rounded-xl bg-emerald-950/60 px-3 py-2 text-xs text-emerald-200",
					children: authInfo
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handlePasswordSignIn,
					className: "mt-5 space-y-3 text-left",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs text-[#cfc6b8]",
							children: ["Admin ID ya Email", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: loginEmail,
								onChange: (event) => setLoginEmail(event.target.value),
								placeholder: "namrataadmin",
								autoComplete: "username",
								className: "mt-1 w-full rounded-xl border border-[#c4a35a]/25 bg-[#12110e] px-3 py-2.5 text-sm text-white outline-none focus:border-[#c4a35a]"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs text-[#cfc6b8]",
							children: ["Password", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative mt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: showPassword ? "text" : "password",
									value: loginPassword,
									onChange: (event) => setLoginPassword(event.target.value),
									placeholder: "••••••••",
									autoComplete: "current-password",
									className: "w-full rounded-xl border border-[#c4a35a]/25 bg-[#12110e] px-3 py-2.5 pr-14 text-sm text-white outline-none focus:border-[#c4a35a]"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setShowPassword((value) => !value),
									className: "absolute inset-y-0 right-2 px-2 text-xs text-[#c4a35a]",
									children: showPassword ? "Hide" : "Show"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: signingIn,
							className: "w-full rounded-xl bg-[#c4a35a] px-4 py-3 text-sm font-semibold text-[#12110e] disabled:opacity-60",
							children: signingIn ? "Logging in..." : "Login"
						}),
						loginEmail.includes("@") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: signingIn,
							onClick: handleResetPassword,
							className: "block w-full text-center text-xs text-[#c4a35a] underline disabled:opacity-60",
							children: "Password set / reset karein"
						}) : null
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "my-4 flex items-center gap-3 text-xs text-[#cfc6b8]/70",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-px flex-1 bg-[#c4a35a]/20" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "ya" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-px flex-1 bg-[#c4a35a]/20" })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: signingIn,
					onClick: handleGoogleSignIn,
					className: "w-full rounded-xl border border-[#c4a35a]/40 bg-white/5 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60",
					children: "Sign in with Google"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: "mt-4 inline-block text-xs text-[#cfc6b8] underline",
					children: "Library homepage par wapas jaayein"
				})
			]
		})]
	});
	const isCustomAdminId = Boolean(user.email?.toLowerCase().endsWith(`@${ADMIN_ID_DOMAIN}`));
	if (!isAdmin && !user.emailVerified && !isCustomAdminId) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "relative grid min-h-svh place-items-center overflow-hidden bg-[#12110e] px-6 text-[#f6f3ec]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative w-full max-w-sm rounded-3xl border border-[#c4a35a]/30 bg-[#1a1814] p-7 text-center shadow-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] font-medium tracking-[0.3em] text-[#c4a35a]",
					children: "EMAIL VERIFICATION"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-2 text-2xl font-semibold",
					children: "Email Verify Karein"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-sm text-[#cfc6b8]",
					children: [
						"Security ke liye ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-white",
							children: user.email ?? user.uid
						}),
						" ko verify karna zaroori hai."
					]
				}),
				authError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 rounded-xl bg-rose-950/60 px-3 py-2 text-xs text-rose-200",
					children: authError
				}) : null,
				authInfo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 rounded-xl bg-emerald-950/60 px-3 py-2 text-xs text-emerald-200",
					children: authInfo
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 space-y-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: signingIn,
							onClick: handleCheckVerified,
							className: "w-full rounded-xl bg-[#c4a35a] px-4 py-3 text-sm font-semibold text-[#12110e] disabled:opacity-60",
							children: "Maine verify kar liya — Continue"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: signingIn,
							onClick: handleResendVerification,
							className: "w-full rounded-xl border border-[#c4a35a]/40 bg-white/5 px-4 py-2.5 text-sm text-white disabled:opacity-60",
							children: "Verification email bhejein"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => signOut(auth),
							className: "w-full rounded-xl border border-white/15 px-4 py-2.5 text-xs text-[#cfc6b8]",
							children: "Sign out"
						})
					]
				})
			]
		})
	});
	if (!isAdmin) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "relative grid min-h-svh place-items-center overflow-hidden bg-[#12110e] px-6 text-[#f6f3ec]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative w-full max-w-sm rounded-3xl border border-[#c4a35a]/30 bg-[#1a1814] p-7 text-center shadow-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] font-medium tracking-[0.3em] text-[#c4a35a]",
					children: "ACCESS RESTRICTED"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-2 text-2xl font-semibold",
					children: "Admin Permission Nahi Hai"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-sm text-[#cfc6b8]",
					children: [
						"Signed in as ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-white",
							children: formatAdminIdLabel(user.email) || user.uid
						}),
						". Yeh account admin ke liye authorized nahi hai."
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => signOut(auth),
					className: "mt-6 w-full rounded-xl bg-[#c4a35a] px-4 py-3 text-sm font-semibold text-[#12110e]",
					children: "Doosre account se login karein"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: "mt-4 inline-block text-xs text-[#cfc6b8] underline",
					children: "Library homepage par wapas jaayein"
				})
			]
		})
	});
	if (!ready) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DeskSplash, {});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DeskContext.Provider, {
		value: configOf(data.config),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "desk-bg min-h-svh text-[#1a1814]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					className: `fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-[#c4a35a]/25 bg-[#12110e] text-[#cfc6b8] ${menu ? "" : "hidden lg:flex"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 px-5 py-5 text-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "size-6" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block font-semibold",
								children: "Namrata Library"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-xs text-slate-400",
								children: "Admin Panel"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
							className: "flex-1 space-y-1 px-3",
							children: NAV.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setView(item.id);
									setMenu(false);
								},
								className: `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${view === item.id ? "bg-[#c4a35a] text-[#12110e]" : "hover:bg-white/5"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, { className: "size-4" }),
									item.label,
									item.id === "notifications" && expiring.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "ml-auto grid size-5 place-items-center rounded-full bg-rose-500 text-[10px] text-white",
										children: expiring.length
									}) : null
								]
							}, item.id))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "m-3 flex items-center gap-3 rounded-2xl bg-white/5 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "grid size-10 place-items-center rounded-full bg-[#c4a35a] text-sm font-semibold text-[#12110e]",
								children: "AD"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block truncate text-sm text-white",
									children: user.displayName || formatAdminIdLabel(user.email) || "Admin"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-0.5 flex items-center gap-3 text-xs text-slate-400",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: "/",
										className: "hover:text-white",
										children: "Library"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => signOut(auth),
										className: "flex items-center gap-1 hover:text-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-3" }), " Sign out"]
									})]
								})]
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:pl-64",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
							className: "sticky top-0 z-20 flex items-center gap-3 border-b border-[#e4ddd2] bg-[#fffdf8]/95 px-4 py-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "rounded-lg border px-3 py-2 text-sm lg:hidden",
									onClick: () => setMenu((open) => !open),
									children: "Menu"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2 text-slate-500",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: query,
										onChange: (event) => setQuery(event.target.value),
										placeholder: "Search by name, phone, seat no...",
										className: "w-full bg-transparent text-sm text-slate-800 outline-none"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "hidden items-center gap-2 rounded-xl border px-3 py-2 text-sm text-slate-600 lg:flex",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "size-4" }),
										" ",
										today
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									className: "relative shrink-0 rounded-xl border p-2",
									onClick: () => setView("notifications"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "size-4" }), expiring.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-rose-500 text-[10px] text-white",
										children: Math.min(expiring.length, 9)
									}) : null]
								}),
								view === "trash" ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setView("trash"),
									className: "relative inline-flex shrink-0 items-center gap-1.5 rounded-xl border bg-[#12110e] px-2.5 py-2 text-xs text-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "hidden sm:inline",
											children: "Bin"
										}),
										(data.trash ?? []).length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-rose-600 text-[10px]",
											children: data.trash.length
										}) : null
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex gap-2 overflow-x-auto border-b border-[#e4ddd2] bg-[#fffdf8] px-3 py-2 lg:hidden",
							children: NAV.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setView(item.id),
								className: `inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${view === item.id ? "bg-[#12110e] text-[#f6f3ec]" : "border border-[#e4ddd2] bg-[#fffdf8]"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, { className: "size-3.5" }), item.label]
							}, item.id))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
							className: "space-y-4 p-4",
							children: [
								adminUsersLoaded && adminUsers.length === 0 && view !== "settings" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c4a35a]/45 bg-[#fffdf8] px-4 py-3 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[#1a1814]",
										children: [
											"Apna custom ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Admin ID aur Password" }),
											" activate karne ke liye Settings kholein."
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setView("settings"),
										className: "rounded-xl bg-[#12110e] px-3 py-1.5 text-xs font-medium text-[#f6f3ec]",
										children: "Settings kholein"
									})]
								}) : null,
								view === "guide" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Guide, { onOpen: setView }) : null,
								view === "dashboard" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dashboard, {
									active,
									expiring,
									expired,
									pending,
									payments: data.payments,
									books,
									seats: filled,
									onRemind: remind,
									onRenew: (member) => {
										setRenewId(member.id);
										setView("members");
									},
									onVerify: verify,
									onView: setView,
									members: data.members
								}) : null,
								view === "members" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Members, {
									members: data.members,
									query: q,
									payments: data.payments,
									onAdd: (member, payment) => {
										commit((current) => ({
											...current,
											members: [member, ...current.members],
											payments: payment ? [payment, ...current.payments] : current.payments
										}), payment ? `${member.name} added · ${payment.status === "Pending" ? `Pending ${rupee(payment.amount)}` : `${rupee(payment.amount)} ${payment.mode}`}` : `${member.name} added on seat ${member.seat}`);
										if (payment?.status === "Confirmed") setSlip(slipOf(member, payment));
									},
									onRemove: removeMember,
									onRenew: renew,
									renewId,
									onReceipt: (member, payment) => setSlip(slipOf(member, payment)),
									former: data.former ?? []
								}) : null,
								view === "seats" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Seats, {
									members: data.members,
									payments: data.payments,
									onMove: moveSeat,
									onSave: saveStudent
								}) : null,
								view === "shifts" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shifts, { seats: filled }) : null,
								view === "payments" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Payments, {
									payments: data.payments,
									books,
									onVerify: verify,
									onRemove: removePayment,
									onCash: (payment) => {
										commit((current) => ({
											...current,
											payments: [payment, ...current.payments]
										}), `${payment.mode} ${rupee(payment.amount)} recorded for ${payment.name}`);
										const member = data.members.find((item) => payFor(item, payment));
										if (payment.status === "Confirmed" && member) setSlip(slipOf(member, payment));
									}
								}) : null,
								view === "renewals" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Renewals, {
									expiring,
									expired,
									former: data.former ?? [],
									onRemind: remind,
									onRenew: (member) => {
										setRenewId(member.id);
										setView("members");
									}
								}) : null,
								view === "notifications" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notifications, {
									expiring,
									expired,
									pending,
									onRemind: remind,
									onVerify: verify
								}) : null,
								view === "whatsapp" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsApp, {
									members: [...data.members].sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry)),
									text: waText,
									onText: setWaText,
									onSend: (member) => remind(member, waText)
								}) : null,
								view === "reports" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reports, {
									books,
									members: data.members,
									seats: filled
								}) : null,
								view === "settings" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SettingsView, {
									currentUser: user,
									adminUsers,
									onRefreshAdmins: async () => {
										const rows = await listAdminUsers();
										setAdminUsers(rows);
										setAdminUsersLoaded(true);
									},
									onNotify: note,
									onSave: (config) => {
										commit((current) => ({
											...current,
											config: {
												...config,
												at: Date.now()
											}
										}), "Settings save ho gayi. Dono phone par yeh lagegi.");
									}
								}) : null,
								view === "trash" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecycleBin, {
									items: data.trash ?? [],
									onRestore: restoreTrash,
									onPurge: purgeTrash
								}) : null
							]
						})
					]
				}),
				toast ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#0f172a] px-4 py-2 text-sm text-white",
					children: toast
				}) : null,
				slip ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, {
					slip,
					onClose: () => setSlip(null)
				}) : null
			]
		})
	});
}
function Guide({ onOpen }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "rounded-2xl bg-[#12110e] p-5 text-[#f6f3ec]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs tracking-[0.2em] text-[#c4a35a]",
					children: "NAMRATA STUDY LIBRARY"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-2 text-2xl font-semibold",
					children: "Admin kaise chalta hai"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-[#cfc6b8]",
					children: "Yeh desk sab phone par ek hai. Ek jagah member add ya delete karoge, baaki logon ko bhi wahi dikhega. Thodi der, kareeb 8 second, lag sakti hai."
				})
			]
		}), [
			{
				title: "Dashboard",
				icon: LayoutDashboard,
				view: "dashboard",
				lines: [
					"Yahan poora hisaab ek nazar mein hai.",
					"Overall paisa = ab tak ka Cash + UPI. Pending usme nahi hai.",
					"Is mahine alag likha hai. Neeche cards member, seat aur fees dikhate hain."
				]
			},
			{
				title: "Naya admission",
				icon: Users,
				view: "members",
				lines: [
					"Members kholo. Add New Member dabao.",
					"Naam, 10 digit phone, shift, khali seat, date aur fees bharo.",
					"Save ke baad receipt khulegi. WhatsApp ya PDF se student ko de do.",
					"Full seat ya same phone dobara save nahi hoga."
				]
			},
			{
				title: "Seat",
				icon: Armchair,
				view: "seats",
				lines: [
					"Shift: Morning, Afternoon, Evening, 12 hour, 15 hour, ya All.",
					"Har shift ki apni seat hoti hai. Hara chair khali hai, laal full hai.",
					"Chair dabao. Wahi se seat ya shift badal sakte ho, ya khali chair par kisi member ko baitha sakte ho."
				]
			},
			{
				title: "Shift",
				icon: Clock,
				view: "shifts",
				lines: [
					"Morning 6 se 11. Afternoon 11 se 4.",
					"Evening 4 se 9. Night 9 se subah 6.",
					"Ek seat chaaron shift mein alag hai."
				]
			},
			{
				title: "Paisa",
				icon: CreditCard,
				view: "payments",
				lines: [
					"Payments mein Cash ya UPI save karo. Pending tab jab paisa baad mein aaye.",
					"Verify dabane par Pending, Paid ban jaata hai aur overall mein judta hai.",
					"Paid is mahine ke payment par dikhta hai. Purana payment naya month Paid nahi banata."
				]
			},
			{
				title: "Renew aur khatam",
				icon: Calendar,
				view: "renewals",
				lines: [
					"Month jis date ko pura hota hai, us din ke baad Expired.",
					"Renew sirf nayi date lagata hai. Nayi fees alag se Payments mein save karo.",
					"7 din bache hon to Notifications aur WhatsApp se yaad dila sakte ho."
				]
			},
			{
				title: "WhatsApp",
				icon: MessageCircle,
				view: "whatsapp",
				lines: [
					"Message mein {name}, {date}, {seat} usi member ka ho jaata hai.",
					"WhatsApp dabao. Chat khulegi. Aakhri Send aapko dabana hai.",
					"Library ka number 93413 77075 hai."
				]
			},
			{
				title: "PDF aur Excel",
				icon: Wallet,
				view: "reports",
				lines: [
					"Reports mein mahina chuno.",
					"Us mahine jinhone admission liya, woh sab apne aap list mein aate hain.",
					"Download PDF ya Excel dabao."
				]
			},
			{
				title: "Delete",
				icon: Trash2,
				view: "trash",
				lines: [
					"Delete turant gayab nahi karta. Naam Recycle Bin mein jaata hai.",
					"Bin upar bell ke paas hai. Wapas lao se dubara aa jaata hai.",
					"1 mahine baad bin se apne aap hat jaata hai. Abhi hatao se turant mitta hai."
				]
			}
		].map((step) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
					className: "flex items-center gap-2 font-semibold",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(step.icon, { className: "size-4 text-[#7a5a24]" }), step.title]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-2 space-y-1 text-sm text-slate-600",
					children: step.lines.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: line }, line))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => onOpen(step.view),
					className: "mt-3 rounded-lg bg-[#12110e] px-3 py-1.5 text-xs text-[#f6f3ec]",
					children: "Kholo"
				})
			]
		}, step.title))]
	});
}
function Stat({ label, value, hint, tone }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4 text-[#1a1814]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "flex items-center gap-2 text-sm font-medium",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatIcon, { label }), label]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-3xl font-semibold",
				children: value
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-xs opacity-70",
				children: hint
			})
		]
	});
}
function StatIcon({ label }) {
	const name = label.toLowerCase();
	const Icon = name.includes("member") ? Users : name.includes("seat") || name.includes("fill") ? Armchair : name.includes("expir") || name.includes("month") ? Calendar : name.includes("cash") || name.includes("upi") || name.includes("collected") || name.includes("pending") ? Wallet : BookOpen;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4 text-[#7a5a24]" });
}
function Dashboard(props) {
	const pie = [
		{
			label: "Active",
			value: props.active,
			color: "#12110e"
		},
		{
			label: "Expiring Soon",
			value: props.expiring.length,
			color: "#c4a35a"
		},
		{
			label: "Expired",
			value: props.expired.length,
			color: "#7a5a24"
		},
		{
			label: "Pending Payment",
			value: props.pending.length,
			color: "#e4ddd2"
		}
	];
	const total = pie.reduce((sum, item) => sum + item.value, 0) || 1;
	let cursor = 0;
	const gradient = pie.map((item) => {
		const start = cursor / total * 100;
		cursor += item.value;
		return `${item.color} ${start}% ${cursor / total * 100}%`;
	}).join(", ");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "rounded-2xl bg-[#12110e] p-5 text-[#f6f3ec]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-300",
					children: "Overall paisa"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-4xl font-semibold",
					children: rupee(props.books.total)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 text-sm text-slate-300",
					children: [
						"Cash ",
						rupee(props.books.cash),
						" + UPI ",
						rupee(props.books.upi),
						" = ",
						rupee(props.books.total)
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm text-slate-400",
					children: [
						"Is mahine ",
						rupee(props.books.monthTotal),
						" · Pending ",
						rupee(props.books.pendingAmount),
						" abhi total mein nahi hai"
					]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "grid gap-3 sm:grid-cols-2 xl:grid-cols-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Members",
					value: String(props.active + props.expiring.length + props.expired.length),
					hint: "Active students",
					tone: "bg-blue-50 text-blue-950"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Seats",
					value: String(SEATS),
					hint: "In each of the 4 shifts",
					tone: "bg-emerald-50 text-emerald-950"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Expiring in 7 Days",
					value: String(props.expiring.length),
					hint: "Need renewal soon",
					tone: "bg-amber-50 text-amber-950"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Expired Members",
					value: String(props.expired.length),
					hint: "Membership expired",
					tone: "bg-rose-50 text-rose-950"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Cash collected",
					value: rupee(props.books.cash),
					hint: `${props.books.cashCount} confirmed`,
					tone: "bg-cyan-50 text-cyan-950"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "UPI collected",
					value: rupee(props.books.upi),
					hint: `${props.books.upiCount} confirmed`,
					tone: "bg-violet-50 text-violet-950"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Overall collected",
					value: rupee(props.books.total),
					hint: "Cash + UPI, real records",
					tone: "bg-sky-50 text-sky-950"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Pending payments",
					value: rupee(props.books.pendingAmount),
					hint: `${props.books.pendingCount} not confirmed yet`,
					tone: "bg-rose-50 text-rose-950"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "grid gap-3 xl:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
				title: "Membership Expiring Soon (Next 7 Days)",
				tone: "border-amber-300",
				action: "View All",
				onAction: () => props.onView("renewals"),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "space-y-2 text-sm",
					children: props.expiring.slice(0, 5).map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center justify-between gap-2 border-t border-amber-100 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block font-medium",
							children: member.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs text-slate-500",
							children: [
								placeText(member),
								" · ",
								pretty(member.expiry),
								" · ",
								daysLeft(member.expiry),
								" din"
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => props.onRemind(member),
							className: "shrink-0 rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white",
							children: "Remind"
						})]
					}, member.id))
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
				title: "Expired Members",
				tone: "border-rose-300",
				action: "View All",
				onAction: () => props.onView("renewals"),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "space-y-2 text-sm",
					children: props.expired.slice(0, 5).map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center justify-between gap-2 border-t border-rose-100 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block font-medium",
							children: member.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs text-slate-500",
							children: [
								placeText(member),
								" · ",
								pretty(member.expiry)
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => props.onRenew(member),
							className: "shrink-0 rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white",
							children: "Edit"
						})]
					}, member.id))
				})
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "grid gap-3 xl:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
				title: "Recent Payments (Last 10)",
				action: "View All",
				onAction: () => props.onView("payments"),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PayTable, {
					payments: props.payments.slice(0, 5),
					onVerify: props.onVerify
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
				title: "Pending Payment Confirmation",
				tone: "border-emerald-200",
				action: "View All",
				onAction: () => props.onView("payments"),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PayTable, {
					payments: props.pending.slice(0, 5),
					onVerify: props.onVerify
				})
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "grid gap-3 lg:grid-cols-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-semibold",
						children: "Seat Occupancy (Shift Wise)"
					}), SHIFTS.map((shift) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "min-w-0",
									children: [shift.id, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-xs text-slate-400",
										children: shift.time
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [Math.round(props.seats[shift.id] / SEATS * 100), "%"] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-1 h-2 rounded-full bg-slate-100",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `h-2 rounded-full ${shift.bar}`,
									style: { width: `${props.seats[shift.id] / SEATS * 100}%` }
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500",
								children: [
									props.seats[shift.id],
									" / ",
									SEATS
								]
							})
						]
					}, shift.id))]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-semibold",
						children: "Membership Status"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 flex items-center gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "size-28 rounded-full",
							style: { background: `conic-gradient(${gradient})` }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
							className: "space-y-1 text-sm",
							children: [pie.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mr-2 inline-block size-2 rounded-full",
									style: { background: item.color }
								}),
								item.label,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: item.value })
							] }, item.label)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: ["Total ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: total })] })]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-semibold",
						children: "Quick Actions"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 grid gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => props.onView("members"),
								className: "rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-white",
								children: "Add New Member"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => props.onView("payments"),
								className: "rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-white",
								children: "Record Cash Payment"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => props.onView("whatsapp"),
								className: "rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-[#f6f3ec]",
								children: "Send WhatsApp Reminder"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => props.onView("seats"),
								className: "rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-[#f6f3ec]",
								children: "Manage Seats"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => downloadAdmissions(props.members, dayStamp(0).slice(0, 7)),
								className: "rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-[#f6f3ec]",
								children: "Is mahine ke saare admission PDF"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => downloadAdmissionsExcel(props.members, dayStamp(0).slice(0, 7)),
								className: "rounded-xl bg-[#12110e] px-3 py-3 text-left text-sm text-[#f6f3ec]",
								children: "Is mahine ka admission Excel"
							})
						]
					})]
				})
			]
		})
	] });
}
function Panel({ title, children, tone = "border-slate-200", action, onAction }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: `rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4 text-[#1a1814]`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-2 flex items-center justify-between gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "font-semibold",
				children: title
			}), action ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onAction,
				className: "rounded-lg border px-2 py-1 text-xs",
				children: action
			}) : null]
		}), children]
	});
}
function PayTable({ payments, onVerify, onRemove }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
		className: "text-sm",
		children: [payments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
			className: "text-slate-500",
			children: "Koi payment nahi hai."
		}) : null, payments.map((payment) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
			className: "flex items-center justify-between gap-2 border-t border-slate-100 py-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block font-medium",
					children: payment.name
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-xs text-slate-500",
					children: [
						rupee(payment.amount),
						" · ",
						payment.mode,
						" · ",
						pretty(payment.date),
						" · ",
						payment.status
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "flex shrink-0 gap-1",
				children: [payment.status === "Pending" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => onVerify(payment),
					className: "rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white",
					children: "Verify"
				}) : null, onRemove ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => onRemove(payment),
					className: "rounded-lg bg-rose-600 px-2 py-1 text-xs text-white",
					children: "Delete"
				}) : null]
			})]
		}, payment.id))]
	});
}
function Members({ members, query, payments, onAdd, onRemove, onRenew, onReceipt, renewId, former }) {
	const [open, setOpen] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)("");
	const [renewFor, setRenewFor] = (0, import_react.useState)(renewId);
	const [plan, setPlan] = (0, import_react.useState)({
		start: dayStamp(0),
		months: "1",
		expiry: addMonth(dayStamp(0)),
		picks: {
			Morning: true,
			Afternoon: false,
			Evening: false,
			Night: false
		},
		seats: {
			Morning: "1",
			Afternoon: "1",
			Evening: "1",
			Night: "1"
		}
	});
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		phone: "",
		picks: {
			Morning: true,
			Afternoon: false,
			Evening: false,
			Night: false
		},
		seats: {
			Morning: "1",
			Afternoon: "1",
			Evening: "1",
			Night: "1"
		},
		plan: "Morning",
		joined: dayStamp(0),
		months: "1",
		expiry: addMonth(dayStamp(0)),
		amount: "",
		pay: "Cash"
	});
	function beginRenew(member) {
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
				Night: holds.some((hold) => hold.shift === "Night")
			},
			seats: {
				Morning: String(holds.find((hold) => hold.shift === "Morning")?.seat ?? 1),
				Afternoon: String(holds.find((hold) => hold.shift === "Afternoon")?.seat ?? 1),
				Evening: String(holds.find((hold) => hold.shift === "Evening")?.seat ?? 1),
				Night: String(holds.find((hold) => hold.shift === "Night")?.seat ?? 1)
			}
		});
	}
	(0, import_react.useEffect)(() => {
		if (renewId == null) return;
		const member = members.find((item) => item.id === renewId);
		if (member) beginRenew(member);
	}, [renewId]);
	function submit(event) {
		event.preventDefault();
		const phone = form.phone.replace(/\D/g, "").slice(-10);
		const holds = SHIFTS.map((item) => item.id).filter((shift) => form.picks[shift]).map((shift) => ({
			shift,
			seat: Number(form.seats[shift])
		}));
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
		const member = withHolds({
			id: Date.now(),
			name: form.name.trim(),
			phone,
			seat: holds[0].seat,
			shift: holds[0].shift,
			joined: form.joined,
			expiry: form.expiry
		}, holds);
		onAdd(member, amount > 0 ? {
			id: member.id + 1,
			name: member.name,
			phone,
			amount,
			mode: form.pay === "UPI" ? "UPI" : "Cash",
			date: form.joined,
			status: form.pay === "Pending" ? "Pending" : "Confirmed"
		} : null);
		setError("");
		setForm({
			name: "",
			phone: "",
			picks: {
				Morning: true,
				Afternoon: false,
				Evening: false,
				Night: false
			},
			seats: {
				Morning: "1",
				Afternoon: "1",
				Evening: "1",
				Night: "1"
			},
			plan: "Morning",
			joined: dayStamp(0),
			months: "1",
			expiry: addMonth(dayStamp(0)),
			amount: "",
			pay: "Cash"
		});
	}
	const field = "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm";
	const desk = useDesk();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-semibold",
					children: "Members"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setOpen((value) => !value),
					className: "inline-flex items-center gap-1 rounded-xl bg-[#12110e] px-3 py-2 text-sm text-white",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " Add New Member"]
				})]
			}),
			open ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: submit,
				className: "mt-4 grid gap-3 sm:grid-cols-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-slate-600",
						children: ["Full Name", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							required: true,
							placeholder: "Full name",
							value: form.name,
							onChange: (event) => setForm({
								...form,
								name: event.target.value
							}),
							className: `mt-1 ${field}`
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-slate-600",
						children: ["Phone Number", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							required: true,
							inputMode: "numeric",
							placeholder: "10-digit phone",
							value: form.phone,
							onChange: (event) => setForm({
								...form,
								phone: event.target.value
							}),
							className: `mt-1 ${field}`
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-slate-600",
						children: [
							"Select Shift",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: form.plan,
								onChange: (event) => {
									const plan = event.target.value;
									const seat = form.seats.Morning;
									setForm({
										...form,
										plan,
										...applyPlan(plan, seat, desk.plans)
									});
								},
								className: `mt-1 ${field}`,
								children: desk.plans.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: item.id,
									children: item.label
								}, item.id))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-1 block text-xs text-slate-400",
								children: desk.plans.find((item) => item.id === form.plan)?.time
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-slate-600",
						children: ["Select Seat", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: form.seats.Morning,
							onChange: (event) => setForm({
								...form,
								...applyPlan(form.plan, event.target.value, desk.plans)
							}),
							className: `mt-1 ${field}`,
							children: Array.from({ length: SEATS }, (_, index) => {
								const seat = index + 1;
								const taken = (desk.plans.find((item) => item.id === form.plan) ?? desk.plans[0]).shifts.some((shift) => seatTaken(members, shift, seat));
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: seat,
									children: [
										"Seat ",
										seat,
										taken ? " (taken)" : ""
									]
								}, seat);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-slate-600",
						children: ["Plan", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: form.months,
							onChange: (event) => setForm({
								...form,
								months: event.target.value,
								expiry: addMonths(form.joined, Number(event.target.value) || 1)
							}),
							className: `mt-1 ${field}`,
							children: Array.from({ length: 12 }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: index + 1,
								children: index + 1 === 12 ? "1 Year" : `${index + 1} Month${index === 0 ? "" : "s"}`
							}, index + 1))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-slate-600",
						children: ["Joining Date", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							required: true,
							type: "date",
							value: form.joined,
							onChange: (event) => setForm({
								...form,
								joined: event.target.value,
								expiry: event.target.value ? addMonths(event.target.value, Number(form.months) || 1) : form.expiry
							}),
							className: `mt-1 ${field}`
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-slate-600",
						children: ["Expiry Date", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							required: true,
							type: "date",
							value: form.expiry,
							onChange: (event) => setForm({
								...form,
								expiry: event.target.value
							}),
							className: `mt-1 ${field}`
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-slate-600",
						children: ["Amount", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							placeholder: "Amount",
							value: form.amount,
							onChange: (event) => setForm({
								...form,
								amount: event.target.value
							}),
							className: `mt-1 ${field}`
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-slate-600",
						children: ["Payment Mode", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: form.pay,
							onChange: (event) => setForm({
								...form,
								pay: event.target.value
							}),
							className: `mt-1 ${field}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Cash" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "UPI" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Pending" })
							]
						})]
					}),
					error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-rose-600 sm:col-span-2",
						children: error
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: "rounded-xl bg-[#12110e] py-3 text-white sm:col-span-2",
						children: "Save Member"
					})
				]
			}) : null,
			members.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-slate-500",
				children: "Abhi koi member nahi hai. Upar form bhar ke Save Member dabao."
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-4 space-y-2 text-sm",
				children: members.filter((member) => !query || `${member.name} ${member.phone} ${member.seat}`.toLowerCase().includes(query)).map((member) => {
					const active = stillIn(member.expiry);
					const start = monthBefore(member.expiry);
					const mine = payments.filter((payment) => payFor(member, payment));
					const confirmed = mine.filter((payment) => payment.status === "Confirmed" && payment.date >= start).sort((a, b) => b.date.localeCompare(a.date))[0];
					const waiting = mine.find((payment) => payment.status === "Pending" && payment.date >= start);
					const paid = confirmed ? `Paid · ${pretty(confirmed.date)}` : waiting ? "Pending" : "Due";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-xl border border-slate-100 px-3 py-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "flex flex-wrap items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium",
											children: member.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "rounded-full bg-[#c4a35a] px-2 py-0.5 text-[11px] font-semibold text-[#12110e]",
											children: planName(member, desk.plans)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-1 block text-xs text-slate-500",
										children: member.phone
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-1 flex flex-wrap gap-1",
										children: places(member).map((hold) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "rounded-full border border-[#e4ddd2] px-2 py-0.5 text-[11px]",
											children: [
												hold.shift,
												" · seat ",
												hold.seat
											]
										}, hold.shift))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "mt-1 block text-xs text-slate-500",
										children: [
											monthSpan(member.joined || start, member.expiry),
											" month · ",
											pretty(member.expiry),
											" · ",
											active ? "month pura is din" : "month pura ho gaya"
										]
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `shrink-0 rounded-full px-2 py-0.5 text-xs ${active ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`,
									children: active ? "Active" : "Expired"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: confirmed ? "text-emerald-700" : "text-amber-700",
									children: paid
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex gap-1",
									children: [
										confirmed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => onReceipt(member, confirmed),
											className: "rounded-lg border border-[#12110e] px-2 py-1 text-xs",
											children: "Receipt"
										}) : null,
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => renewFor === member.id ? setRenewFor(null) : beginRenew(member),
											className: "rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white",
											children: "Edit"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => onRemove(member),
											className: "rounded-lg bg-rose-600 px-2 py-1 text-xs text-white",
											children: "Delete"
										})
									]
								})]
							}),
							renewFor === member.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								className: "mt-3 space-y-2 border-t border-[#e4ddd2] pt-3",
								onSubmit: (event) => {
									event.preventDefault();
									const holds = SHIFTS.filter((item) => plan.picks[item.id]).map((item) => ({
										shift: item.id,
										seat: Number(plan.seats[item.id])
									}));
									if (onRenew(member, {
										joined: plan.start,
										expiry: plan.expiry,
										holds
									})) setRenewFor(null);
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: "Aaj ki date apne aap hai. 10 din baad aaya ho to date badal do. Seat wahi ya koi aur."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "text-xs text-slate-600",
											children: ["Nayi shuruaat", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "date",
												value: plan.start,
												onChange: (event) => setPlan({
													...plan,
													start: event.target.value,
													expiry: addMonths(event.target.value, Number(plan.months) || 1)
												}),
												className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-2 py-1.5"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "text-xs text-slate-600",
											children: ["Kitne month", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 1,
												max: 12,
												value: plan.months,
												onChange: (event) => setPlan({
													...plan,
													months: event.target.value,
													expiry: addMonths(plan.start, Number(event.target.value) || 1)
												}),
												className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-2 py-1.5"
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block text-xs text-slate-600",
										children: ["Expiry", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											value: plan.expiry,
											onChange: (event) => setPlan({
												...plan,
												expiry: event.target.value
											}),
											className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-2 py-1.5"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid gap-2 sm:grid-cols-2",
										children: SHIFTS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "rounded-xl border border-[#e4ddd2] p-2 text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "flex items-center gap-2 font-medium",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: plan.picks[item.id],
													onChange: () => setPlan({
														...plan,
														picks: {
															...plan.picks,
															[item.id]: !plan.picks[item.id]
														}
													})
												}), item.id]
											}), plan.picks[item.id] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: plan.seats[item.id],
												onChange: (event) => setPlan({
													...plan,
													seats: {
														...plan.seats,
														[item.id]: event.target.value
													}
												}),
												className: "mt-1 w-full rounded-lg border border-[#e4ddd2] px-2 py-1",
												children: Array.from({ length: SEATS }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
													value: index + 1,
													children: ["Seat ", index + 1]
												}, index + 1))
											}) : null]
										}, item.id))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "rounded-xl bg-[#12110e] px-3 py-2 text-xs text-[#f6f3ec]",
										children: "Save"
									})
								]
							}) : null
						]
					}, member.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "mt-6 text-sm font-semibold",
				children: "Expired members"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-xs text-slate-500",
				children: "List se hata diye gaye student yahan rehte hain. Seat kisi aur ko de do, naam yahan se nahi mita."
			}),
			former.filter((member) => !query || `${member.name} ${member.phone}`.toLowerCase().includes(query)).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-slate-500",
				children: "Abhi koi expired record nahi hai."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 space-y-2 text-sm",
				children: former.filter((member) => !query || `${member.name} ${member.phone}`.toLowerCase().includes(query)).map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "rounded-xl border border-[#e4ddd2] px-3 py-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium",
								children: member.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "rounded-full bg-rose-100 px-2 py-0.5 text-[11px] text-rose-700",
								children: "Expired"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 block text-xs text-slate-500",
							children: member.phone
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "mt-1 block text-xs text-slate-500",
							children: [
								placeText(member),
								" · ",
								pretty(member.expiry)
							]
						})
					]
				}, member.id))
			})
		]
	});
}
function Seats({ members, payments, onMove, onSave }) {
	const [shift, setShift] = (0, import_react.useState)("Morning");
	const [picked, setPicked] = (0, import_react.useState)(null);
	const [who, setWho] = (0, import_react.useState)("");
	const [nextSeat, setNextSeat] = (0, import_react.useState)("1");
	const [nextShift, setNextShift] = (0, import_react.useState)("Morning");
	const [error, setError] = (0, import_react.useState)("");
	const [editing, setEditing] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)({
		name: "",
		phone: "",
		joined: dayStamp(0),
		expiry: addMonth(dayStamp(0)),
		months: "1",
		fee: "0",
		address: "Jamui, Bihar",
		picks: {
			Morning: true,
			Afternoon: false,
			Evening: false,
			Night: false
		},
		seats: {
			Morning: "1",
			Afternoon: "1",
			Evening: "1",
			Night: "1"
		}
	});
	const sitting = /* @__PURE__ */ new Map();
	const waiting = /* @__PURE__ */ new Map();
	for (const member of members) {
		const hold = places(member).find((item) => item.shift === shift);
		if (!hold) continue;
		if (stillIn(member.expiry)) sitting.set(hold.seat, member);
		else if (held(member.expiry) && !sitting.has(hold.seat)) waiting.set(hold.seat, member);
	}
	const full = sitting.size;
	const parked = [...waiting.keys()].filter((seat) => !sitting.has(seat)).length;
	const empty = SEATS - full - parked;
	const chosen = picked ? sitting.get(picked) ?? waiting.get(picked) : void 0;
	const people = members.filter((member) => stillIn(member.expiry));
	const desk = useDesk();
	function openSeat(seat) {
		const member = sitting.get(seat) ?? waiting.get(seat);
		const hold = member ? places(member).find((item) => item.shift === shift) : void 0;
		setPicked(seat);
		setError("");
		setEditing(false);
		setNextSeat(String(hold?.seat ?? seat));
		setNextShift(hold?.shift ?? shift);
		setWho(member ? String(member.id) : "");
		if (!member) return;
		const holds = places(member);
		const joined = member.joined || monthBefore(member.expiry);
		const paid = payments.filter((payment) => payment.status === "Confirmed" && payFor(member, payment)).reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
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
				Night: holds.some((item) => item.shift === "Night")
			},
			seats: {
				Morning: String(holds.find((item) => item.shift === "Morning")?.seat ?? seat),
				Afternoon: String(holds.find((item) => item.shift === "Afternoon")?.seat ?? seat),
				Evening: String(holds.find((item) => item.shift === "Evening")?.seat ?? seat),
				Night: String(holds.find((item) => item.shift === "Night")?.seat ?? seat)
			}
		});
	}
	function saveStudent(event) {
		event.preventDefault();
		if (!chosen) return;
		const holds = SHIFTS.filter((item) => draft.picks[item.id]).map((item) => ({
			shift: item.id,
			seat: Number(draft.seats[item.id])
		}));
		const ok = onSave(chosen, {
			name: draft.name,
			phone: draft.phone,
			joined: draft.joined,
			expiry: draft.expiry,
			fee: Number(draft.fee) || 0,
			holds,
			address: draft.address
		});
		setError(ok ? "" : "Save nahi hua. Upar wala message dekho.");
	}
	function save(event) {
		event.preventDefault();
		const member = chosen ?? people.find((item) => String(item.id) === who);
		const seat = Number(nextSeat);
		if (!member) {
			setError("Pehle member chuno.");
			return;
		}
		if (!onMove(member, seat, nextShift, chosen ? shift : void 0)) {
			setError(`Seat ${seat} ${nextShift} full hai.`);
			return;
		}
		setError("");
		setShift(nextShift);
		setPicked(seat);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
				className: "flex items-center gap-2 text-lg font-semibold",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Armchair, { className: "size-5 text-[#7a5a24]" }), " Seat Management"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-slate-500",
				children: "Chair dabao. Student ki saari detail yahin dikhegi, aur yahin se edit hogi."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex flex-wrap gap-2 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-white",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Armchair, { className: "size-3.5" }),
							" ",
							shift,
							" full ",
							full
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1 rounded-lg bg-[#c4a35a] px-3 py-1 text-[#12110e]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Armchair, { className: "size-3.5" }),
							" Expire ",
							parked
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-1 text-emerald-800",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Armchair, { className: "size-3.5" }),
							" Khali ",
							empty
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2",
				children: SHIFTS.map((item) => {
					const takenNow = new Set(members.filter((member) => stillIn(member.expiry)).flatMap((member) => places(member).filter((hold) => hold.shift === item.id).map((hold) => hold.seat)));
					const paused = new Set(members.filter((member) => held(member.expiry)).flatMap((member) => places(member).filter((hold) => hold.shift === item.id && !takenNow.has(hold.seat)).map((hold) => hold.seat))).size;
					const count = takenNow.size;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setShift(item.id);
							setPicked(null);
						},
						className: `flex w-full flex-col items-start gap-1 rounded-2xl border p-3 text-left ${shift === item.id ? "border-[#c4a35a] bg-[#fffdf8]" : "border-[#e4ddd2]"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex items-center gap-2 font-semibold",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-4 text-[#7a5a24]" }),
									" ",
									desk.shifts.find((row) => row.id === item.id)?.label ?? item.id
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm text-slate-500",
								children: desk.shifts.find((row) => row.id === item.id)?.time ?? item.time
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "mt-1 flex gap-2 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "rounded-full bg-rose-600 px-2 py-0.5 text-white",
										children: ["Full ", count]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "rounded-full bg-[#c4a35a] px-2 py-0.5 text-[#12110e]",
										children: ["Expire ", paused]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800",
										children: ["Khali ", SEATS - count - paused]
									})
								]
							})
						]
					}, item.id);
				})
			}),
			picked && chosen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 overflow-y-auto bg-[#efeae2] p-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto w-full max-w-lg pb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setPicked(null);
							setEditing(false);
						},
						className: "mb-3 rounded-full bg-white px-4 py-2 text-sm font-medium",
						children: "Close"
					}), !editing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "overflow-hidden rounded-3xl bg-white shadow-lg",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
								className: "flex items-center gap-3 bg-[#12110e] px-4 py-5 text-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "grid size-14 shrink-0 place-items-center rounded-full bg-[#c4a35a]/20 text-[#c4a35a]",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "size-7" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate text-2xl font-semibold",
											children: chosen.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm text-slate-300",
											children: [
												"Seat ",
												String(picked).padStart(2, "0"),
												" · NL",
												String(picked).padStart(3, "0")
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `shrink-0 rounded-full px-3 py-1 text-sm font-medium ${stillIn(chosen.expiry) ? "bg-emerald-700 text-white" : "bg-[#c4a35a] text-[#12110e]"}`,
										children: stillIn(chosen.expiry) ? "Active" : "Expire"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-x-4 gap-y-6 p-5",
								children: [
									["Phone", chosen.phone],
									["Address", chosen.address || "Jamui, Bihar"],
									["Shift", desk.plans.find((plan) => plan.shifts.length === places(chosen).length && plan.shifts.every((item) => places(chosen).some((hold) => hold.shift === item)))?.time || places(chosen).map((hold) => hold.shift).join(", ")],
									["Plan", `${monthSpan(chosen.joined || monthBefore(chosen.expiry), chosen.expiry)} Month`],
									["Admission", pretty(chosen.joined || monthBefore(chosen.expiry))],
									["Expiry", pretty(chosen.expiry)],
									["Fees", `${rupee(payments.filter((payment) => payment.status === "Confirmed" && payFor(chosen, payment)).reduce((sum, payment) => sum + Number(payment.amount || 0), 0))} · ${payments.some((payment) => payment.status === "Confirmed" && payFor(chosen, payment)) ? "Paid" : "Due"}`],
									["Photo", "Optional"]
								].map(([label, value]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-slate-400",
									children: label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xl font-semibold leading-tight",
									children: value
								})] }, label))
							}),
							held(chosen.expiry) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "px-5 text-sm text-[#7a5a24]",
								children: "Plan expire hai. Seat gold rahegi, jab tak aap kisi aur ko na do."
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2 p-5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setEditing(true),
									className: "rounded-xl border border-[#12110e] py-3 text-base font-medium",
									children: "Edit Profile"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										const today = dayStamp(0);
										setDraft({
											...draft,
											joined: today,
											months: "1",
											expiry: addMonth(today)
										});
										setEditing(true);
									},
									className: "rounded-xl bg-emerald-700 py-3 text-base font-semibold text-white",
									children: "Renew Plan"
								})]
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: saveStudent,
						className: "space-y-3 rounded-3xl bg-white p-4 text-sm shadow-lg",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-medium",
								children: [
									"Seat ",
									picked,
									" · ",
									chosen.name,
									" · ",
									held(chosen.expiry) ? "expire, seat gold hai" : `${places(chosen).length} shift`,
									" · ",
									draft.months,
									" month"
								]
							}),
							held(chosen.expiry) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#7a5a24]",
								children: "Kisi aur ko mat do. Month badha ke Save student dabao, seat wapas isi ki ho jaayegi."
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block text-slate-600",
								children: ["Naam", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: draft.name,
									onChange: (event) => setDraft({
										...draft,
										name: event.target.value
									}),
									className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block text-slate-600",
								children: ["Mobile", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: draft.phone,
									onChange: (event) => setDraft({
										...draft,
										phone: event.target.value
									}),
									className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block text-slate-600",
								children: ["Address", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: draft.address,
									onChange: (event) => setDraft({
										...draft,
										address: event.target.value
									}),
									className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-slate-600",
										children: ["Fee di", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 0,
											value: draft.fee,
											onChange: (event) => setDraft({
												...draft,
												fee: event.target.value
											}),
											className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-slate-600",
										children: ["Nayi shuruaat", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											value: draft.joined,
											onChange: (event) => setDraft({
												...draft,
												joined: event.target.value,
												expiry: addMonths(event.target.value, Number(draft.months) || 1)
											}),
											className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-slate-600",
										children: ["Kitne month", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 1,
											max: 12,
											value: draft.months,
											onChange: (event) => {
												const months = event.target.value;
												setDraft({
													...draft,
													months,
													expiry: addMonths(draft.joined, Number(months) || 1)
												});
											},
											className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500",
								children: [
									pretty(draft.joined),
									" se ",
									pretty(draft.expiry),
									" tak"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid gap-2 sm:grid-cols-2",
								children: SHIFTS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-[#e4ddd2] p-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2 font-medium",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: draft.picks[item.id],
											onChange: () => setDraft({
												...draft,
												picks: {
													...draft.picks,
													[item.id]: !draft.picks[item.id]
												}
											})
										}), item.id]
									}), draft.picks[item.id] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: draft.seats[item.id],
										onChange: (event) => setDraft({
											...draft,
											seats: {
												...draft.seats,
												[item.id]: event.target.value
											}
										}),
										className: "mt-2 w-full rounded-xl border border-[#e4ddd2] px-3 py-2",
										children: Array.from({ length: SEATS }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: index + 1,
											children: ["Seat ", index + 1]
										}, index + 1))
									}) : null]
								}, item.id))
							}),
							error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-rose-600",
								children: error
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setEditing(false),
								className: "rounded-xl border border-[#e4ddd2] px-4 py-2",
								children: "Back"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "rounded-xl bg-[#12110e] px-4 py-2 text-[#f6f3ec]",
								children: "Save student"
							})
						]
					})]
				})
			}) : null,
			picked && !chosen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: save,
				className: "mt-4 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] p-3 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-medium",
						children: [
							"Seat ",
							picked,
							" khali hai"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-3 block text-slate-600",
						children: ["Member", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: who,
							onChange: (event) => setWho(event.target.value),
							className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Chuno"
							}), people.map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: member.id,
								children: [
									member.name,
									" · ",
									placeText(member)
								]
							}, member.id))]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 grid gap-2 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-slate-600",
							children: ["Seat", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: nextSeat,
								onChange: (event) => setNextSeat(event.target.value),
								className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2",
								children: Array.from({ length: SEATS }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: index + 1,
									children: ["Seat ", index + 1]
								}, index + 1))
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-slate-600",
							children: ["Shift", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: nextShift,
								onChange: (event) => setNextShift(event.target.value),
								className: "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2",
								children: SHIFTS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: item.id,
									children: item.id
								}, item.id))
							})]
						})]
					}),
					error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-rose-600",
						children: error
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: "mt-3 rounded-xl bg-[#12110e] px-4 py-2 text-[#f6f3ec]",
						children: "Save seat"
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 grid grid-cols-6 gap-1.5",
				children: Array.from({ length: SEATS }, (_, index) => {
					const seat = index + 1;
					const member = sitting.get(seat) ?? waiting.get(seat);
					const parkedSeat = Boolean(member) && waiting.has(seat) && !sitting.has(seat);
					const first = member?.name.split(" ")[0] ?? "";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => openSeat(seat),
						title: member ? member.name : "Khali",
						className: `flex min-h-[4.6rem] flex-col items-center justify-center rounded-md px-0.5 py-1 text-center leading-none ${parkedSeat ? "bg-[#c4a35a] text-[#12110e]" : member ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"} ${picked === seat ? "ring-2 ring-[#12110e]" : ""}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Armchair, { className: "size-3.5" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-bold",
								children: seat
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-1 line-clamp-2 w-full text-[10px] font-medium leading-tight",
								children: member ? first : "खाली"
							})
						]
					}, seat);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 flex flex-wrap gap-3 text-xs text-slate-600",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-2.5 rounded-sm bg-emerald-600" }), " खाली सीट"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-2.5 rounded-sm bg-rose-600" }), " भरी हुई सीट"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-2.5 rounded-sm bg-[#c4a35a]" }), " expire"]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
						className: "text-sm font-semibold",
						children: ["Full seats · ", shift]
					}),
					full === 0 && parked === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-slate-500",
						children: "Is shift ki saari seats khali hain."
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "mt-2 grid gap-1 text-sm sm:grid-cols-2",
						children: [[...sitting.entries()].sort((a, b) => a[0] - b[0]).map(([seat, member]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Armchair, { className: "size-4 text-rose-600" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"Seat ",
									seat,
									" · ",
									member.name
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "rounded-full bg-[#c4a35a] px-2 py-0.5 text-[11px] font-semibold text-[#12110e]",
									children: [places(member).length, " shift"]
								})
							]
						}, member.id)), [...waiting.entries()].filter(([seat]) => !sitting.has(seat)).sort((a, b) => a[0] - b[0]).map(([seat, member]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Armchair, { className: "size-4 text-[#7a5a24]" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"Seat ",
									seat,
									" · ",
									member.name
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "rounded-full bg-[#c4a35a] px-2 py-0.5 text-[11px] font-semibold text-[#12110e]",
									children: "Expire"
								})
							]
						}, `hold-${member.id}`))]
					})
				]
			})
		]
	});
}
function Shifts({ seats }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		className: "grid gap-3 sm:grid-cols-2 xl:grid-cols-4",
		children: SHIFTS.map((shift) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-semibold",
					children: shift.id
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-3xl font-semibold",
					children: [
						seats[shift.id],
						" / ",
						SEATS
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500",
					children: shift.time
				})
			]
		}, shift.id))
	});
}
function Payments({ payments, books, onVerify, onCash, onRemove }) {
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		phone: "",
		amount: "1000",
		mode: "Cash",
		status: "Confirmed"
	});
	const [error, setError] = (0, import_react.useState)("");
	function submit(event) {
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
			status: form.status
		});
		setError("");
		setForm({
			name: "",
			phone: "",
			amount: "1000",
			mode: "Cash",
			status: "Confirmed"
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-lg font-semibold",
				children: "Payments"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-slate-500",
				children: [
					"Overall ",
					rupee(books.total),
					" · Cash ",
					rupee(books.cash),
					" + UPI ",
					rupee(books.upi)
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: submit,
				className: "mt-3 grid gap-2 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						required: true,
						placeholder: "Name",
						value: form.name,
						onChange: (event) => setForm({
							...form,
							name: event.target.value
						}),
						className: "rounded-xl border px-3 py-2"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						placeholder: "Phone",
						value: form.phone,
						onChange: (event) => setForm({
							...form,
							phone: event.target.value
						}),
						className: "rounded-xl border px-3 py-2"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 1,
						value: form.amount,
						onChange: (event) => setForm({
							...form,
							amount: event.target.value
						}),
						className: "rounded-xl border px-3 py-2"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: form.mode,
						onChange: (event) => setForm({
							...form,
							mode: event.target.value
						}),
						className: "rounded-xl border px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Cash" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "UPI" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: form.status,
						onChange: (event) => setForm({
							...form,
							status: event.target.value
						}),
						className: "rounded-xl border px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Confirmed" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Pending" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: "rounded-xl bg-[#12110e] text-white",
						children: "Save payment"
					})
				]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-rose-600",
				children: error
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PayTable, {
					payments,
					onVerify,
					onRemove
				})
			})
		]
	});
}
function Renewals({ expiring, expired, former, onRemind, onRenew }) {
	const gone = former.filter((member) => !expired.some((item) => item.id === member.id));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-3 xl:grid-cols-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
			title: "Expiring soon",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "space-y-2 text-sm",
				children: [expiring.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "text-slate-500",
					children: "Koi membership 7 din mein khatam nahi ho rahi."
				}) : null, expiring.map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-center justify-between gap-2 border-b border-slate-100 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						member.name,
						" · ",
						placeText(member),
						" · ",
						daysLeft(member.expiry),
						" days"
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onRemind(member),
						className: "rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white",
						children: "Remind"
					})]
				}, member.id))]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
			title: "Expired",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "space-y-2 text-sm",
				children: [
					expired.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "text-slate-500",
						children: "Koi expired member nahi hai."
					}) : null,
					expired.map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center justify-between gap-2 border-b border-slate-100 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							member.name,
							" · ",
							placeText(member)
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onRenew(member),
							className: "rounded-lg bg-[#12110e] px-2 py-1 text-xs text-[#f6f3ec]",
							children: "Edit"
						})]
					}, member.id)),
					gone.map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "border-b border-slate-100 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "block",
							children: [
								member.name,
								" · ",
								placeText(member),
								" · ",
								pretty(member.expiry)
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-slate-500",
							children: "List se hata diya. Seat ab kisi aur ki ho sakti hai."
						})]
					}, member.id))
				]
			})
		})]
	});
}
function Notifications({ expiring, expired, pending, onRemind, onVerify }) {
	const empty = expiring.length + expired.length + pending.length === 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-lg font-semibold",
				children: "Notifications"
			}),
			empty ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4 text-sm text-slate-500",
				children: "Abhi koi alert nahi. Jab kisi ka month 7 din mein khatam ho, membership expire ho, ya payment pending ho, yahan dikhega."
			}) : null,
			expiring.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-amber-200 bg-white p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "font-semibold",
					children: "7 din mein khatam"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-3 space-y-2 text-sm",
					children: expiring.map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center justify-between gap-2 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							member.name,
							" · ",
							pretty(member.expiry),
							" · ",
							daysLeft(member.expiry),
							" din"
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onRemind(member),
							className: "rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white",
							children: "WhatsApp"
						})]
					}, member.id))
				})]
			}) : null,
			expired.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-rose-200 bg-white p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "font-semibold",
					children: "Expired"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-3 space-y-2 text-sm",
					children: expired.map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2",
						children: [
							member.name,
							" · month ",
							pretty(member.expiry),
							" ko pura ho gaya"
						]
					}, member.id))
				})]
			}) : null,
			pending.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-violet-200 bg-white p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "font-semibold",
					children: "Payment pending"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-3 space-y-2 text-sm",
					children: pending.map((payment) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center justify-between gap-2 rounded-xl border border-[#e4ddd2] bg-[#fffdf8] px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							payment.name,
							" · ",
							rupee(payment.amount)
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onVerify(payment),
							className: "rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white",
							children: "Verify"
						})]
					}, payment.id))
				})]
			}) : null
		]
	});
}
function WhatsApp({ members, text, onText, onSend }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-lg font-semibold",
				children: "WhatsApp"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-slate-500",
				children: [
					"Library number ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "93413 77075" }),
					" se reminder jaayega. Message yahan bhara rehta hai. WhatsApp dabao, phir Send."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
				value: text,
				onChange: (event) => onText(event.target.value),
				className: "mt-3 w-full rounded-xl border px-3 py-2",
				rows: 3
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "mt-3 space-y-2 text-sm",
				children: [members.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "text-slate-500",
					children: "Pehle Members mein naam aur phone add karo. Phir yahan se reminder jaayega."
				}) : null, members.map((member) => {
					const left = daysLeft(member.expiry);
					const tag = left <= 0 ? "Expired" : left <= 7 ? `${left} din baaki` : "Active";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block font-medium",
							children: member.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-slate-500",
							children: [
								member.phone,
								" · ",
								pretty(member.expiry),
								" · ",
								tag
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onSend(member),
							className: "shrink-0 rounded-lg bg-[#12110e] px-3 py-2 text-xs text-white",
							children: "WhatsApp"
						})]
					}, member.id);
				})]
			})
		]
	});
}
function joinDate(member) {
	return member.joined || monthBefore(member.expiry);
}
function pdfText(value) {
	return value.replace(/[^\x20-\x7E]/g, " ").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}
function makePdf(lines) {
	const size = 40;
	const source = lines.length ? lines : ["No members"];
	const chunks = [];
	for (let index = 0; index < source.length; index += size) chunks.push(source.slice(index, index + size));
	const fontId = 3;
	const objects = [];
	const pageIds = [];
	chunks.forEach((chunk, index) => {
		const pageId = 4 + index * 2;
		const streamId = pageId + 1;
		pageIds.push(pageId);
		const body = [
			"BT",
			"/F1 11 Tf",
			"48 800 Td",
			"16 TL",
			...chunk.map((line) => `(${pdfText(line).slice(0, 95)}) Tj T*`),
			"ET"
		].join("\n");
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
function admissionsIn(members, month) {
	return members.filter((member) => joinDate(member).startsWith(month)).sort((a, b) => joinDate(a).localeCompare(joinDate(b)) || a.name.localeCompare(b.name));
}
function downloadAdmissionsExcel(members, month) {
	const joined = admissionsIn(members, month);
	const cell = (value) => `"${String(value).replace(/"/g, "\"\"")}"`;
	const csv = `\uFEFF${[[
		"No",
		"Name",
		"Phone",
		"Seat",
		"Shift",
		"Joined",
		"Month end",
		"Status"
	], ...joined.map((member, index) => [
		index + 1,
		member.name,
		member.phone,
		member.seat,
		placeText(member),
		pretty(joinDate(member)),
		pretty(member.expiry),
		stillIn(member.expiry) ? "Active" : "Expired"
	])].map((row) => row.map(cell).join(",")).join("\n")}`;
	const file = new Blob([csv], { type: "text/csv;charset=utf-8" });
	const url = URL.createObjectURL(file);
	const link = document.createElement("a");
	link.href = url;
	link.download = `namrata-admissions-${month}.csv`;
	link.click();
	URL.revokeObjectURL(url);
}
function downloadAdmissions(members, month) {
	const joined = admissionsIn(members, month);
	const lines = [
		"Namrata Study Library, Jamui",
		`Admissions in ${(/* @__PURE__ */ new Date(`${month}-01T12:00:00`)).toLocaleDateString("en-GB", {
			month: "long",
			year: "numeric"
		})}`,
		`Total: ${joined.length}`,
		"",
		"No.  Name                    Phone        Seat  Shift       Joined",
		...joined.map((member, index) => {
			const name = member.name.padEnd(22, " ").slice(0, 22);
			return `${String(index + 1).padStart(2, " ")}   ${name}  ${member.phone.padEnd(12, " ")}  ${placeText(member)}  ${pretty(joinDate(member))}`;
		})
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
function Reports({ members, books, seats }) {
	const [month, setMonth] = (0, import_react.useState)(() => dayStamp(0).slice(0, 7));
	const joined = admissionsIn(members, month);
	const label = (/* @__PURE__ */ new Date(`${month}-01T12:00:00`)).toLocaleDateString("en-GB", {
		month: "long",
		year: "numeric"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-semibold",
					children: "Members joined"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-slate-500",
					children: "Is mahine jinhone admission liya, woh sab apne aap PDF mein aate hain. Naam alag se chunne ki zaroorat nahi."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "month",
							value: month,
							onChange: (event) => setMonth(event.target.value),
							className: "rounded-xl border border-[#e4ddd2] px-3 py-2"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => downloadAdmissions(members, month),
							className: "rounded-xl bg-[#12110e] px-4 py-2 text-sm text-[#f6f3ec]",
							children: "Download PDF"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => downloadAdmissionsExcel(members, month),
							className: "rounded-xl border border-[#12110e] px-4 py-2 text-sm",
							children: "Excel"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-3xl font-semibold",
					children: joined.length
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500",
					children: label
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "mt-3 space-y-2 text-sm",
					children: [joined.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "text-slate-500",
						children: "Is mahine koi naya member nahi hai."
					}) : null, joined.map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex justify-between gap-2 border-t border-[#e4ddd2] py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: member.name }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-slate-500",
							children: [
								pretty(joinDate(member)),
								" · ",
								placeText(member)
							]
						})]
					}, member.id))]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-3 sm:grid-cols-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Overall collected",
					value: rupee(books.total),
					hint: "Cash + UPI from real payments",
					tone: "bg-white"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "This month",
					value: rupee(books.monthTotal),
					hint: "Confirmed this month",
					tone: "bg-white"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Cash",
					value: rupee(books.cash),
					hint: `${books.cashCount} payments`,
					tone: "bg-white"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "UPI",
					value: rupee(books.upi),
					hint: `${books.upiCount} payments`,
					tone: "bg-white"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Still pending",
					value: rupee(books.pendingAmount),
					hint: `${books.pendingCount} not in the total`,
					tone: "bg-white"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Members on roll",
					value: String(members.length),
					hint: "Saved on this desk",
					tone: "bg-white"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Morning fill",
					value: `${seats.Morning}/${SEATS}`,
					hint: "6:00 am – 12:00 pm",
					tone: "bg-white"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Night fill",
					value: `${seats.Night}/${SEATS}`,
					hint: "9:00 pm – 6:00 am",
					tone: "bg-white"
				})
			]
		})]
	});
}
function RecycleBin({ items, onRestore, onPurge }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-lg font-semibold",
				children: "Recycle Bin"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-slate-500",
				children: "Delete kiya hua yahan aata hai. 1 mahine baad apne aap hamesha ke liye hat jaata hai. Usse pehle wapas la sakte ho."
			}),
			items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-slate-500",
				children: "Bin khali hai."
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-4 space-y-2 text-sm",
				children: items.map((item) => {
					const name = item.kind === "member" ? item.member?.name : item.payment?.name;
					const detail = item.kind === "member" && item.member ? placeText(item.member) : item.kind === "payment" ? rupee(item.payment?.amount ?? 0) : "";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block font-medium",
							children: name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-slate-500",
							children: [
								item.kind === "member" ? "Member" : "Payment",
								" · ",
								detail,
								" · delete ",
								pretty(item.deletedOn),
								" · ",
								pretty(addMonth(item.deletedOn)),
								" ko hat jaayega"
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => onRestore(item),
								className: "rounded-lg bg-[#12110e] px-2 py-1 text-xs text-white",
								children: "Wapas lao"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => onPurge(item),
								className: "rounded-lg bg-rose-600 px-2 py-1 text-xs text-white",
								children: "Abhi hatao"
							})]
						})]
					}, item.id);
				})
			})
		]
	});
}
function Receipt({ slip, onClose }) {
	function send() {
		const phone = slip.phone.replace(/\D/g, "").slice(-10);
		const text = `Namrata Study Library\nReceipt ${slip.no}\n${slip.name}\n${slip.shift}\nPaid ${rupee(slip.amount)} ${slip.mode}\n${pretty(slip.from)} se ${pretty(slip.till)} tak`;
		const url = `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
		if (!window.open(url, "_blank", "noopener,noreferrer")) window.location.href = url;
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 grid place-items-end bg-[#12110e]/45 p-3 sm:place-items-center",
		onClick: onClose,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "w-full max-w-sm rounded-2xl bg-[#fffdf8] p-5 text-[#1a1814] shadow-xl",
			onClick: (event) => event.stopPropagation(),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] tracking-[0.22em] text-[#c4a35a]",
					children: "NAMRATA STUDY LIBRARY"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-1 text-2xl font-semibold",
					children: "Receipt"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-slate-500",
					children: [slip.no, " · Jamui"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
					className: "mt-4 space-y-1.5 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "Name" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "font-medium",
								children: slip.name
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "Phone" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: slip.phone })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "Shifts" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "text-right",
								children: slip.shift
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "From" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: pretty(slip.from) })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "Till" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: pretty(slip.till) })]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-3xl font-semibold",
					children: rupee(slip.amount)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-slate-500",
					children: [
						slip.mode,
						" · paid ",
						pretty(slip.paidOn)
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 grid grid-cols-3 gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: send,
							className: "rounded-xl bg-[#12110e] py-2 text-xs text-[#f6f3ec]",
							children: "WhatsApp"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => downloadSlip(slip),
							className: "rounded-xl border border-[#12110e] py-2 text-xs",
							children: "PDF"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "rounded-xl border border-[#e4ddd2] py-2 text-xs",
							children: "Band"
						})
					]
				})
			]
		})
	});
}
function SettingsView({ currentUser, adminUsers, onRefreshAdmins, onNotify, onSave }) {
	const saved = useDesk();
	const [form, setForm] = (0, import_react.useState)(saved);
	const [newAdminId, setNewAdminId] = (0, import_react.useState)("");
	const [newAdminPass, setNewAdminPass] = (0, import_react.useState)("");
	const [adminBusy, setAdminBusy] = (0, import_react.useState)(false);
	const [adminMsg, setAdminMsg] = (0, import_react.useState)("");
	const [adminErr, setAdminErr] = (0, import_react.useState)("");
	const [myNewPass, setMyNewPass] = (0, import_react.useState)("");
	const field = "mt-1 w-full rounded-xl border border-[#e4ddd2] px-3 py-2";
	const hasPasswordProvider = currentUser.providerData.some((provider) => provider.providerId === "password");
	async function handleAddAdminId(event) {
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
	async function handleRemoveAdmin(uid, email) {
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
	async function handleChangeOwnPassword(event) {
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
			if (msg.includes("auth/requires-recent-login")) setAdminErr("Security ke liye ek baar Sign out karke dobara login karein, fir password badlein.");
			else setAdminErr(msg);
		} finally {
			setAdminBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-semibold",
					children: "Admin Login ID & Password"
				}),
				adminErr ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700",
					children: adminErr
				}) : null,
				adminMsg ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700",
					children: adminMsg
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleAddAdminId,
					className: "mt-3 grid gap-3 sm:grid-cols-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-sm text-slate-600",
							children: ["Admin ID", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: newAdminId,
								onChange: (event) => setNewAdminId(event.target.value),
								placeholder: "namrataadmin",
								className: field
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-sm text-slate-600",
							children: ["Password", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								value: newAdminPass,
								onChange: (event) => setNewAdminPass(event.target.value),
								placeholder: "Kam se kam 6 characters",
								className: field
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: adminBusy,
								className: "w-full rounded-xl bg-[#12110e] px-4 py-2.5 text-sm font-medium text-[#f6f3ec] disabled:opacity-60",
								children: adminBusy ? "Saving..." : "Activate Admin ID"
							})
						})
					]
				}),
				adminUsers.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-2 border-t border-[#e4ddd2] pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium uppercase tracking-wider text-slate-500",
						children: "Active Admin IDs"
					}), adminUsers.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 rounded-xl border border-[#e4ddd2] px-3 py-2 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-[#1a1814]",
							children: formatAdminIdLabel(item.email)
						}), item.uid === currentUser.uid ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-700",
							children: "Current"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: adminBusy,
							onClick: () => handleRemoveAdmin(item.uid, item.email),
							className: "text-xs text-rose-600 underline disabled:opacity-50",
							children: "Remove"
						})]
					}, item.uid))]
				}) : null,
				hasPasswordProvider ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleChangeOwnPassword,
					className: "mt-4 flex flex-wrap items-end gap-3 border-t border-[#e4ddd2] pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "min-w-[200px] flex-1 text-sm text-slate-600",
						children: [
							"Current ID (",
							formatAdminIdLabel(currentUser.email),
							") ka naya password",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								value: myNewPass,
								onChange: (event) => setMyNewPass(event.target.value),
								placeholder: "Naya password",
								className: field
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						disabled: adminBusy,
						className: "rounded-xl border border-[#12110e] px-4 py-2.5 text-sm font-medium text-[#12110e] disabled:opacity-60",
						children: "Password Update Karein"
					})]
				}) : null
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "space-y-4",
			onSubmit: (event) => {
				event.preventDefault();
				onSave(form);
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-semibold",
							children: "Library"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-slate-500",
							children: "Yahan se badloge to naya build nahi chahiye. Save ke baad site aur admin dono par lagega."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "mt-3 block text-sm text-slate-600",
							children: ["Phone", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: form.phone,
								onChange: (event) => setForm({
									...form,
									phone: event.target.value
								}),
								className: field
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "mt-3 block text-sm text-slate-600",
							children: ["Address", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: form.place,
								onChange: (event) => setForm({
									...form,
									place: event.target.value
								}),
								className: field
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-lg font-semibold",
						children: "Shift time"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 space-y-3",
						children: form.shifts.map((shift) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-2 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "text-sm text-slate-600",
								children: ["Naam", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: shift.label,
									onChange: (event) => setForm({
										...form,
										shifts: form.shifts.map((item) => item.id === shift.id ? {
											...item,
											label: event.target.value
										} : item)
									}),
									className: field
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "text-sm text-slate-600",
								children: ["Time", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: shift.time,
									onChange: (event) => setForm({
										...form,
										shifts: form.shifts.map((item) => item.id === shift.id ? {
											...item,
											time: event.target.value
										} : item)
									}),
									className: field
								})]
							})]
						}, shift.id))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-lg font-semibold",
						children: "Admission plans"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 space-y-3",
						children: form.plans.map((plan) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-[#e4ddd2] p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid gap-2 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "text-sm text-slate-600",
									children: ["Plan", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: plan.label,
										onChange: (event) => setForm({
											...form,
											plans: form.plans.map((item) => item.id === plan.id ? {
												...item,
												label: event.target.value
											} : item)
										}),
										className: field
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "text-sm text-slate-600",
									children: ["Time", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: plan.time,
										onChange: (event) => setForm({
											...form,
											plans: form.plans.map((item) => item.id === plan.id ? {
												...item,
												time: event.target.value
											} : item)
										}),
										className: field
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-2 flex flex-wrap gap-3 text-sm",
								children: form.shifts.map((shift) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: plan.shifts.includes(shift.id),
										onChange: () => {
											const shifts = plan.shifts.includes(shift.id) ? plan.shifts.filter((id) => id !== shift.id) : [...plan.shifts, shift.id];
											setForm({
												...form,
												plans: form.plans.map((item) => item.id === plan.id ? {
													...item,
													shifts
												} : item)
											});
										}
									}), shift.label]
								}, shift.id))
							})]
						}, plan.id))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "submit",
					className: "rounded-xl bg-[#12110e] px-4 py-3 text-[#f6f3ec]",
					children: "Save settings"
				})
			]
		})]
	});
}
function AdminPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminPanel, {});
}
export { AdminPage as component };
