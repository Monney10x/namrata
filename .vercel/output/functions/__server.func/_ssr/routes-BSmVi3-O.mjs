import { i as __toESM } from "../_runtime.mjs";
import { K as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Phone, c as Library, d as Cctv, f as BookOpen, h as AirVent, i as Send, l as GraduationCap, m as Armchair, n as Wifi, o as Menu, p as ArrowRight, s as MapPin, t as X, u as Clock } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BSmVi3-O.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var PLACE = "Near MBS Mall, Jhajha Bus Stand, Jamui, Bihar";
var PHONE = "9341377075";
var PHONE_PRETTY = "93413 77075";
var MAP = "https://www.google.com/maps/search/?api=1&query=MBS%20Mall%20Jhajha%20Bus%20Stand%20Jamui";
var PERKS = [
	{
		icon: Wifi,
		title: "High-speed Wi-Fi",
		detail: "For classes, tests, and the files you need at the desk."
	},
	{
		icon: Cctv,
		title: "CCTV security",
		detail: "The hall is on camera while you study."
	},
	{
		icon: Armchair,
		title: "Comfortable seating",
		detail: "Bright desks, and a chair you can use for a long paper."
	},
	{
		icon: AirVent,
		title: "AC and non-AC",
		detail: "Ask which row you want. Both are open."
	},
	{
		icon: Library,
		title: "A peaceful hall",
		detail: "Study, focus, discipline. That is the room."
	}
];
var NAV = [
	{
		href: "#home",
		label: "Home"
	},
	{
		href: "#letter",
		label: "The hall"
	},
	{
		href: "#facilities",
		label: "Facilities"
	},
	{
		href: "#gallery",
		label: "Gallery"
	},
	{
		href: "#fees",
		label: "Seats"
	},
	{
		href: "#contact",
		label: "Write to me"
	}
];
var PLANS = [
	{
		id: "day",
		name: "Day seat",
		length: "One day",
		detail: "Walk in if a desk is free. I keep a few for students who only need today."
	},
	{
		id: "month",
		name: "Monthly seat",
		length: "30 days",
		detail: "Your carrel, your lamp, the same quiet row. This is how most of my students stay."
	},
	{
		id: "season",
		name: "Exam season",
		length: "90 days",
		detail: "One desk through the whole paper cycle. I do not move you once the season starts."
	},
	{
		id: "year",
		name: "Full year",
		length: "12 months",
		detail: "For the student who treats this hall as their workplace. I hold the seat all year."
	}
];
var PHOTOS = [{
	src: "/library/real-reception-hd.jpg",
	alt: "Namrata Library reception desk and wall board",
	caption: "The front desk"
}, {
	src: "/library/real-hall-hd.jpg",
	alt: "The study hall with rows of desks and chairs",
	caption: "The study hall"
}];
var DAY = [
	{
		time: "6:00 am",
		title: "I open the shutters",
		detail: "Lights on, water filled, desks wiped before the first student."
	},
	{
		time: "8:00 am",
		title: "The hall fills",
		detail: "School and exam students take their own seats. I stop new talk at the door."
	},
	{
		time: "2:00 pm",
		title: "A quieter stretch",
		detail: "Good for long answers. I keep the fans low and the aisle clear."
	},
	{
		time: "11:00 pm",
		title: "I close",
		detail: "Last lamp off at night. The hall opens again before sunrise."
	}
];
var RULES = [
	{
		title: "One student, one desk",
		detail: "I do not double a seat. Your books stay where you left them."
	},
	{
		title: "Phones stay silent",
		detail: "Calls happen outside. Inside, the only sound I allow is pages."
	},
	{
		title: "No food on the carrel",
		detail: "Water is at my desk. Eat before you sit, not over your notes."
	},
	{
		title: "The row stays still",
		detail: "If you need to leave, you leave quietly. I will keep your place."
	}
];
var EMPTY = {
	name: "",
	phone: "",
	course: "Competitive exams",
	plan: "month",
	note: ""
};
function LibrarySite() {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [photo, setPhoto] = (0, import_react.useState)(null);
	const [form, setForm] = (0, import_react.useState)(EMPTY);
	const [error, setError] = (0, import_react.useState)("");
	const [sent, setSent] = (0, import_react.useState)(false);
	const [scrolled, setScrolled] = (0, import_react.useState)(false);
	const [progress, setProgress] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		const nodes = document.querySelectorAll(".reveal");
		const io = new IntersectionObserver((entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				entry.target.classList.add("in");
				io.unobserve(entry.target);
			}
		}, { threshold: .2 });
		nodes.forEach((node) => io.observe(node));
		return () => io.disconnect();
	}, []);
	(0, import_react.useEffect)(() => {
		const onScroll = () => {
			const top = window.scrollY;
			const height = document.documentElement.scrollHeight - window.innerHeight;
			setScrolled(top > 8);
			setProgress(height > 0 ? Math.min(100, top / height * 100) : 0);
		};
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, []);
	(0, import_react.useEffect)(() => {
		if (photo === null) return;
		const onKey = (event) => {
			if (event.key === "Escape") setPhoto(null);
			if (event.key === "ArrowRight") setPhoto((index) => index === null ? index : (index + 1) % PHOTOS.length);
			if (event.key === "ArrowLeft") setPhoto((index) => index === null ? index : (index + PHOTOS.length - 1) % PHOTOS.length);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [photo]);
	function choosePlan(id) {
		setForm((current) => ({
			...current,
			plan: id
		}));
		setSent(false);
		document.querySelector("#contact")?.scrollIntoView({ behavior: "smooth" });
	}
	function submit(event) {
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
		const entry = {
			...form,
			name,
			phone,
			at: (/* @__PURE__ */ new Date()).toISOString()
		};
		const previous = JSON.parse(localStorage.getItem("namrata-enquiries") || "[]");
		localStorage.setItem("namrata-enquiries", JSON.stringify([entry, ...previous].slice(0, 20)));
		setError("");
		setSent(true);
		setForm(EMPTY);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-svh bg-paper text-fg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-x-0 top-0 z-50 h-0.5 bg-ink/20",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-full bg-gold",
					style: { width: `${progress}%` }
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: `sticky top-0 z-40 border-b text-cream transition-colors duration-300 ${scrolled ? "border-white/10 bg-ink/95 backdrop-blur-md" : "border-transparent bg-ink"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: "#home",
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "grid size-10 place-items-center rounded-lg bg-gold text-ink",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, {
									className: "size-5",
									"aria-hidden": true
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "leading-tight",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block font-display text-lg tracking-wide",
									children: "Namrata"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-xs tracking-wide text-gold",
									children: "Study Library"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
							className: "hidden items-center gap-6 md:flex",
							"aria-label": "Primary",
							children: NAV.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: item.href,
								className: "text-sm text-mist transition-colors hover:text-gold",
								children: item.label
							}, item.href))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: `tel:+91${PHONE}`,
							className: "press hidden items-center gap-2 text-sm text-cream md:inline-flex",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
								className: "size-4 text-gold",
								"aria-hidden": true
							}), PHONE_PRETTY]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: "#contact",
							className: "press hidden rounded-full bg-gold px-4 py-2 text-sm font-medium text-ink md:inline-flex md:items-center md:gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, {
								className: "size-4",
								"aria-hidden": true
							}), "Write to me"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "press grid size-11 place-items-center rounded-full text-cream md:hidden",
							"aria-expanded": open,
							"aria-label": open ? "Close menu" : "Open menu",
							onClick: () => setOpen((value) => !value),
							children: open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `menu-panel md:hidden ${open ? "open" : ""}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						className: "border-t border-white/10 px-4 py-2",
						"aria-label": "Mobile",
						children: [NAV.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: item.href,
							className: "block py-3 text-base text-cream",
							onClick: () => setOpen(false),
							children: item.label
						}, item.href)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: `tel:+91${PHONE}`,
							className: "block py-3 text-base text-gold",
							onClick: () => setOpen(false),
							children: ["Call ", PHONE_PRETTY]
						})]
					}) })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					id: "home",
					className: "bg-ink text-cream",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-12 md:gap-12 md:py-16",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "order-2 md:order-1 md:col-span-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rise text-xs tracking-[0.22em] text-gold",
									children: "JHAJHA BUS STAND · JAMUI"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "hero-line mt-4 block h-px w-16 bg-gold" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "rise mt-5 font-display text-4xl leading-[1.05] sm:text-5xl",
									style: { animationDelay: "90ms" },
									children: "The desk is ready."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rise mt-4 max-w-sm text-base leading-relaxed text-mist",
									style: { animationDelay: "170ms" },
									children: "Come sit for ten minutes. If the hall feels right, the seat is yours."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rise mt-8 flex flex-wrap gap-3",
									style: { animationDelay: "250ms" },
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: "#letter",
										className: "press inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-5 py-3 font-medium text-ink",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Library, {
												className: "size-4",
												"aria-hidden": true
											}),
											"Walk the hall",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
												className: "size-4",
												"aria-hidden": true
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: `tel:+91${PHONE}`,
										className: "press inline-flex min-h-11 items-center gap-2 rounded-full border border-cream/40 px-5 py-3 font-medium text-cream",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
											className: "size-4",
											"aria-hidden": true
										}), PHONE_PRETTY]
									})]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "shot order-1 overflow-hidden rounded-card md:order-2 md:col-span-7",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: "/library/real-reception-hd.jpg",
								alt: "Namrata Library reception and the wall board",
								className: "hero-still aspect-[3/2] w-full object-cover"
							})
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					id: "letter",
					className: "mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 md:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "shot reveal overflow-hidden rounded-card",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: "/library/real-hall-hd.jpg",
							alt: "Rows of study desks in the hall",
							className: "aspect-[3/2] w-full object-contain"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "reveal",
						style: { transitionDelay: "80ms" },
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs tracking-wide text-gold-deep",
								children: "From the owner"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "mt-2 text-balance font-display text-3xl leading-snug md:text-4xl",
								children: "मैंने यह हॉल इसलिए रखा है।"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-4 text-base leading-relaxed text-fg",
								children: "Jamui में पढ़ाई के लिए एक शांत जगह चाहिए थी। इसलिए मैंने Namrata Study Library खोली, और आज भी खुद चलाती हूँ।"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-4 text-base leading-relaxed text-fg",
								children: "मैं फ्रंट डेस्क पर रहती हूँ, गलियारा देखती हूँ, और हर छात्र के लिए नियम एक जैसे रखती हूँ। बोर्ड हो या प्रतियोगी परीक्षा, सीट लेने से पहले एक घंटा बैठ कर देख लीजिए।"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-6 font-display text-2xl",
								children: "— Namrata"
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					id: "facilities",
					className: "mx-auto max-w-6xl px-4 pb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "reveal mb-8",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs tracking-wide text-gold-deep",
							children: "What you get"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-balance font-display text-3xl leading-snug md:text-4xl",
							children: "Admission is open"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-6",
						children: PERKS.map((perk, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: `lift reveal rounded-card border border-line bg-cream p-5 ${index < 3 ? "lg:col-span-2" : "lg:col-span-3"}`,
							style: { transitionDelay: `${index * 70}ms` },
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(perk.icon, {
									className: "size-5 text-gold-deep",
									"aria-hidden": true
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "mt-3 font-display text-2xl",
									children: perk.title
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 leading-relaxed text-muted",
									children: perk.detail
								})
							]
						}, perk.title))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "mx-auto grid max-w-6xl gap-12 px-4 py-16 md:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "reveal text-xs tracking-wide text-gold-deep",
							children: "A day with me"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "reveal text-balance font-display text-3xl leading-snug md:text-4xl",
							children: "6 in the morning to 11 at night"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
							className: "mt-8 space-y-6",
							children: DAY.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "reveal flex gap-4",
								style: { transitionDelay: `${index * 70}ms` },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "w-24 shrink-0 font-display text-xl text-gold-deep",
									children: item.time
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block font-medium",
									children: item.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mt-1 block text-sm leading-relaxed text-muted",
									children: item.detail
								})] })]
							}, item.time))
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "reveal text-xs tracking-wide text-gold-deep",
							children: "House rules"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "reveal text-balance font-display text-3xl leading-snug md:text-4xl",
							children: "What I ask of you"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-8 space-y-4",
							children: RULES.map((rule, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "reveal rounded-card border border-line bg-cream p-4",
								style: { transitionDelay: `${index * 70}ms` },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-medium",
									children: rule.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm leading-relaxed text-muted",
									children: rule.detail
								})]
							}, rule.title))
						})
					] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					id: "stats",
					className: "reveal bg-ink text-cream",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, {
										className: "mx-auto size-6 text-gold",
										"aria-hidden": true
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-display text-3xl",
										children: "Wi-Fi"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-mist",
										children: "High speed, at the desk"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cctv, {
										className: "mx-auto size-6 text-gold",
										"aria-hidden": true
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-display text-3xl",
										children: "CCTV"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-mist",
										children: "The hall stays watched"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
										className: "mx-auto size-6 text-gold",
										"aria-hidden": true
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-display text-3xl",
										children: "Jhajha"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-mist",
										children: "Bus stand, near MBS Mall"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AirVent, {
										className: "mx-auto size-6 text-gold",
										"aria-hidden": true
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-display text-3xl",
										children: "AC"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-mist",
										children: "And a non-AC row"
									})
								]
							})
						]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					id: "gallery",
					className: "mx-auto max-w-6xl px-4 py-20",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "reveal mb-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs tracking-wide text-gold-deep",
							children: "Look inside"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-balance font-display text-3xl leading-snug md:text-4xl",
							children: "The rooms I actually have"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
						children: PHOTOS.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "shot reveal press rounded-card text-left",
							style: { transitionDelay: `${index * 60}ms` },
							onClick: () => setPhoto(index),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: item.src,
								alt: item.alt,
								className: "aspect-[3/2] w-full object-contain"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-2 block text-sm text-muted",
								children: item.caption
							})]
						}, item.src))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					id: "fees",
					className: "bg-cream",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto max-w-6xl px-4 py-20",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "reveal",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs tracking-wide text-gold-deep",
									children: "Seats"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-balance font-display text-3xl leading-snug md:text-4xl",
									children: "Tell me how long you want to stay"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-3 max-w-xl leading-relaxed text-muted",
									children: "I quote the fee at the desk, after you have seen the seat. I will not put a wrong number on this page."
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-8 grid gap-4 md:grid-cols-2",
							children: PLANS.map((plan, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "lift reveal flex flex-col rounded-card border border-line bg-paper p-5",
								style: { transitionDelay: `${index * 70}ms` },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-display text-2xl",
											children: plan.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sm text-gold-deep",
											children: plan.length
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-3 flex-1 leading-relaxed text-muted",
										children: plan.detail
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										className: "press mt-5 inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium",
										onClick: () => choosePlan(plan.id),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Armchair, {
												className: "size-4 text-gold-deep",
												"aria-hidden": true
											}),
											"Ask me for this seat",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
												className: "size-4",
												"aria-hidden": true
											})
										]
									})
								]
							}, plan.id))
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					className: "bg-ink px-4 py-14 text-cream",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: "/library/poster-hd.jpg",
							alt: "Namrata Library admission poster. Near MBS Mall, Jhajha Bus Stand, Jamui. Mobile 9341377075.",
							className: "reveal mx-auto w-full max-w-md rounded-card"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "reveal",
							style: { transitionDelay: "90ms" },
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs tracking-[0.22em] text-gold",
									children: "ADMISSION OPEN"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "mt-3 font-display text-3xl leading-snug md:text-4xl",
									children: "Study. Focus. Discipline."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-4 max-w-md leading-relaxed text-mist",
									children: [
										"Wi-Fi, CCTV, comfortable seats, and both AC and non-AC rows. Find us at ",
										PLACE,
										"."
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: `tel:+91${PHONE}`,
									className: "press mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-5 py-3 font-medium text-ink",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
											className: "size-4",
											"aria-hidden": true
										}),
										"Call ",
										PHONE_PRETTY
									]
								})
							]
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					id: "contact",
					className: "mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "reveal",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs tracking-wide text-gold-deep",
								children: "Come in"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-balance font-display text-3xl leading-snug md:text-4xl",
								children: "Sit with me for ten minutes"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-4 leading-relaxed text-muted",
								children: [
									"The desk is at ",
									PLACE,
									". Call before you come and I will keep a seat to show you."
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
								className: "mt-6 space-y-3 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-start gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
											className: "mt-0.5 size-4 shrink-0 text-gold-deep",
											"aria-hidden": true
										}), PLACE]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-start gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
											className: "mt-0.5 size-4 shrink-0 text-gold-deep",
											"aria-hidden": true
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
											href: `tel:+91${PHONE}`,
											className: "font-medium",
											children: PHONE_PRETTY
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-start gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
											className: "mt-0.5 size-4 shrink-0 text-gold-deep",
											"aria-hidden": true
										}), "I open at 6 in the morning and close at 11 at night"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-start gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, {
											className: "mt-0.5 size-4 shrink-0 text-gold-deep",
											"aria-hidden": true
										}), "Boards, school work, and competitive exams"]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-6 flex flex-wrap gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: MAP,
									className: "press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-cream",
									target: "_blank",
									rel: "noreferrer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
										className: "size-4",
										"aria-hidden": true
									}), "Open the map"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "https://www.instagram.com/namratalibrary/",
									className: "press inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 py-3 text-sm font-medium",
									target: "_blank",
									rel: "noreferrer",
									children: "Instagram"
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: submit,
						className: "reveal rounded-card border border-line bg-cream p-5",
						style: { transitionDelay: "80ms" },
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-display text-2xl",
								children: "Write to me"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm text-muted",
								children: "I save this on your phone so you can show it at my desk."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-4 block text-sm",
								children: ["Name", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "mt-1 w-full rounded-xl border border-line bg-paper px-3 py-3",
									value: form.name,
									onChange: (event) => setForm({
										...form,
										name: event.target.value
									}),
									autoComplete: "name",
									required: true
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 block text-sm",
								children: ["Mobile", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "mt-1 w-full rounded-xl border border-line bg-paper px-3 py-3",
									value: form.phone,
									onChange: (event) => setForm({
										...form,
										phone: event.target.value
									}),
									inputMode: "numeric",
									autoComplete: "tel",
									placeholder: "10-digit number",
									required: true
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 block text-sm",
								children: ["Preparing for", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "mt-1 w-full rounded-xl border border-line bg-paper px-3 py-3",
									value: form.course,
									onChange: (event) => setForm({
										...form,
										course: event.target.value
									}),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Competitive exams" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Board exams" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "School studies" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "College" })
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 block text-sm",
								children: ["Seat", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									className: "mt-1 w-full rounded-xl border border-line bg-paper px-3 py-3",
									value: form.plan,
									onChange: (event) => setForm({
										...form,
										plan: event.target.value
									}),
									children: PLANS.map((plan) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: plan.id,
										children: plan.name
									}, plan.id))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 block text-sm",
								children: ["Note for me", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: "mt-1 w-full rounded-xl border border-line bg-paper px-3 py-3",
									rows: 3,
									value: form.note,
									onChange: (event) => setForm({
										...form,
										note: event.target.value
									})
								})]
							}),
							error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 text-sm text-gold-deep",
								children: error
							}) : null,
							sent ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 text-sm",
								children: "Saved. Show this to me when you walk in."
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								className: "press mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-5 py-3 font-medium text-ink",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, {
									className: "size-4",
									"aria-hidden": true
								}), "Leave a note"]
							})
						]
					})]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
				className: "bg-ink px-4 py-10 text-center text-sm text-mist",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-2xl text-cream",
						children: "Namrata Study Library"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2",
						children: PLACE
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: `tel:+91${PHONE}`,
							className: "text-gold",
							children: PHONE_PRETTY
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `veil fixed inset-0 z-50 grid place-items-center bg-ink/90 p-4 ${photo !== null ? "show" : "pointer-events-none"}`,
				role: "dialog",
				"aria-modal": "true",
				"aria-hidden": photo === null,
				"aria-label": photo === null ? "Photo" : PHOTOS[photo].alt,
				children: photo !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "press absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-cream text-ink",
						onClick: () => setPhoto(null),
						"aria-label": "Close photo",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "press absolute top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-cream text-ink",
						"aria-label": "Previous photo",
						onClick: () => setPhoto((index) => index === null ? index : (index + PHOTOS.length - 1) % PHOTOS.length),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "rotate-180" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", {
						className: "max-h-full max-w-4xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: PHOTOS[photo].src,
							alt: PHOTOS[photo].alt,
							className: "max-h-[70vh] w-full rounded-card object-contain"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("figcaption", {
							className: "mt-3 text-center text-sm text-mist",
							children: PHOTOS[photo].caption
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "press absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-cream text-ink",
						"aria-label": "Next photo",
						onClick: () => setPhoto((index) => index === null ? index : (index + 1) % PHOTOS.length),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {})
					})
				] }) : null
			})
		]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LibrarySite, {});
}
//#endregion
export { Home as component };
