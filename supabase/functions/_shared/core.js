// src/lib/readingSession.ts
var text = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
function readingDetail(v) {
	return {
		...Number.isInteger(v.seconds) && Number(v.seconds) > 0 && Number(v.seconds) <= 86400 ? { seconds: Number(v.seconds) } : {},
		...text(v.location, 100) ? { location: text(v.location, 100) } : {},
		...text(v.takeaway, 2e3) ? { takeaway: text(v.takeaway, 2e3) } : {},
		...text(v.application, 1e3) ? { application: text(v.application, 1e3) } : {},
		...v.captureMode === "timer" || v.captureMode === "manual" ? { captureMode: v.captureMode } : {}
	};
}
function cleanActiveReading(v) {
	if (!v || typeof v !== "object") return null;
	const row = v;
	if (!text(row.id, 80) || !/^\d{4}-\d{2}-\d{2}$/.test(String(row.day)) || !Number.isFinite(row.startedAt) || Number(row.startedAt) <= 0) return null;
	return {
		id: text(row.id, 80),
		day: String(row.day),
		startedAt: Number(row.startedAt),
		title: text(row.title, 300),
		location: text(row.location, 100),
		takeaway: text(row.takeaway, 2e3),
		application: text(row.application, 1e3),
		note: text(row.note, 500),
		...Object.fromEntries([
			"pausedAt",
			"pausedMilliseconds",
			"endedAt"
		].filter((k) => Number.isFinite(row[k]) && Number(row[k]) >= 0).map((k) => [k, Number(row[k])]))
	};
}
function readingSeconds(session, now = Date.now()) {
	const end = session.endedAt ?? session.pausedAt ?? now;
	return Math.max(0, Math.floor((end - session.startedAt - (session.pausedMilliseconds ?? 0)) / 1e3));
}
/** Los minutos que se guardan y los que se dicen salen de aquí: antes el aviso decía 8 y se guardaban 7. */
var minutosDeLectura = (segundos) => Math.max(1, Math.round(segundos / 60));
function finishReading(session, now = Date.now()) {
	return session.endedAt ? session : {
		...session,
		endedAt: session.pausedAt ?? now
	};
}
// src/lib/personal.ts
var REPITE = [
	"semana",
	"quincena",
	"mes"
];
function provenance(value) {
	const source = typeof value.source === "string" && [
		"bambu",
		"codice",
		"cauce",
		"user_estimate"
	].includes(value.source) ? value.source : void 0;
	return {
		...value.durationKnown === false ? { durationKnown: false } : {},
		...typeof value.status === "string" ? { status: value.status.slice(0, 40) } : {},
		...typeof value.title === "string" ? { title: value.title.slice(0, 300) } : {},
		...typeof value.taskId === "string" ? { taskId: value.taskId.slice(0, 160) } : {},
		...source ? { source } : {},
		...typeof value.sourceId === "string" ? { sourceId: value.sourceId.slice(0, 160) } : {},
		...value.estimated === true ? { estimated: true } : {},
		...value.dayConfirmed === true ? { dayConfirmed: true } : {},
		...typeof value.estimateReason === "string" ? { estimateReason: value.estimateReason.slice(0, 300) } : {}
	};
}
function taskDay(value) {
	if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return void 0;
	const date = /* @__PURE__ */ new Date(`${value}T12:00:00`);
	return Number.isFinite(date.getTime()) && `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}` === value ? value : void 0;
}
function normalizeTasks(value) {
	if (!Array.isArray(value)) return [];
	return value.slice(0, 5e3).flatMap((item) => {
		if (!item || typeof item !== "object") return [];
		const row = item;
		if (typeof row.id !== "string" || typeof row.text !== "string" || !row.text.trim()) return [];
		const minutes = Number(row.minutes);
		const level = row.level === null ? null : Number(row.level);
		return [{
			id: row.id.slice(0, 160),
			text: row.text.trim().slice(0, 200),
			status: row.status === "done" ? "done" : row.status === "archived" ? "archived" : row.status === "in_progress" ? "in_progress" : "pending",
			minutes: Number.isInteger(minutes) && minutes >= 1 && minutes <= 180 ? minutes : 25,
			level: level !== null && Number.isFinite(level) && level >= 1 && level <= 4 ? level : null,
			dueDate: taskDay(row.dueDate),
			completedOn: taskDay(row.completedOn),
			...taskDay(row.sapo) ? { sapo: taskDay(row.sapo) } : {},
			notes: typeof row.notes === "string" ? row.notes.slice(0, 4e3) : "",
			project: typeof row.project === "string" ? row.project.slice(0, 60) : "",
			subtasks: Array.isArray(row.subtasks) ? row.subtasks.slice(0, 100).filter((s) => !!s && typeof s === "object" && typeof s.id === "string" && typeof s.text === "string").map((s) => ({
				id: s.id.slice(0, 80),
				text: s.text.slice(0, 200),
				done: s.done === true
			})) : [],
			updatedAt: Number.isFinite(row.updatedAt) ? Number(row.updatedAt) : 0,
			...typeof row.sourceId === "string" ? { sourceId: row.sourceId.slice(0, 160) } : {},
			...REPITE.includes(row.repite) ? { repite: row.repite } : {},
			...typeof row.serie === "string" && row.serie ? { serie: row.serie.slice(0, 160) } : {}
		}];
	});
}
// src/lib/model.ts
var ALL_MODULES = {
	reading: true,
	bible: true,
	training: true,
	focus: true,
	food: true,
	money: true
};
function modulesOf(settings) {
	return settings.modules ?? ALL_MODULES;
}
var DEFAULT_HABITS = [
	{
		id: "bible",
		label: "Biblia",
		mark: "B",
		auto: "bible"
	},
	{
		id: "pushups",
		label: "Entrenar o moverme",
		mark: "E",
		auto: "training"
	},
	{
		id: "food",
		label: "Comer comida real",
		mark: "C"
	},
	{
		id: "stretch",
		label: "Estiramiento",
		mark: "S"
	},
	{
		id: "english",
		label: "Inglés",
		mark: "I"
	},
	{
		id: "speech",
		label: "Oratoria",
		mark: "O"
	}
];
var DEFAULT_REMINDERS = {
	on: false,
	checkin: "07:00",
	read: "20:00",
	train: "17:30",
	wake: "06:30",
	photos: true
};
var DEFAULT_SETTINGS = {
	footballDays: [],
	weeklyFocusGoal: 0,
	restSeconds: 90,
	leverageLabels: {
		"1": "Relleno: pendientes chicos que no mueven nada. Júntalos o suéltalos",
		"2": "Compromisos: lo que ya le prometiste a alguien",
		"3": "Construir: lo que mejora tus sistemas, tu escuela o tu trabajo",
		"4": "Lo importante: lo que más cambia tu semana. Va primero"
	},
	distractions: [
		{
			id: "celular",
			label: "Celular en otro cuarto o en modo avión",
			enabled: true
		},
		{
			id: "pestanas",
			label: "Cerrar todas las pestañas menos la que necesitas",
			enabled: true
		},
		{
			id: "notificaciones",
			label: "Notificaciones apagadas",
			enabled: true
		},
		{
			id: "agua",
			label: "Agua a la mano",
			enabled: true
		},
		{
			id: "aviso",
			label: "Avisar en casa que estás en bloque",
			enabled: true
		}
	],
	habits: DEFAULT_HABITS,
	age: 16,
	bibleOrder: "ruta",
	sleepTarget: 9,
	stepsTarget: 1e4,
	equipment: ["nada", "pared"],
	reminders: DEFAULT_REMINDERS
};
({ ...DEFAULT_SETTINGS }), [...DEFAULT_HABITS.slice(0, 2), ...DEFAULT_HABITS.slice(2)];
var EMPTY_DATA = {
	version: 2,
	schemaRevision: 3,
	profile: {
		name: "",
		onboardingComplete: false
	},
	settings: DEFAULT_SETTINGS,
	habits: {},
	reading: [],
	bible: [],
	works: [],
	focus: [],
	tasks: [],
	sets: [],
	activities: [],
	checkins: [],
	body: [],
	exercises: [],
	meals: [],
	training: [],
	cuentas: [],
	movimientos: [],
	fijos: [],
	ahorros: [],
	deudas: [],
	gracias: [],
	notas: [],
	activeFocus: null,
	activeReading: null,
	activeWorkout: null
};
function isRecord(value) {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isDay(value) {
	if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = /* @__PURE__ */ new Date(`${value}T12:00:00`);
	return Number.isFinite(date.getTime()) && dateKey(date) === value;
}
function cleanText(value, max) {
	return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function int(value, min, max) {
	const n = Number(value);
	return value !== void 0 && value !== null && value !== "" && Number.isInteger(n) && n >= min && n <= max ? n : void 0;
}
function num(value, min, max) {
	const n = Number(value);
	return value !== void 0 && value !== null && value !== "" && Number.isFinite(n) && n >= min && n <= max ? n : void 0;
}
function stamp(value) {
	return num(value, 1, 9e15);
}
/** Quita las llaves undefined para que dos objetos iguales serialicen igual. */
function compact(value) {
	const out = {};
	for (const k of Object.keys(value)) if (value[k] !== void 0) out[k] = value[k];
	return out;
}
function texts(value, maxItems, maxLength) {
	if (!Array.isArray(value)) return void 0;
	const list = value.filter((v) => typeof v === "string" && v.trim().length > 0).map((v) => v.trim().slice(0, maxLength)).slice(0, maxItems);
	return list.length ? list : void 0;
}
function idOf(value) {
	return cleanText(value.id, 160);
}
function cleanReadingRow(value) {
	const id = idOf(value);
	const minutes = int(value.minutes, 0, 1440);
	if (!id || !isDay(value.day) || minutes === void 0) return null;
	const bible = Array.isArray(value.bible) ? value.bible.flatMap((range) => {
		if (!isRecord(range)) return [];
		const book = int(range.book, 1, 73), from = int(range.from, 1, 150), to = int(range.to, 1, 150);
		return book && from && to && to >= from ? [{
			book,
			from,
			to
		}] : [];
	}).slice(0, 30) : [];
	return compact({
		id,
		day: value.day,
		minutes,
		note: cleanText(value.note, 1e3),
		...provenance(value),
		...readingDetail(value),
		bible: bible.length ? bible : void 0,
		workId: cleanText(value.workId, 160) || void 0,
		pageTo: int(value.pageTo, 1, 2e4)
	});
}
function cleanBibleRow(value) {
	const book = int(value.book, 1, 73), chapter = int(value.chapter, 1, 150);
	if (!book || !chapter || !isDay(value.day)) return null;
	return compact({
		id: `${book}:${chapter}`,
		book,
		chapter,
		day: value.day,
		verses: cleanText(value.verses, 60) || void 0,
		source: cleanText(value.source, 20) || void 0
	});
}
function cleanWorkRow(value) {
	const id = idOf(value), title = cleanText(value.title, 200);
	if (!id || !title) return null;
	return compact({
		id,
		title,
		status: value.status === "done" || value.status === "paused" ? value.status : "reading",
		author: cleanText(value.author, 120) || void 0,
		totalPages: int(value.totalPages, 1, 2e4),
		currentPage: int(value.currentPage, 0, 2e4),
		startedOn: isDay(value.startedOn) ? value.startedOn : void 0,
		finishedOn: isDay(value.finishedOn) ? value.finishedOn : void 0
	});
}
function cleanMicro(value) {
	if (!Array.isArray(value)) return void 0;
	const rows = value.slice(0, 10).flatMap((item, index) => {
		if (!isRecord(item)) return [];
		const text = cleanText(item.text, 200);
		return text ? [compact({
			id: cleanText(item.id, 80) || `m${index}`,
			text,
			minutes: int(item.minutes, 1, 240),
			done: item.done === true
		})] : [];
	});
	return rows.length ? rows : void 0;
}
function cleanPauses(value) {
	if (!Array.isArray(value)) return void 0;
	const rows = value.slice(0, 100).flatMap((item) => {
		if (!isRecord(item)) return [];
		const at = stamp(item.at), seconds = int(item.seconds, 0, 86400);
		return at && seconds !== void 0 ? [{
			at,
			seconds,
			reason: cleanText(item.reason, 80) || "otra"
		}] : [];
	});
	return rows.length ? rows : void 0;
}
function cleanFocusRow(value) {
	const id = idOf(value), task = cleanText(value.task, 300), minutes = int(value.minutes, 0, 1440);
	if (!id || !task || minutes === void 0 || !isDay(value.day)) return null;
	return compact({
		id,
		day: value.day,
		task,
		minutes,
		result: cleanText(value.result, 1e3),
		goal: cleanText(value.goal, 300) || void 0,
		level: int(value.level, 1, 4),
		plannedMinutes: int(value.plannedMinutes, 1, 600),
		startedAt: stamp(value.startedAt),
		endedAt: stamp(value.endedAt),
		focusScore: int(value.focusScore, 1, 5),
		improvement: cleanText(value.improvement, 1e3) || void 0,
		blockers: texts(value.blockers, 12, 60),
		captured: texts(value.captured, 50, 300),
		micro: cleanMicro(value.micro),
		openLoop: cleanText(value.openLoop, 500) || void 0,
		resumePlan: cleanText(value.resumePlan, 300) || void 0,
		nextCue: cleanText(value.nextCue, 300) || void 0,
		pausedSeconds: int(value.pausedSeconds, 0, 86400),
		pauses: cleanPauses(value.pauses),
		...provenance(value)
	});
}
function cleanSetRow(value) {
	const id = idOf(value), exercise = cleanText(value.exercise, 80), at = stamp(value.at);
	const reps = int(value.reps, 0, 500), seconds = int(value.seconds, 0, 3600);
	if (!id || !exercise || !at || !isDay(value.day) || reps === void 0 && seconds === void 0) return null;
	return compact({
		id,
		day: value.day,
		at,
		exercise,
		reps,
		seconds,
		loadKg: num(value.loadKg, 0, 300),
		rir: int(value.rir, 0, 5),
		note: cleanText(value.note, 300) || void 0
	});
}
function cleanActivityRow(value) {
	const id = idOf(value);
	const kind = [
		"football",
		"rest",
		"walk",
		"other"
	].find((k) => k === value.kind);
	if (!id || !kind || !isDay(value.day)) return null;
	const sport = [
		"caminar",
		"correr",
		"bici"
	].find((k) => k === value.sport);
	const km = num(value.km, 0, 500);
	return compact({
		id,
		day: value.day,
		kind,
		minutes: int(value.minutes, 1, 1440),
		seconds: int(value.seconds, 1, 86400),
		intensity: int(value.intensity, 1, 3),
		note: cleanText(value.note, 300) || void 0,
		sport,
		km: km !== void 0 ? Math.round(km * 100) / 100 : void 0,
		deporte: typeof value.deporte === "string" && /^[a-z]{2,20}$/.test(value.deporte) ? value.deporte : void 0,
		sinAjuste: value.sinAjuste === true ? true : void 0,
		nota: cleanText(value.nota, 80) || void 0,
		privada: value.privada === true ? true : void 0,
		editada: value.editada === true ? true : void 0
	});
}
function cleanCheckinRow(value) {
	if (!isDay(value.day)) return null;
	return compact({
		id: value.day,
		day: value.day,
		sleepHours: num(value.sleepHours, 0, 16),
		energy: int(value.energy, 1, 5),
		steps: int(value.steps, 0, 1e5),
		soreness: texts(value.soreness, 20, 30),
		pain: cleanText(value.pain, 30) || void 0,
		painNote: cleanText(value.painNote, 300) || void 0,
		proteinMeals: int(value.proteinMeals, 0, 8),
		realFood: typeof value.realFood === "boolean" ? value.realFood : void 0,
		capacity: int(value.capacity, 0, 100),
		given: int(value.given, 0, 100),
		blocker: cleanText(value.blocker, 40) || void 0,
		reflection: cleanText(value.reflection, 600) || void 0,
		promises: cleanPromises(value.promises),
		anchors: cleanAnchors(value.anchors),
		felt: int(value.felt, 0, 100)
	});
}
var PROMISE_KINDS = [
	"reading",
	"training",
	"focus",
	"task",
	"habit",
	"free"
];
function cleanPromises(value) {
	if (!Array.isArray(value)) return void 0;
	const out = value.filter(isRecord).flatMap((p) => {
		const kind = PROMISE_KINDS.find((k) => k === p.kind);
		const id = cleanText(p.id, 80), label = cleanText(p.label, 120);
		if (!kind || !id || !label) return [];
		return [compact({
			id,
			kind,
			label,
			target: int(p.target, 1, 600),
			ref: cleanText(p.ref, 80) || void 0,
			done: p.done === true ? true : void 0
		})];
	}).slice(0, 3);
	return out.length ? out : void 0;
}
function cleanAnchors(value) {
	if (!isRecord(value)) return void 0;
	const pick = (v) => typeof v === "boolean" ? v : void 0;
	const out = compact({
		start: pick(value.start),
		escape: pick(value.escape),
		people: pick(value.people)
	});
	return Object.keys(out).length ? out : void 0;
}
function cleanBodyRow(value) {
	if (!isDay(value.day)) return null;
	return compact({
		id: value.day,
		day: value.day,
		weightKg: num(value.weightKg, 20, 250),
		heightCm: num(value.heightCm, 100, 230),
		neckCm: num(value.neckCm, 15, 70),
		armCm: num(value.armCm, 10, 70),
		waistCm: num(value.waistCm, 40, 200),
		photos: value.photos === true ? true : void 0
	});
}
var GROUPS = [
	"proteina",
	"lacteo",
	"leguminosa",
	"cereal",
	"verdura",
	"fruta",
	"grasa",
	"dulce",
	"bebida",
	"platillo"
];
var SLOTS = [
	"desayuno",
	"comida",
	"cena",
	"colacion"
];
function cleanMealItem(value) {
	if (!isRecord(value)) return null;
	const name = cleanText(value.name, 80), qty = num(value.qty, .1, 50), kcal = num(value.kcal, 0, 5e3), protein = num(value.protein, 0, 300);
	if (!name || qty === void 0 || kcal === void 0 || protein === void 0) return null;
	const group = GROUPS.includes(value.group) ? value.group : "platillo";
	return compact({
		name,
		qty,
		unit: cleanText(value.unit, 30) || "porción",
		kcal: Math.round(kcal),
		protein: Math.round(protein * 10) / 10,
		group,
		foodId: cleanText(value.foodId, 60) || void 0
	});
}
/** v14 · Finanzas: limpieza de registros portada 1 a 1 de la versión de Ricardo. */
function linkPago(value) {
	const texto = cleanText(value, 300);
	if (!texto) return void 0;
	try {
		const u = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`);
		return u.protocol === "https:" && u.hostname.includes(".") ? u.href : void 0;
	} catch {
		return;
	}
}
var TIPOS_CUENTA = [
	"efectivo",
	"debito",
	"credito",
	"ahorro"
];
var MAX_CENTAVOS = 1e10;
function centavos(value, min) {
	return typeof value === "number" && Number.isInteger(value) && value >= min && value <= MAX_CENTAVOS ? value : void 0;
}
function cleanCuentaRow(value) {
	const id = idOf(value), nombre = cleanText(value.nombre, 40);
	const inicial = centavos(value.inicial, -1e10);
	if (!id || !nombre || !TIPOS_CUENTA.includes(value.tipo) || inicial === void 0) return null;
	return compact({
		id,
		nombre,
		tipo: value.tipo,
		inicial: value.sinSaldo === true ? 0 : inicial,
		orden: int(value.orden, 0, 999) ?? 0,
		at: stamp(value.at) ?? 0,
		archivada: value.archivada === true ? true : void 0,
		sinSaldo: value.sinSaldo === true ? true : void 0
	});
}
function cleanMovimientoRow(value) {
	const id = idOf(value), cuenta = cleanText(value.cuenta, 160), monto = centavos(value.monto, 1);
	const tipo = value.tipo === "gasto" || value.tipo === "ingreso" || value.tipo === "mover" ? value.tipo : null;
	if (!id || !tipo || monto === void 0 || !isDay(value.day)) return null;
	const destino = tipo === "mover" ? cleanText(value.destino, 160) : "";
	if (tipo === "mover" && (!cuenta || !destino || destino === cuenta)) return null;
	return compact({
		id,
		tipo,
		monto,
		cuenta,
		destino: destino || void 0,
		categoria: tipo === "mover" ? void 0 : cleanText(value.categoria, 40) || void 0,
		nota: cleanText(value.nota, 120) || void 0,
		day: value.day,
		at: stamp(value.at) ?? Date.parse(`${value.day}T12:00:00`),
		fijo: cleanText(value.fijo, 160) || void 0,
		noDescuenta: tipo !== "mover" && cuenta && value.noDescuenta === true ? true : void 0,
		porConfirmar: value.porConfirmar === true ? true : void 0,
		deuda: tipo !== "mover" ? cleanText(value.deuda, 160) || void 0 : void 0
	});
}
function cleanFijoRow(value) {
	const cada = value.cada === "semana" || value.cada === "anio" ? value.cada : void 0;
	const id = idOf(value), nombre = cleanText(value.nombre, 60), cuenta = cleanText(value.cuenta, 160), monto = centavos(value.monto, 1), dia = int(value.dia, 1, cada === "semana" ? 7 : 31);
	const mes = cada === "anio" ? int(value.mes, 1, 12) : void 0;
	if (!id || !nombre || monto === void 0 || dia === void 0 || cada === "anio" && mes === void 0) return null;
	const saltar = Array.isArray(value.saltar) ? [...new Set(value.saltar.filter((m) => typeof m === "string" && /^\d{4}(-\d{2}(-\d{2})?)?$/.test(m)))].sort().slice(-60) : [];
	return compact({
		id,
		nombre,
		monto,
		cuenta,
		categoria: cleanText(value.categoria, 40) || "Otros",
		dia,
		at: stamp(value.at) ?? 0,
		saltar: saltar.length ? saltar : void 0,
		link: linkPago(value.link),
		cada,
		mes,
		tipo: value.tipo === "ingreso" ? "ingreso" : void 0,
		noDescuenta: cuenta && value.noDescuenta === true ? true : void 0
	});
}
function cleanDeudaRow(value) {
	const id = idOf(value), quien = cleanText(value.quien, 60), monto = centavos(value.monto, 1);
	const tipo = value.tipo === "meDeben" || value.tipo === "debo" ? value.tipo : null;
	if (!id || !quien || !tipo || monto === void 0) return null;
	return compact({
		id,
		tipo,
		quien,
		monto,
		nota: cleanText(value.nota, 120) || void 0,
		fecha: isDay(value.fecha) ? value.fecha : void 0,
		at: stamp(value.at) ?? 0
	});
}
function cleanGraciaRow(value) {
	const day = isDay(value.day) ? value.day : isDay(value.id) ? value.id : null;
	const items = texts(value.items, 7, 280);
	if (!day || !items) return null;
	return {
		id: day,
		day,
		items,
		at: stamp(value.at) ?? 0
	};
}
/** El texto de una nota conserva sus renglones (cleanText solo recorta las orillas). */
function cleanNotaRow(value) {
	const id = idOf(value), texto = typeof value.texto === "string" ? value.texto.replace(/\r\n?/g, "\n").replace(/\s+$/, "").slice(0, 2e4) : "";
	const titulo = cleanText(value.titulo, 120) || void 0;
	if (!id || !texto.trim() && !titulo) return null;
	const at = stamp(value.at) ?? 0;
	return compact({
		id,
		titulo,
		texto,
		at,
		editada: stamp(value.editada) ?? at,
		fijada: value.fijada === true ? true : void 0
	});
}
function cleanAhorroRow(value) {
	const id = idOf(value), nombre = cleanText(value.nombre, 60), objetivo = centavos(value.objetivo, 1);
	if (!id || !nombre || objetivo === void 0) return null;
	const cuenta = cleanText(value.cuenta, 160);
	return compact({
		id,
		nombre,
		objetivo,
		cuenta: cuenta || void 0,
		llevas: cuenta ? void 0 : centavos(value.llevas, 0),
		fecha: isDay(value.fecha) ? value.fecha : void 0,
		at: stamp(value.at) ?? 0
	});
}
function cleanPresupuestos(v) {
	if (!isRecord(v)) return void 0;
	const out = {};
	for (const [k, m] of Object.entries(v).slice(0, 30)) {
		const c = centavos(m, 1);
		if (k.length > 0 && k.length <= 40 && c !== void 0) out[k] = c;
	}
	return Object.keys(out).length ? out : void 0;
}
var SECCION_BARRA = /^[A-Za-zÁÉÍÓÚáéíóúñ]{2,14}$/;
function cleanBarra(v) {
	if (!isRecord(v)) return void 0;
	const n = int(v.n, 3, 6);
	const orden = Array.isArray(v.orden) ? [...new Set(v.orden.filter((s) => typeof s === "string" && SECCION_BARRA.test(s)))].slice(0, 14) : [];
	return n === void 0 ? void 0 : {
		n,
		orden
	};
}
function cleanMealRow(value) {
	const id = idOf(value);
	if (!id || !isDay(value.day) || !Array.isArray(value.items)) return null;
	const items = value.items.slice(0, 40).map(cleanMealItem).filter((i) => !!i);
	if (!items.length) return null;
	return compact({
		id,
		day: value.day,
		at: stamp(value.at) ?? Date.parse(`${value.day}T12:00:00`),
		slot: SLOTS.includes(value.slot) ? value.slot : "comida",
		items,
		note: cleanText(value.note, 300) || void 0
	});
}
function cleanNutrition(value) {
	if (!isRecord(value)) return void 0;
	const out = compact({
		sex: value.sex === "h" || value.sex === "m" ? value.sex : void 0,
		goal: [
			"definir",
			"musculo",
			"ambos",
			"salud"
		].includes(value.goal) ? value.goal : void 0,
		trainingYears: num(value.trainingYears, 0, 60)
	});
	return Object.keys(out).length ? out : void 0;
}
function cleanHabitSuggest(value) {
	if (!isRecord(value)) return void 0;
	const out = compact({
		lastDay: isDay(value.lastDay) ? value.lastDay : void 0,
		skipped: texts(value.skipped, 60, 40)
	});
	return Object.keys(out).length ? out : void 0;
}
function cleanExerciseRow(value) {
	const id = idOf(value), name = cleanText(value.name, 80);
	if (!id || !name) return null;
	return {
		id,
		name,
		pattern: cleanText(value.pattern, 30) || "otro",
		mode: value.mode === "seconds" ? "seconds" : "reps",
		muscles: texts(value.muscles, 6, 30) ?? []
	};
}
function cleanActiveFocus(value) {
	if (!isRecord(value)) return null;
	const task = cleanText(value.task, 300), startedAt = stamp(value.startedAt);
	if (!task || !startedAt) return null;
	const phase = [
		"ritual",
		"active",
		"closing"
	].find((p) => p === value.phase);
	return compact({
		task,
		startedAt,
		plannedMinutes: int(value.plannedMinutes, 1, 600),
		goal: cleanText(value.goal, 300) || void 0,
		pausedAt: stamp(value.pausedAt),
		pausedMilliseconds: num(value.pausedMilliseconds, 0, 9e12),
		taskId: cleanText(value.taskId, 160) || void 0,
		taskIds: texts(value.taskIds, 12, 160),
		level: int(value.level, 1, 4),
		micro: cleanMicro(value.micro),
		captured: texts(value.captured, 50, 300),
		pauses: cleanPauses(value.pauses),
		phase,
		endedAt: stamp(value.endedAt),
		pauseReason: cleanText(value.pauseReason, 80) || void 0
	});
}
function cleanActiveWorkout(value) {
	if (!isRecord(value)) return null;
	const startedAt = stamp(value.startedAt);
	if (!startedAt) return null;
	return compact({
		startedAt,
		endedAt: stamp(value.endedAt),
		template: cleanText(value.template, 30) || void 0,
		restUntil: stamp(value.restUntil),
		timer: isRecord(value.timer) && cleanText(value.timer.exercise, 160) && stamp(value.timer.startedAt) ? compact({
			exercise: cleanText(value.timer.exercise, 160),
			startedAt: stamp(value.timer.startedAt),
			rir: int(value.timer.rir, 0, 3) ?? 1,
			loadKg: num(value.timer.loadKg, 0, 60)
		}) : void 0
	});
}
function cleanChecklist(value, fallback) {
	if (!Array.isArray(value)) return fallback;
	const rows = value.slice(0, 20).flatMap((item) => isRecord(item) && cleanText(item.label, 120) ? [{
		id: cleanText(item.id, 40) || cleanText(item.label, 40),
		label: cleanText(item.label, 120),
		enabled: item.enabled !== false
	}] : []);
	return rows.length ? rows : fallback;
}
function cleanHabitDefs(value) {
	if (!Array.isArray(value)) return DEFAULT_HABITS;
	const seen = /* @__PURE__ */ new Set();
	const rows = value.slice(0, 30).flatMap((item) => {
		if (!isRecord(item)) return [];
		const id = cleanText(item.id, 40), label = cleanText(item.label, 60);
		if (!id || !label || seen.has(id)) return [];
		seen.add(id);
		const auto = [
			"bible",
			"reading",
			"training",
			"focus"
		].find((a) => a === item.auto);
		return [compact({
			id,
			label,
			mark: cleanText(item.mark, 2) || label.charAt(0).toUpperCase(),
			archived: item.archived === true ? true : void 0,
			auto,
			when: item.when === "manana" ? "manana" : void 0
		})];
	});
	return rows.length || value.length === 0 ? rows : DEFAULT_HABITS;
}
var HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
var clock = (value, fallback) => typeof value === "string" && (value === "" || HHMM.test(value)) ? value : fallback;
function cleanReminders(value) {
	const v = isRecord(value) ? value : {};
	const d = DEFAULT_REMINDERS;
	return {
		on: v.on === true,
		checkin: clock(v.checkin, d.checkin),
		read: clock(v.read, d.read),
		train: clock(v.train, d.train),
		wake: clock(v.wake, d.wake) || d.wake,
		photos: v.photos !== false
	};
}
function cleanRoutineItem(value, i) {
	if (!isRecord(value)) return null;
	const name = cleanText(value.name, 80);
	if (!name) return null;
	const kind = [
		"reps",
		"seconds",
		"free"
	].find((k) => k === value.kind) ?? "reps";
	const when = value.when === "before" || value.when === "after" ? value.when : void 0;
	return compact({
		id: cleanText(value.id, 40) || `i${i}`,
		name,
		kind,
		target: int(value.target, 0, 3600) ?? 0,
		rounds: int(value.rounds, 1, 10),
		when,
		quiet: isDay(value.quiet) ? value.quiet : void 0,
		sides: value.sides === true ? true : void 0,
		kg: num(value.kg, .5, 300)
	});
}
function cleanRoutine(value) {
	if (!isRecord(value) || !Array.isArray(value.items)) return null;
	const items = value.items.slice(0, 40).flatMap((item, i) => {
		const row = cleanRoutineItem(item, i);
		return row ? [row] : [];
	});
	return {
		title: cleanText(value.title, 80) || "Rutina",
		rounds: int(value.rounds, 1, 10) ?? 3,
		items
	};
}
function cleanTrain(value) {
	if (!isRecord(value) || !Array.isArray(value.week)) return void 0;
	return {
		week: Array.from({ length: 7 }, (_, i) => cleanRoutine(value.week[i])),
		deadline: clock(value.deadline, "19:00") || "19:00",
		lock: value.lock !== false,
		restSeconds: int(value.restSeconds, 0, 600) ?? 60
	};
}
function cleanAmigos(value) {
	if (!Array.isArray(value)) return void 0;
	const ids = [...new Set(value.filter((x) => typeof x === "string" && /^[A-Za-z0-9]{6,128}$/.test(x)))].slice(0, 200);
	return ids.length ? ids : void 0;
}
function cleanEscalones(value) {
	if (!isRecord(value)) return void 0;
	const out = {};
	for (const [slot, e] of Object.entries(value).slice(0, 40)) {
		if (!/^[a-z_]{2,20}$/.test(slot) || !isRecord(e) || typeof e.id !== "string" || !/^[a-z0-9-]{2,40}$/.test(e.id) || typeof e.at !== "number" || !Number.isFinite(e.at)) continue;
		out[slot] = {
			id: e.id,
			at: e.at
		};
	}
	return Object.keys(out).length ? out : void 0;
}
function cleanCandado(value) {
	if (!isRecord(value) || typeof value.llave !== "string" || !/^[A-Za-z0-9]{16,40}$/.test(value.llave)) return void 0;
	const ms = (v) => typeof v === "number" && Number.isFinite(v) && v > 0 && v < 864e13 ? Math.round(v) : void 0;
	const desde = ms(value.desde), hasta = ms(value.hasta);
	const pase = typeof value.pase === "string" && /^(pase|emergencia):[A-Za-z0-9-]{1,60}$/.test(value.pase) ? value.pase : void 0;
	return {
		llave: value.llave,
		...desde ? { desde } : {},
		...hasta ? { hasta } : {},
		...pase ? { pase } : {}
	};
}
function cleanAvisos(value) {
	return isRecord(value) && typeof value.hora === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value.hora) ? { hora: value.hora } : void 0;
}
function cleanTablas(value) {
	if (!isRecord(value)) return void 0;
	const apodo = cleanText(value.apodo, 24);
	return apodo ? {
		apodo,
		avatar: int(value.avatar, 0, 9) ?? 0,
		...typeof value.privada === "boolean" ? { privada: value.privada } : {}
	} : void 0;
}
function cleanSettings(value) {
	const v = isRecord(value) ? value : {};
	const labels = isRecord(v.leverageLabels) ? v.leverageLabels : {};
	const m = isRecord(v.modules) ? v.modules : null;
	const conocidos = {
		modules: m ? {
			reading: m.reading !== false,
			bible: m.bible !== false,
			training: m.training !== false,
			focus: m.focus !== false,
			food: m.food !== false,
			money: m.money !== false,
			...typeof m.gracias === "boolean" ? { gracias: m.gracias } : {},
			...typeof m.notas === "boolean" ? { notas: m.notas } : {}
		} : void 0,
		footballDays: Array.isArray(v.footballDays) ? [...new Set(v.footballDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : DEFAULT_SETTINGS.footballDays,
		weeklyFocusGoal: int(v.weeklyFocusGoal, 0, 10080) ?? DEFAULT_SETTINGS.weeklyFocusGoal,
		restSeconds: int(v.restSeconds, 15, 600) ?? DEFAULT_SETTINGS.restSeconds,
		leverageLabels: Object.fromEntries([
			"1",
			"2",
			"3",
			"4"
		].map((k) => [k, cleanText(labels[k], 160) || DEFAULT_SETTINGS.leverageLabels[k]])),
		distractions: cleanChecklist(v.distractions, DEFAULT_SETTINGS.distractions),
		pendingCue: cleanText(v.pendingCue, 300) || void 0,
		habits: cleanHabitDefs(v.habits),
		age: int(v.age, 8, 99) ?? DEFAULT_SETTINGS.age,
		trainingLevel: int(v.trainingLevel, 1, 4) ?? void 0,
		escalones: cleanEscalones(v.escalones),
		diagnostico: typeof v.diagnostico === "string" && /^\d{4}-\d\d-\d\d$/.test(v.diagnostico) ? v.diagnostico : void 0,
		bibleOrder: v.bibleOrder === "canonico" ? "canonico" : "ruta",
		sleepTarget: num(v.sleepTarget, 6, 12) ?? DEFAULT_SETTINGS.sleepTarget,
		stepsTarget: int(v.stepsTarget, 1e3, 4e4) ?? DEFAULT_SETTINGS.stepsTarget,
		equipment: texts(v.equipment, 20, 20) ?? DEFAULT_SETTINGS.equipment,
		reminders: cleanReminders(v.reminders),
		nutrition: cleanNutrition(v.nutrition),
		habitSuggest: cleanHabitSuggest(v.habitSuggest),
		train: cleanTrain(v.train),
		morningSetup: v.morningSetup === true ? true : void 0,
		walkDaily: v.walkDaily === true ? true : void 0,
		cardioSetup: v.cardioSetup === true ? true : void 0,
		rutina2611: v.rutina2611 === true ? true : void 0,
		rondas2611: v.rondas2611 === true ? true : void 0,
		toques2611: v.toques2611 === true ? true : void 0,
		hspu2611: v.hspu2611 === true ? true : void 0,
		quitar2611: v.quitar2611 === true ? true : void 0,
		devolver2611: v.devolver2611 === true ? true : void 0,
		tablas: cleanTablas(v.tablas),
		amigos: cleanAmigos(v.amigos),
		aprobados: cleanAmigos(v.aprobados),
		candado: cleanCandado(v.candado),
		widget: cleanCandado(v.widget),
		avisos: cleanAvisos(v.avisos),
		barra: cleanBarra(v.barra),
		habilidades: isRecord(v.habilidades) ? ((o) => Object.keys(o).length ? o : void 0)(Object.fromEntries(Object.entries(v.habilidades).filter(([k, n]) => /^[a-z]{2,16}$/.test(k) && Number.isInteger(n) && n >= 0 && n <= 12).slice(0, 20))) : void 0,
		presupuestos: cleanPresupuestos(v.presupuestos),
		hoyNo: isRecord(v.hoyNo) && isDay(v.hoyNo.day) && Array.isArray(v.hoyNo.names) ? {
			day: v.hoyNo.day,
			names: [...new Set(v.hoyNo.names.filter((n) => typeof n === "string" && n.length > 0 && n.length <= 80))].slice(0, 40)
		} : void 0,
		despertador: isRecord(v.despertador) ? {
			on: v.despertador.on === true,
			reps: [
				5,
				10,
				15,
				20
			].includes(Number(v.despertador.reps)) ? Number(v.despertador.reps) : 10
		} : void 0,
		modo: v.modo === "competir" ? "competir" : void 0,
		sinEdad: v.sinEdad === true ? true : void 0,
		actividadPrivada: v.actividadPrivada === true ? true : void 0,
		minLibres: int(v.minLibres, 0, 240),
		sinUsoImportante: v.sinUsoImportante === true ? true : void 0,
		legal: isRecord(v.legal) && typeof v.legal.version === "string" && /^\d{4}-\d\d-\d\d$/.test(v.legal.version) && typeof v.legal.fecha === "string" && v.legal.fecha.length <= 40 ? {
			version: v.legal.version,
			fecha: v.legal.fecha,
			salud: v.legal.salud === true
		} : void 0
	};
	return {
		...deLaOtraVersion(v, conocidos),
		...compact(conocidos)
	};
}
/**
* Las dos versiones (raíz y /kiki/) comparten el registro `settings` y lo suben ENTERO. Lo que guardó la otra y esta no
* conoce se conserva tal cual: sin esto, guardar cualquier ajuste aquí le borraba allá su rutina armada, sus pesos o su
* contraseña de Finanzas. Esta versión nunca lo lee; solo lo deja pasar, con tope de llaves y de tamaño.
*/
/** Ajustes retirados a propósito (la aventura vieja): no se reviven aunque vengan en el registro. */
var RETIRADOS = /* @__PURE__ */ new Set([
	"gear",
	"constructor",
	"prototype"
]);
function deLaOtraVersion(v, conocidos) {
	const out = {};
	let n = 0;
	for (const k of Object.keys(v)) {
		if (Object.prototype.hasOwnProperty.call(conocidos, k) || !/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(k) || RETIRADOS.has(k)) continue;
		const x = v[k];
		if (x === void 0 || x === null || typeof x === "function") continue;
		try {
			if (JSON.stringify(x).length > 2e4) continue;
		} catch {
			continue;
		}
		out[k] = x;
		if (++n >= 60) break;
	}
	return out;
}
function dateKey(date = /* @__PURE__ */ new Date()) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function makeId() {
	return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
function activeHabits(settings) {
	return settings.habits.filter((h) => !h.archived);
}
// src/lib/records.ts
/**
* El espacio de Bambú como registros sueltos.
*
* La app trabaja con un objeto grande (AppData) porque es cómodo para pintar pantallas.
* La nube guarda cada lectura, serie o tarea como su propia fila. Este módulo traduce
* entre las dos formas:
*  - diffRecords: qué registros cambiaron entre dos versiones del objeto (por referencia,
*    así que cuesta casi nada aunque haya miles de filas).
*  - applyRecords: mete en el objeto lo que llegó de la nube.
*  - toRecords: el objeto completo como filas (para la primera subida y los respaldos).
*/
var ARRAYS = [
	{
		key: "reading",
		collection: "reading",
		clean: cleanReadingRow
	},
	{
		key: "focus",
		collection: "focus",
		clean: cleanFocusRow
	},
	{
		key: "tasks",
		collection: "task",
		clean: (v) => normalizeTasks([v])[0] ?? null
	},
	{
		key: "bible",
		collection: "bible",
		clean: cleanBibleRow
	},
	{
		key: "works",
		collection: "work",
		clean: cleanWorkRow
	},
	{
		key: "sets",
		collection: "set",
		clean: cleanSetRow
	},
	{
		key: "activities",
		collection: "activity",
		clean: cleanActivityRow
	},
	{
		key: "checkins",
		collection: "checkin",
		clean: cleanCheckinRow
	},
	{
		key: "body",
		collection: "body",
		clean: cleanBodyRow
	},
	{
		key: "exercises",
		collection: "exercise",
		clean: cleanExerciseRow
	},
	{
		key: "meals",
		collection: "meal",
		clean: cleanMealRow
	},
	{
		key: "cuentas",
		collection: "cuenta",
		clean: cleanCuentaRow
	},
	{
		key: "movimientos",
		collection: "movimiento",
		clean: cleanMovimientoRow
	},
	{
		key: "fijos",
		collection: "fijo",
		clean: cleanFijoRow
	},
	{
		key: "ahorros",
		collection: "ahorro",
		clean: cleanAhorroRow
	},
	{
		key: "deudas",
		collection: "deuda",
		clean: cleanDeudaRow
	},
	{
		key: "gracias",
		collection: "gracia",
		clean: cleanGraciaRow
	},
	{
		key: "notas",
		collection: "nota",
		clean: cleanNotaRow
	}
];
var META = [
	"profile",
	"settings",
	"activeFocus",
	"activeReading",
	"activeWorkout"
];
/** Los registros que cambiaron de `prev` a `next`, con la hora del cambio. */
function diffRecords(prev, next, now = Date.now()) {
	const out = [];
	for (const { key, collection } of ARRAYS) {
		const before = prev[key];
		const after = next[key];
		if (before === after) continue;
		const old = new Map(before.map((row) => [row.id, row]));
		const seen = /* @__PURE__ */ new Set();
		for (const row of after) {
			seen.add(row.id);
			if (old.get(row.id) !== row) out.push({
				collection,
				id: row.id,
				payload: row,
				deleted: false,
				clientUpdatedAt: now
			});
		}
		for (const id of old.keys()) if (!seen.has(id)) out.push({
			collection,
			id,
			payload: {},
			deleted: true,
			clientUpdatedAt: now
		});
	}
	if (prev.habits !== next.habits) {
		const days = /* @__PURE__ */ new Set([...Object.keys(prev.habits), ...Object.keys(next.habits)]);
		for (const day of days) {
			if (prev.habits[day] === next.habits[day]) continue;
			const ids = next.habits[day];
			out.push({
				collection: "habit",
				id: day,
				payload: {
					day,
					ids: ids ?? []
				},
				deleted: !ids,
				clientUpdatedAt: now
			});
		}
	}
	for (const key of META) if (prev[key] !== next[key]) out.push({
		collection: "meta",
		id: key,
		payload: { value: next[key] ?? null },
		deleted: false,
		clientUpdatedAt: now
	});
	return out;
}
/** Aplica filas que llegaron de la nube. Devuelve el mismo objeto si nada cambió. */
function applyRecords(data, rows) {
	if (!rows.length) return data;
	let next = data;
	const byCollection = /* @__PURE__ */ new Map();
	rows.forEach((row) => byCollection.set(row.collection, [...byCollection.get(row.collection) ?? [], row]));
	for (const { key, collection, clean } of ARRAYS) {
		const incoming = byCollection.get(collection);
		if (!incoming?.length) continue;
		const map = new Map(next[key].map((row) => [row.id, row]));
		let changed = false;
		for (const row of incoming) {
			if (row.deleted) {
				changed = map.delete(row.id) || changed;
				continue;
			}
			const value = clean({
				...row.payload,
				id: row.id
			});
			if (value) {
				map.set(value.id, value);
				changed = true;
			} else console.warn(`Bambú ignoró un registro inválido: ${collection}/${row.id}`);
		}
		if (changed) next = {
			...next,
			[key]: [...map.values()]
		};
	}
	const habitRows = byCollection.get("habit");
	if (habitRows?.length) {
		const habits = { ...next.habits };
		for (const row of habitRows) {
			if (!isDay(row.id)) continue;
			const ids = row.payload.ids;
			if (row.deleted || !Array.isArray(ids)) delete habits[row.id];
			else habits[row.id] = [...new Set(ids.filter((id) => typeof id === "string"))].slice(0, 30);
		}
		next = {
			...next,
			habits
		};
	}
	for (const row of byCollection.get("meta") ?? []) {
		const value = row.payload.value;
		if (row.id === "profile" && isRecord(value)) next = {
			...next,
			profile: {
				name: String(value.name ?? "").slice(0, 40),
				onboardingComplete: value.onboardingComplete === true,
				north: typeof value.north === "string" && value.north.trim() ? value.north.trim().slice(0, 140) : void 0
			}
		};
		if (row.id === "settings") next = {
			...next,
			settings: cleanSettings(value)
		};
		if (row.id === "activeFocus") next = {
			...next,
			activeFocus: cleanActiveFocus(value)
		};
		if (row.id === "activeReading") next = {
			...next,
			activeReading: cleanActiveReading(value)
		};
		if (row.id === "activeWorkout") next = {
			...next,
			activeWorkout: cleanActiveWorkout(value)
		};
	}
	return next;
}
// src/lib/progress.ts
function shiftDay$1(day, count) {
	const value = /* @__PURE__ */ new Date(`${day}T12:00:00`);
	value.setDate(value.getDate() + count);
	return dateKey(value);
}
function realReading(row) {
	return (!row.estimated || row.dayConfirmed === true) && (row.minutes > 0 || (row.seconds ?? 0) > 0 || row.source === "codice");
}
function streak(dates, today = dateKey()) {
	const days = [...new Set(dates)].filter((day) => day <= today).sort();
	let best = 0, run = 0;
	days.forEach((day, i) => {
		run = i && shiftDay$1(days[i - 1], 1) === day ? run + 1 : 1;
		best = Math.max(best, run);
	});
	const set = new Set(days);
	let anchor = set.has(today) ? today : shiftDay$1(today, -1);
	let current = 0;
	while (set.has(anchor)) {
		current++;
		anchor = shiftDay$1(anchor, -1);
	}
	return {
		current,
		best,
		total: days.length,
		todayDone: set.has(today),
		days
	};
}
// src/lib/memo.ts
/**
* Caché por objeto de datos (auditoría 28-nov). La app nunca muta `data` en su lugar: cada cambio crea un objeto
* nuevo, así que lo calculado para un objeto sigue siendo cierto mientras ese objeto viva. Con un año de historial,
* totalXp llamaba a xpOn por cada día y cada xpOn recorría todo otra vez: segundos de bloqueo en cada pantalla.
* WeakMap: cuando el objeto viejo se suelta, su caché se va con él.
*/
function porDatos(fn) {
	const cache = /* @__PURE__ */ new WeakMap();
	return (data, key) => {
		let byKey = cache.get(data);
		if (!byKey) {
			byKey = /* @__PURE__ */ new Map();
			cache.set(data, byKey);
		}
		if (byKey.has(key)) return byKey.get(key);
		const value = fn(data, key);
		byKey.set(key, value);
		return value;
	};
}
var indices = /* @__PURE__ */ new WeakMap();
var NINGUNA = [];
/**
* Las series de un día (1-dic, regresión de la v14). Cada cálculo del día recorría TODAS las series y el XP pide
* una docena por cada día del historial: con un año, 365 × 2,190 vueltas por pantalla. El índice se arma una vez
* por arreglo de series (si no cambian las series, sirve aunque cambie lo demás). Solo lectura: nadie lo ordena
* en su lugar. Mismo orden que data.sets, así que da lo mismo que el filter de antes.
*/
function seriesDel(data, day) {
	let porDia = indices.get(data.sets);
	if (!porDia) {
		porDia = /* @__PURE__ */ new Map();
		for (const s of data.sets) {
			const l = porDia.get(s.day);
			if (l) l.push(s);
			else porDia.set(s.day, [s]);
		}
		indices.set(data.sets, porDia);
	}
	return porDia.get(day) ?? NINGUNA;
}
var porEjercicio = /* @__PURE__ */ new WeakMap();
/**
* Las series de un ejercicio (6-dic). El reto de la semana se calcula para cada semana del historial (lo pide el
* XP) y miraba récords de TODOS los ejercicios para quedarse con uno. Mismo orden que data.sets. Solo lectura.
*/
function seriesDeEjercicio(data, name) {
	let porNombre = porEjercicio.get(data.sets);
	if (!porNombre) {
		porNombre = /* @__PURE__ */ new Map();
		for (const s of data.sets) {
			const l = porNombre.get(s.exercise);
			if (l) l.push(s);
			else porNombre.set(s.exercise, [s]);
		}
		porEjercicio.set(data.sets, porNombre);
	}
	return porNombre.get(name) ?? NINGUNA;
}
function mealTotals(meal) {
	return meal.items.reduce((t, i) => ({
		kcal: t.kcal + i.kcal,
		protein: t.protein + i.protein
	}), {
		kcal: 0,
		protein: 0
	});
}
function dayTotals(data, day) {
	const meals = data.meals.filter((m) => m.day === day);
	const out = {
		kcal: 0,
		protein: 0,
		meals: meals.length,
		proteinMeals: 0,
		produce: 0,
		sweets: 0
	};
	for (const m of meals) {
		const t = mealTotals(m);
		out.kcal += t.kcal;
		out.protein += t.protein;
		if (t.protein >= 12) out.proteinMeals++;
		for (const i of m.items) {
			if (i.group === "verdura" || i.group === "fruta") out.produce += i.qty;
			if (i.group === "dulce" || i.group === "bebida" && i.protein < 1) out.sweets += i.qty;
		}
	}
	out.protein = Math.round(out.protein);
	out.produce = Math.round(out.produce * 2) / 2;
	return out;
}
/** Comidas con proteína del día: lo registrado manda; si no registraste comidas, vale lo del check-in. */
function proteinMealsOn(data, day) {
	if (data.meals.some((m) => m.day === day)) return dayTotals(data, day).proteinMeals;
	return data.checkins.find((c) => c.day === day)?.proteinMeals;
}
// src/lib/exercises.ts
var MUSCLES = [
	{
		id: "pecho",
		label: "Pecho",
		group: "torso",
		recoveryHours: 48,
		weekly: [4, 10]
	},
	{
		id: "espalda",
		label: "Espalda",
		group: "torso",
		recoveryHours: 48,
		weekly: [6, 14]
	},
	{
		id: "hombros",
		label: "Hombros",
		group: "torso",
		recoveryHours: 48,
		weekly: [4, 10]
	},
	{
		id: "triceps",
		label: "Tríceps",
		group: "torso",
		recoveryHours: 48,
		weekly: [3, 8]
	},
	{
		id: "biceps",
		label: "Bíceps",
		group: "torso",
		recoveryHours: 48,
		weekly: [3, 8]
	},
	{
		id: "cuello",
		label: "Cuello",
		group: "extra",
		recoveryHours: 48,
		weekly: [4, 8]
	},
	{
		id: "antebrazo",
		label: "Antebrazo",
		group: "extra",
		recoveryHours: 36,
		weekly: [4, 8]
	},
	{
		id: "core",
		label: "Abdomen y core",
		group: "extra",
		recoveryHours: 24,
		weekly: [4, 10]
	},
	{
		id: "cuadriceps",
		label: "Cuádriceps",
		group: "pierna",
		recoveryHours: 48,
		weekly: [4, 10]
	},
	{
		id: "gluteos",
		label: "Glúteos",
		group: "pierna",
		recoveryHours: 48,
		weekly: [4, 10]
	},
	{
		id: "isquios",
		label: "Isquios",
		group: "pierna",
		recoveryHours: 48,
		weekly: [3, 8]
	},
	{
		id: "pantorrillas",
		label: "Pantorrillas",
		group: "pierna",
		recoveryHours: 24,
		weekly: [4, 10]
	},
	{
		id: "aductores",
		label: "Aductores (ingle)",
		group: "extra",
		recoveryHours: 48,
		weekly: [1, 4]
	}
];
var J004 = "J004";
var EXERCISES = [
	{
		id: "pushup-wall",
		name: "Lagartija en pared",
		slot: "empuje",
		level: 1,
		mode: "reps",
		range: [12, 20],
		muscles: {
			pecho: 1,
			triceps: .5,
			hombros: .5
		},
		equipment: ["pared"],
		cues: [
			"Manos a la altura del pecho, un poco más abiertas que los hombros",
			"Cuerpo en línea de cabeza a talones",
			"Baja hasta que la nariz casi toque la pared"
		],
		mistakes: ["Sacar la cadera", "Bajar solo la cabeza"]
	},
	{
		id: "pushup-incline",
		name: "Lagartija inclinada en silla",
		slot: "empuje",
		level: 2,
		mode: "reps",
		range: [8, 15],
		muscles: {
			pecho: 1,
			triceps: .5,
			hombros: .5
		},
		equipment: ["silla"],
		cues: [
			"Silla contra la pared para que no se mueva",
			"Pecho al borde del asiento",
			"Codos a 45 grados del cuerpo, no abiertos en T"
		],
		mistakes: ["Silla suelta", "Cadera caída"]
	},
	{
		id: "pushup-knee",
		name: "Lagartija con rodillas",
		slot: "empuje",
		level: 3,
		mode: "reps",
		range: [8, 15],
		muscles: {
			pecho: 1,
			triceps: .5,
			hombros: .5
		},
		equipment: ["nada"],
		cues: [
			"Línea recta de rodillas a cabeza",
			"Pecho al piso, no la frente",
			"Aprieta glúteos y abdomen"
		],
		mistakes: ["Cadera hacia atrás (eso ya no es lagartija)", "Medio rango"]
	},
	{
		id: "pushup",
		name: "Lagartija normal",
		slot: "empuje",
		level: 4,
		mode: "reps",
		range: [8, 15],
		muscles: {
			pecho: 1,
			triceps: .5,
			hombros: .5,
			core: .5
		},
		equipment: ["nada"],
		cues: [
			"Manos bajo los hombros, dedos al frente",
			"Baja controlado en 2 segundos",
			"Pecho a un puño del piso, sube explosivo"
		],
		mistakes: [
			"Codos abiertos en T: castiga el hombro",
			"Cadera arriba o caída",
			"Rebotar abajo"
		]
	},
	{
		id: "pushup-parallettes",
		name: "Lagartija en mini paralelas",
		slot: "empuje",
		level: 5,
		mode: "reps",
		range: [8, 15],
		muscles: {
			pecho: 1,
			triceps: .5,
			hombros: .5,
			core: .5
		},
		equipment: ["paralelas"],
		cues: [
			"Las paralelas te dejan bajar más: ese rango extra es el estímulo",
			"Baja hasta que el pecho pase las manos, sin dolor de hombro",
			"Muñecas rectas, agarre firme"
		],
		mistakes: ["Bajar más de lo que tu hombro aguanta", "Hombros encogidos a las orejas"],
		caution: "Si el frente del hombro molesta abajo, recorta un poco el rango."
	},
	{
		id: "pushup-diamond",
		name: "Lagartija diamante",
		slot: "empuje",
		level: 6,
		mode: "reps",
		range: [6, 12],
		muscles: {
			triceps: 1,
			pecho: 1,
			hombros: .5
		},
		equipment: ["nada"],
		cues: [
			"Índices y pulgares forman un diamante bajo el pecho",
			"Codos pegados al cuerpo",
			"Más tríceps, menos pecho"
		],
		mistakes: ["Codos hacia afuera"]
	},
	{
		id: "pushup-decline",
		name: "Lagartija declinada (pies en silla)",
		slot: "empuje",
		level: 7,
		mode: "reps",
		range: [6, 12],
		muscles: {
			pecho: 1,
			hombros: 1,
			triceps: .5
		},
		equipment: ["silla"],
		cues: [
			"Pies arriba en la silla, manos en el piso o en las paralelas",
			"Más peso en las manos: más difícil",
			"Mismo cuerpo en tabla"
		],
		mistakes: ["Cadera colgando"]
	},
	{
		id: "pushup-backpack",
		name: "Lagartija con mochila",
		slot: "empuje",
		level: 8,
		mode: "reps",
		range: [6, 12],
		muscles: {
			pecho: 1,
			triceps: .5,
			hombros: .5,
			core: .5
		},
		equipment: ["mochila", "paralelas"],
		cues: [
			"Mochila con libros bien apretada en la espalda alta",
			"Pesa la mochila en la báscula y anota los kilos",
			"Sube los kilos poco a poco"
		],
		mistakes: ["Mochila suelta que se resbala al cuello"]
	},
	{
		id: "pike-hold",
		name: "Pica sostenida",
		slot: "hombro",
		level: 1,
		mode: "seconds",
		range: [20, 40],
		muscles: {
			hombros: 1,
			triceps: .5
		},
		equipment: ["nada"],
		cues: [
			"Desde lagartija, camina con los pies hacia las manos hasta que tu cuerpo sea una V al revés",
			"Brazos estirados, orejas entre los brazos, empuja el piso lejos de ti",
			"Cadera arriba y piernas lo más rectas que puedas; respira tranquilo"
		],
		mistakes: ["Hombros encogidos hacia las orejas", "Espalda redonda por doblar mucho las rodillas"]
	},
	{
		id: "pike-negative",
		name: "Pica negativa (solo bajar)",
		slot: "hombro",
		level: 2,
		mode: "reps",
		range: [4, 8],
		muscles: {
			hombros: 1,
			triceps: .5
		},
		equipment: ["nada"],
		cues: [
			"En posición de pica, baja la cabeza hacia el piso en 4 segundos",
			"Codos hacia atrás, no hacia los lados",
			"Abajo, apoya las rodillas y vuelve a la V sin empujar: solo cuenta la bajada"
		],
		mistakes: ["Caer de golpe en lugar de frenar", "Bajar la frente en lugar de la coronilla"]
	},
	{
		id: "pike",
		name: "Lagartija pica (pike)",
		slot: "hombro",
		level: 3,
		mode: "reps",
		range: [6, 12],
		muscles: {
			hombros: 1,
			triceps: .5
		},
		equipment: ["nada"],
		cues: [
			"Empieza en lagartija y camina con los pies hacia las manos hasta que la cadera quede arriba: tu cuerpo es una V al revés",
			"Manos al ancho de hombros, dedos abiertos, piernas lo más rectas que puedas",
			"Dobla los codos hacia atrás (no hacia los lados) y baja la cabeza a un punto un poco adelante de las manos: manos y cabeza forman un triángulo",
			"Toca el piso con la frente o casi, y empuja el piso lejos hasta estirar los brazos"
		],
		mistakes: [
			"Convertirla en lagartija normal bajando la cadera",
			"Abrir los codos como alas",
			"Bajar la cabeza entre las manos en vez de adelante"
		]
	},
	{
		id: "pike-elevated",
		name: "Pike con pies en silla",
		slot: "hombro",
		level: 4,
		mode: "reps",
		range: [6, 12],
		muscles: {
			hombros: 1,
			triceps: .5
		},
		equipment: ["silla"],
		cues: [
			"Silla pegada a la pared para que no se mueva; pies (o rodillas, más fácil) arriba de la silla",
			"Camina con las manos hacia la silla hasta que la cadera quede casi sobre los hombros",
			"Baja lento, en 2 o 3 segundos, con la cabeza un poco adelante de las manos",
			"Empuja hasta estirar los brazos sin perder la cadera alta"
		],
		mistakes: ["Silla que se resbala", "Manos demasiado lejos de la silla: se vuelve lagartija declinada"]
	},
	{
		id: "pike-parallettes",
		name: "Pike en mini paralelas",
		slot: "hombro",
		level: 5,
		mode: "reps",
		range: [6, 12],
		muscles: {
			hombros: 1,
			triceps: .5
		},
		equipment: ["paralelas", "silla"],
		cues: [
			"Igual que el pike con pies en silla, pero con las manos en las mini paralelas",
			"Como las manos quedan más altas, la cabeza baja más abajo que las manos: ese es el rango extra",
			"Bajada de 3 segundos, codos hacia atrás",
			"Si no llegas abajo con buena técnica, regresa al escalón anterior"
		],
		mistakes: ["Bajar de golpe", "Paralelas que se deslizan: ponlas sobre un tapete"]
	},
	{
		id: "row-backpack",
		name: "Remo inclinado abierto con mochila",
		slot: "jalon",
		level: 1,
		mode: "reps",
		range: [10, 15],
		muscles: {
			espalda: 1,
			hombros: .5,
			biceps: .5
		},
		equipment: ["mochila"],
		cues: [
			"Rodillas un poco dobladas, torso inclinado casi paralelo al piso, espalda recta",
			"Agarra la mochila de las dos asas, manos más abiertas que los hombros",
			"Jala con los codos abiertos hacia afuera y junta los omóplatos arriba 1 segundo",
			"Baja en 2 o 3 segundos"
		],
		mistakes: [
			"Espalda redonda",
			"Subir con impulso de la cadera",
			"Codos pegados: eso ya es otro movimiento"
		]
	},
	{
		id: "row-table",
		name: "Remo bajo mesa",
		slot: "jalon",
		level: 2,
		mode: "reps",
		range: [10, 15],
		muscles: {
			espalda: 1,
			biceps: .5,
			core: .5
		},
		equipment: ["mesa"],
		cues: [
			"Acostado bajo una mesa muy firme, agarra el borde por encima con las manos abiertas",
			"Rodillas dobladas y cuerpo recto de rodillas a cabeza",
			"Sube el pecho al borde apretando la espalda arriba",
			"Baja lento, contando 2 o 3 segundos"
		],
		mistakes: ["Mesa ligera o con patas débiles", "Llegar con la barbilla y no con el pecho"],
		caution: "Solo con una mesa pesada y estable. Pruébala primero sin cargar todo tu peso. Si se levanta, que alguien se siente encima o ponle mucho peso; si se mueve, no."
	},
	{
		id: "row-table-straight",
		name: "Remo bajo mesa con piernas rectas",
		slot: "jalon",
		level: 3,
		mode: "reps",
		range: [8, 15],
		muscles: {
			espalda: 1,
			biceps: .5,
			core: .5
		},
		equipment: ["mesa"],
		cues: [
			"Igual que el remo bajo mesa, pero con las piernas estiradas y los talones en el piso",
			"Cuerpo en tabla: aprieta glúteos para que la cadera no cuelgue",
			"Pecho al borde y bajada de 3 segundos"
		],
		mistakes: ["Cadera caída", "Bajar de golpe"],
		caution: "Misma regla de la mesa: pesada, estable y probada antes."
	},
	{
		id: "row-backpack-1arm",
		name: "Remo a una mano con mochila",
		slot: "jalon_ancho",
		level: 1,
		mode: "reps",
		range: [8, 15],
		muscles: {
			espalda: 1,
			biceps: .5
		},
		equipment: ["mochila", "silla"],
		cues: [
			"Mano y rodilla del mismo lado apoyadas en la silla, espalda plana",
			"Piensa en llevar el codo hacia la cintura, no la mano al pecho",
			"Movimiento de péndulo: el brazo se dobla lo menos posible y no empiezas jalando con el bíceps",
			"Aprieta la espalda arriba 1 segundo y baja lento. Las repeticiones son por lado"
		],
		mistakes: ["Girar el torso para subir", "Doblar todo el brazo: trabaja más el bíceps que la espalda"]
	},
	{
		id: "floor-towel-pull",
		name: "Dominada en el piso con toalla",
		slot: "aduccion",
		level: 1,
		mode: "reps",
		range: [8, 20],
		sets: 1,
		muscles: {
			espalda: 1,
			biceps: .5
		},
		equipment: ["toalla"],
		cues: [
			"Boca abajo en un piso liso, con una toalla debajo de la cadera y las piernas",
			"Brazos estirados al frente y abiertos, palmas apoyadas en el piso",
			"Jala como en una dominada: codos hacia abajo y hacia los lados, y deslízate hacia adelante",
			"Una sola serie al final, al máximo de repeticiones. Para más peso, dobla las piernas y sostén la mochila con los pies"
		],
		mistakes: ["Empujar con los pies en vez de jalar con la espalda", "Hacerla en tapete o alfombra: la toalla no se desliza"]
	},
	{
		id: "pullup-negative",
		name: "Dominada negativa",
		slot: "aduccion",
		level: 2,
		mode: "reps",
		range: [3, 8],
		muscles: {
			espalda: 1,
			biceps: 1,
			antebrazo: .5
		},
		equipment: ["barra"],
		cues: ["Sube con un brinco o una silla, barbilla arriba de la barra", "Baja lo más lento que puedas (3 a 5 segundos)"],
		mistakes: ["Soltarse de golpe abajo"]
	},
	{
		id: "pullup",
		name: "Dominada",
		slot: "aduccion",
		level: 3,
		mode: "reps",
		range: [3, 10],
		muscles: {
			espalda: 1,
			biceps: 1,
			antebrazo: .5
		},
		equipment: ["barra"],
		cues: ["Brazos estirados abajo, barbilla arriba de la barra", "Pecho hacia la barra, sin balancearte"],
		mistakes: ["Medio rango", "Patear para subir"]
	},
	{
		id: "curl-backpack",
		name: "Curl con mochila",
		slot: "biceps",
		level: 1,
		mode: "reps",
		range: [10, 15],
		muscles: {
			biceps: 1,
			antebrazo: .5
		},
		equipment: ["mochila"],
		cues: [
			"Agarra la mochila de las asas con palmas arriba",
			"Codos quietos a los lados",
			"Baja en 2 segundos"
		],
		mistakes: ["Columpiar la espalda"]
	},
	{
		id: "curl-towel",
		name: "Curl isométrico con toalla",
		slot: "biceps",
		level: 1,
		mode: "seconds",
		range: [20, 40],
		muscles: {
			biceps: 1,
			antebrazo: .5
		},
		equipment: ["toalla"],
		cues: [
			"De pie, pisa el centro de una toalla con los dos pies",
			"Agarra una punta con cada mano, palmas hacia arriba",
			"Codos pegados al cuerpo y doblados a 90 grados, como a mitad de un curl",
			"Jala hacia arriba lo más fuerte que puedas sin mover los codos y aguanta respirando"
		],
		mistakes: ["Jalar con la espalda o echarte para atrás", "Separar los codos del cuerpo"]
	},
	{
		id: "neck-curl",
		name: "Curl de cuello (flexión)",
		slot: "cuello_flex",
		level: 1,
		mode: "reps",
		range: [10, 20],
		muscles: { cuello: 1 },
		equipment: ["nada"],
		source: J004,
		cues: [
			"Boca arriba en la cama con la cabeza fuera del borde",
			"Deja caer la cabeza atrás hasta donde tu cuello dé y sube la barbilla al pecho",
			"Primero solo con tu peso; cuando pases de 20, pon libros con una toalla en la frente"
		],
		mistakes: [
			"Ayudarte con los brazos",
			"Hacer un abdominal en vez de mover solo el cuello",
			"Dejar caer el peso"
		],
		caution: "Calienta 1 a 2 minutos con rotaciones suaves. Bajada controlada siempre. Nunca puentes de cuello."
	},
	{
		id: "neck-extension",
		name: "Extensión de cuello boca abajo",
		slot: "cuello_ext",
		level: 1,
		mode: "reps",
		range: [10, 20],
		muscles: { cuello: 1 },
		equipment: ["nada"],
		source: J004,
		cues: [
			"Boca abajo en la cama con la cabeza fuera del borde",
			"Baja la cabeza lo más que puedas y súbela lo más que puedas",
			"Con peso: libros o mochila sobre la nuca con una toalla"
		],
		mistakes: ["Ayudarte con la espalda", "Bajar de golpe"],
		caution: "Las manos solo sostienen el peso, no empujan."
	},
	{
		id: "squat",
		name: "Sentadilla",
		slot: "pierna",
		level: 1,
		mode: "reps",
		range: [12, 20],
		muscles: {
			cuadriceps: 1,
			gluteos: 1
		},
		equipment: ["nada"],
		cues: [
			"Pies al ancho de hombros, puntas un poco afuera",
			"Rodillas siguen la dirección de los pies",
			"Baja hasta que el muslo pase la paralela si tu cuerpo lo permite"
		],
		mistakes: ["Rodillas hacia adentro", "Talones despegados"]
	},
	{
		id: "squat-backpack",
		name: "Sentadilla con mochila",
		slot: "pierna",
		level: 2,
		mode: "reps",
		range: [10, 15],
		muscles: {
			cuadriceps: 1,
			gluteos: 1
		},
		equipment: ["mochila"],
		cues: ["Mochila al frente abrazada contra el pecho (sentadilla copa)", "Torso alto, baja controlado"],
		mistakes: ["Inclinarte de más"]
	},
	{
		id: "lunge",
		name: "Zancada hacia atrás",
		slot: "pierna",
		level: 3,
		mode: "reps",
		range: [8, 12],
		muscles: {
			cuadriceps: 1,
			gluteos: 1,
			isquios: .5
		},
		equipment: ["nada"],
		cues: [
			"Da un paso largo atrás y baja la rodilla casi al piso",
			"Peso en el talón de adelante",
			"Repeticiones por pierna"
		],
		mistakes: ["Rodilla de adelante que se cae hacia adentro"]
	},
	{
		id: "split-squat",
		name: "Sentadilla búlgara",
		slot: "pierna",
		level: 4,
		mode: "reps",
		range: [8, 12],
		muscles: {
			cuadriceps: 1,
			gluteos: 1
		},
		equipment: ["silla"],
		cues: [
			"Empeine de atrás sobre la silla",
			"Baja recto, la rodilla de atrás hacia el piso",
			"Repeticiones por pierna"
		],
		mistakes: ["Pie de adelante muy cerca de la silla"]
	},
	{
		id: "split-squat-backpack",
		name: "Búlgara con mochila",
		slot: "pierna",
		level: 5,
		mode: "reps",
		range: [8, 12],
		muscles: {
			cuadriceps: 1,
			gluteos: 1
		},
		equipment: ["silla", "mochila"],
		cues: ["Igual que la búlgara con la mochila en la espalda o al frente"],
		mistakes: []
	},
	{
		id: "pistol-box",
		name: "Pistol a una silla",
		slot: "pierna",
		level: 6,
		mode: "reps",
		range: [5, 10],
		muscles: {
			cuadriceps: 1,
			gluteos: 1,
			core: .5
		},
		equipment: ["silla"],
		cues: [
			"De espaldas a una silla firme, una pierna estirada al frente",
			"Baja en 3 segundos en una pierna hasta tocar la silla, sin dejarte caer",
			"Sin columpiarte, empuja con el talón y sube en la misma pierna",
			"Repeticiones por pierna"
		],
		mistakes: [
			"Dejarte caer en la silla",
			"Rodilla hacia adentro",
			"Despegar el talón"
		],
		caution: "Si la rodilla duele (no solo cansa), regresa a la búlgara unas semanas."
	},
	{
		id: "pistol-assisted",
		name: "Pistol agarrado de la puerta",
		slot: "pierna",
		level: 7,
		mode: "reps",
		range: [4, 8],
		muscles: {
			cuadriceps: 1,
			gluteos: 1,
			core: .5
		},
		equipment: ["puerta"],
		cues: [
			"Toma las dos manijas o el marco de una puerta bien cerrada",
			"Una pierna estirada al frente; baja lo más profundo que puedas en la otra",
			"Usa las manos solo lo necesario: cada semana jala menos",
			"Repeticiones por pierna"
		],
		mistakes: ["Jalar con los brazos en vez de empujar con la pierna", "Rodilla hacia adentro"],
		caution: "Si la rodilla duele (no solo cansa), regresa a la pistol a una silla."
	},
	{
		id: "pistol",
		name: "Pistol squat",
		slot: "pierna",
		level: 8,
		mode: "reps",
		range: [3, 8],
		muscles: {
			cuadriceps: 1,
			gluteos: 1,
			core: .5
		},
		equipment: ["nada"],
		cues: [
			"Brazos al frente para equilibrarte, una pierna estirada sin tocar el piso",
			"Baja lento hasta el fondo con el talón pegado",
			"Sube empujando con el talón, pecho arriba",
			"Repeticiones por pierna"
		],
		mistakes: [
			"Talón despegado",
			"Rodilla hacia adentro",
			"Rebotar abajo"
		],
		caution: "Si la rodilla duele (no solo cansa), regresa a la versión agarrado de la puerta."
	},
	{
		id: "glute-bridge",
		name: "Puente de glúteo",
		slot: "bisagra",
		level: 1,
		mode: "reps",
		range: [12, 20],
		muscles: {
			gluteos: 1,
			isquios: .5
		},
		equipment: ["nada"],
		cues: ["Boca arriba, rodillas dobladas, talones cerca", "Sube la cadera apretando glúteos 1 segundo arriba"],
		mistakes: ["Arquear la espalda baja en vez de usar glúteo"]
	},
	{
		id: "single-bridge",
		name: "Puente a una pierna",
		slot: "bisagra",
		level: 2,
		mode: "reps",
		range: [8, 15],
		muscles: {
			gluteos: 1,
			isquios: .5
		},
		equipment: ["nada"],
		cues: ["Una pierna estirada al aire", "Cadera pareja, no se gira"],
		mistakes: []
	},
	{
		id: "rdl-backpack",
		name: "Peso muerto rumano con mochila",
		slot: "bisagra",
		level: 3,
		mode: "reps",
		range: [10, 15],
		muscles: {
			isquios: 1,
			gluteos: 1,
			espalda: .5
		},
		equipment: ["mochila"],
		cues: [
			"Rodillas apenas dobladas, cadera hacia atrás",
			"Espalda recta, mochila pegada a las piernas",
			"Baja hasta sentir el estiramiento atrás del muslo"
		],
		mistakes: ["Espalda redonda", "Convertirlo en sentadilla"]
	},
	{
		id: "calf-raise",
		name: "Elevación de talones",
		slot: "pantorrilla",
		level: 1,
		mode: "reps",
		range: [12, 25],
		muscles: { pantorrillas: 1 },
		equipment: ["nada"],
		cues: ["En el borde de un escalón para bajar más", "Arriba aguanta 1 segundo, baja lento"],
		mistakes: ["Rebotar"]
	},
	{
		id: "calf-raise-single",
		name: "Talones a una pierna",
		slot: "pantorrilla",
		level: 2,
		mode: "reps",
		range: [10, 20],
		muscles: { pantorrillas: 1 },
		equipment: ["nada"],
		cues: ["Apóyate con una mano en la pared solo para el equilibrio"],
		mistakes: []
	},
	{
		id: "plank",
		name: "Plancha",
		slot: "core",
		level: 1,
		mode: "seconds",
		range: [20, 60],
		muscles: { core: 1 },
		equipment: ["nada"],
		cues: ["Antebrazos bajo hombros, cuerpo en línea", "Aprieta glúteos y mete costillas"],
		mistakes: ["Cadera caída", "Aguantar la respiración"]
	},
	{
		id: "dead-bug",
		name: "Dead bug",
		slot: "core",
		level: 2,
		mode: "reps",
		range: [8, 15],
		muscles: { core: 1 },
		equipment: ["nada"],
		cues: ["Espalda baja pegada al piso todo el tiempo", "Brazo y pierna contrarios bajan lento"],
		mistakes: ["Despegar la espalda"]
	},
	{
		id: "hollow",
		name: "Hollow hold",
		slot: "core",
		level: 3,
		mode: "seconds",
		range: [15, 45],
		muscles: { core: 1 },
		equipment: ["nada"],
		cues: [
			"Boca arriba, pega la espalda baja al piso: no debe caber tu mano debajo",
			"Despega hombros y cabeza, brazos estirados junto a las orejas (más fácil: brazos a los lados)",
			"Despega las piernas rectas y juntas, a un palmo del piso (más fácil: rodillas dobladas)",
			"Forma de plátano y aguanta respirando; si la espalda baja se despega, sube las piernas"
		],
		mistakes: ["Arquear la espalda baja", "Aguantar la respiración"]
	},
	{
		id: "tuck-lsit",
		name: "L-sit recogido en paralelas",
		slot: "core",
		level: 4,
		mode: "seconds",
		range: [10, 30],
		muscles: {
			core: 1,
			triceps: .5,
			hombros: .5
		},
		equipment: ["paralelas"],
		cues: [
			"Siéntate en el piso entre las mini paralelas y agárralas a la altura de la cadera",
			"Brazos completamente rectos: empuja hacia abajo y aleja los hombros de las orejas",
			"Sube las rodillas al pecho y despega la cadera y los pies del piso",
			"Aguanta. Si aún no despegas, empieza con un pie apoyado"
		],
		mistakes: ["Hombros encogidos", "Doblar los codos"]
	},
	{
		id: "wrist-curl",
		name: "Curl de muñeca con libros",
		slot: "antebrazo_flex",
		level: 1,
		mode: "reps",
		range: [12, 20],
		muscles: { antebrazo: 1 },
		equipment: ["libros", "mochila"],
		cues: [
			"Antebrazo apoyado en el muslo, palma arriba",
			"Solo se mueve la muñeca",
			"Mochila o libro sujeto con fuerza"
		],
		mistakes: ["Mover el codo"]
	},
	{
		id: "wrist-extension",
		name: "Extensión de muñeca",
		slot: "antebrazo_ext",
		level: 1,
		mode: "reps",
		range: [12, 20],
		muscles: { antebrazo: 1 },
		equipment: ["libros", "mochila"],
		cues: ["Igual pero palma abajo", "Usa menos peso que en el curl"],
		mistakes: []
	},
	{
		id: "backpack-hold",
		name: "Agarre sosteniendo la mochila",
		slot: "agarre",
		level: 1,
		mode: "seconds",
		range: [20, 45],
		muscles: { antebrazo: 1 },
		equipment: ["mochila"],
		cues: ["De pie, brazo estirado, aprieta el asa", "Camina por la casa si quieres"],
		mistakes: []
	},
	{
		id: "book-pinch",
		name: "Pinza de libros",
		slot: "agarre",
		level: 2,
		mode: "seconds",
		range: [15, 40],
		muscles: { antebrazo: 1 },
		equipment: ["libros"],
		cues: ["Sostén un libro grueso solo con la punta de los dedos y el pulgar"],
		mistakes: []
	},
	{
		id: "copenhagen",
		name: "Copenhagen corto (rodilla en banco)",
		slot: "aductor",
		level: 1,
		mode: "reps",
		range: [4, 12],
		muscles: {
			aductores: 1,
			core: .5
		},
		equipment: ["silla"],
		source: "HAROY",
		cues: [
			"De lado, antebrazo en el piso con el codo bajo el hombro",
			"La pierna de arriba apoyada en la silla desde la rodilla hasta el tobillo",
			"Sube la cadera hasta que el cuerpo quede recto y la pierna de abajo toque la silla por debajo",
			"Baja en 2 o 3 segundos. Las repeticiones son por lado"
		],
		mistakes: ["Dejar caer la cadera hacia atrás", "Rebotar abajo"],
		caution: "Si la ingle duele (no solo cansa), para y prueba otro día con menos repeticiones."
	},
	{
		id: "nordic",
		name: "Nórdico de isquios",
		slot: "nordico",
		level: 1,
		mode: "reps",
		range: [3, 8],
		muscles: {
			isquios: 1,
			gluteos: .5
		},
		equipment: ["nada"],
		source: "NORDIC",
		cues: [
			"De rodillas sobre un cojín, con los talones atorados bajo un sillón o que alguien te sostenga los tobillos",
			"Cuerpo recto de rodillas a cabeza, glúteos apretados",
			"Déjate caer hacia adelante lo más lento que puedas, frenando con los isquios",
			"Cuando ya no aguantes, frena con las manos y empújate de regreso arriba"
		],
		mistakes: ["Doblar la cadera (sentarte hacia atrás)", "Caer de golpe sin frenar"],
		caution: "Los primeros días dejan agujetas fuertes atrás del muslo: empieza con 3 repeticiones lentas. Si te dejan adolorido para jugar, hazlo después del partido en vez de antes."
	},
	{
		id: "wrist-roller",
		name: "Enrollador de muñeca casero",
		slot: "agarre",
		level: 3,
		mode: "reps",
		range: [3, 6],
		muscles: { antebrazo: 1 },
		equipment: ["palo"],
		cues: [
			"Palo de escoba con una cuerda y una botella de agua colgando",
			"Enrolla la cuerda girando las muñecas hasta subir la botella y bájala lento",
			"Cada subida y bajada cuenta como una repetición"
		],
		mistakes: []
	},
	{
		id: "pushup-archer",
		name: "Lagartija arquero",
		slot: "empuje",
		level: 9,
		mode: "reps",
		range: [4, 10],
		muscles: {
			pecho: 1,
			triceps: .5,
			hombros: .5
		},
		equipment: ["nada"],
		cues: [
			"Manos muy abiertas, mucho más que los hombros",
			"Baja hacia una mano mientras el otro brazo se queda casi recto",
			"Cuenta una por lado"
		],
		mistakes: ["Doblar los dos brazos igual", "Cadera caída"]
	},
	{
		id: "pushup-pseudo",
		name: "Lagartija pseudo plancha",
		slot: "empuje",
		level: 10,
		mode: "reps",
		range: [4, 10],
		muscles: {
			pecho: 1,
			hombros: 1,
			triceps: .5
		},
		equipment: ["nada"],
		cues: [
			"Manos a la altura de la cintura, dedos hacia los pies",
			"Inclínate hacia adelante antes de bajar",
			"Cuerpo recto como tabla"
		],
		mistakes: ["Manos a la altura del pecho", "Muñecas que duelen: calienta antes"],
		caution: "Si te duelen las muñecas, regresa a la arquero."
	},
	{
		id: "handstand-wall",
		name: "Parada de manos en la pared",
		slot: "hombro",
		level: 6,
		mode: "seconds",
		range: [15, 45],
		muscles: {
			hombros: 1,
			triceps: .5,
			core: .5
		},
		equipment: ["pared"],
		cues: [
			"Camina con los pies por la pared hasta quedar de cabeza",
			"Brazos rectos y empuja el piso",
			"Panza al frente de la pared, mirada a las manos"
		],
		mistakes: ["Espalda arqueada como plátano", "Subir sin saber bajar: practica la salida primero"]
	},
	{
		id: "pullup-scap",
		name: "Dominada escapular",
		slot: "aduccion",
		level: 1.5,
		mode: "reps",
		range: [6, 12],
		muscles: {
			espalda: 1,
			antebrazo: .5
		},
		equipment: ["barra"],
		cues: [
			"Cuélgate con brazos rectos",
			"Sube unos centímetros solo bajando los hombros, sin doblar codos",
			"Aguanta un segundo arriba"
		],
		mistakes: ["Doblar los codos", "Encoger los hombros a las orejas"]
	},
	{
		id: "chinup",
		name: "Chin up (palmas hacia ti)",
		slot: "aduccion",
		level: 2.5,
		mode: "reps",
		range: [3, 10],
		muscles: {
			espalda: 1,
			biceps: 1
		},
		equipment: ["barra"],
		cues: [
			"Palmas hacia tu cara, manos al ancho de hombros",
			"Barbilla arriba de la barra",
			"Baja hasta brazos rectos"
		],
		mistakes: ["Medio rango", "Balancearte"]
	},
	{
		id: "cossack",
		name: "Sentadilla cosaca",
		slot: "aductor",
		level: 2,
		mode: "reps",
		range: [5, 10],
		muscles: {
			aductores: 1,
			cuadriceps: .5,
			gluteos: .5
		},
		equipment: ["nada"],
		cues: [
			"Piernas muy abiertas",
			"Baja hacia un lado con la otra pierna recta y punta arriba",
			"Talón pegado al piso"
		],
		mistakes: ["Despegar el talón", "Ir más abajo de lo que controlas"]
	},
	{
		id: "shrimp-squat",
		name: "Sentadilla camarón asistida",
		slot: "pierna",
		level: 5.5,
		mode: "reps",
		range: [3, 8],
		muscles: {
			cuadriceps: 1,
			gluteos: 1
		},
		equipment: ["nada"],
		cues: [
			"Dobla una pierna atrás y agárrala del tobillo",
			"Baja hasta que la rodilla de atrás toque el piso",
			"Con la mano libre agárrate de la pared o de una silla"
		],
		mistakes: ["Rodilla que se va hacia adentro", "Caer de golpe"]
	},
	{
		id: "hip-thrust-couch",
		name: "Hip thrust en el sillón",
		slot: "bisagra",
		level: 2.5,
		mode: "reps",
		range: [10, 20],
		muscles: {
			gluteos: 1,
			isquios: .5
		},
		equipment: ["silla"],
		cues: [
			"Espalda alta recargada en el sillón o banco",
			"Sube la cadera hasta quedar como mesa",
			"Aprieta glúteos un segundo arriba"
		],
		mistakes: ["Arquear la espalda baja", "Empujar con las puntas"]
	},
	{
		id: "single-rdl",
		name: "Peso muerto a una pierna",
		slot: "bisagra",
		level: 4,
		mode: "reps",
		range: [6, 12],
		muscles: {
			isquios: 1,
			gluteos: 1,
			core: .5
		},
		equipment: ["nada"],
		cues: [
			"De pie en una pierna, rodilla apenas doblada",
			"Inclínate con la espalda recta mientras la otra pierna sube atrás",
			"Regresa apretando el glúteo"
		],
		mistakes: ["Redondear la espalda", "Girar la cadera"]
	},
	{
		id: "side-plank",
		name: "Plancha lateral",
		slot: "core",
		level: .5,
		mode: "seconds",
		range: [20, 45],
		muscles: { core: 1 },
		equipment: ["nada"],
		cues: [
			"Codo debajo del hombro",
			"Cuerpo en línea de cabeza a pies",
			"Cuenta un lado y luego el otro"
		],
		mistakes: ["Cadera caída", "Codo adelantado"]
	},
	{
		id: "hanging-knee",
		name: "Rodillas al pecho colgado",
		slot: "core",
		level: 3.5,
		mode: "reps",
		range: [6, 15],
		muscles: {
			core: 1,
			antebrazo: .5
		},
		equipment: ["barra"],
		cues: [
			"Cuélgate con brazos rectos",
			"Sube las rodillas al pecho redondeando la espalda baja",
			"Baja lento sin columpiarte"
		],
		mistakes: ["Usar impulso", "Solo subir las piernas sin enrollar la cadera"]
	},
	{
		id: "calf-step",
		name: "Talones en escalón",
		slot: "pantorrilla",
		level: 3,
		mode: "reps",
		range: [10, 20],
		muscles: { pantorrillas: 1 },
		equipment: ["nada"],
		cues: [
			"Puntas en la orilla de un escalón, talones al aire",
			"Baja el talón lo más que puedas y sube a puntitas",
			"Agárrate de la pared"
		],
		mistakes: ["Rebotar abajo", "Medio rango"]
	},
	{
		id: "gym-machine-press",
		name: "Press de pecho en máquina",
		slot: "empuje",
		level: 1,
		mode: "reps",
		range: [8, 12],
		muscles: {
			pecho: 1,
			triceps: .5,
			hombros: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Ajusta el asiento: agarres a la altura del pecho",
			"Empuja sin bloquear los codos",
			"Regresa en 2 segundos"
		],
		mistakes: ["Despegar la espalda del respaldo", "Rebotar al final"],
		caution: "Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva."
	},
	{
		id: "gym-db-press",
		name: "Press con mancuernas en banco",
		slot: "empuje",
		level: 2,
		mode: "reps",
		range: [8, 12],
		muscles: {
			pecho: 1,
			triceps: .5,
			hombros: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Acostado, mancuernas a los lados del pecho",
			"Codos a 45 grados del cuerpo, no abiertos en cruz",
			"Empuja hacia arriba y junta un poco al final"
		],
		mistakes: ["Bajar sin control", "Arquear de más la espalda"],
		caution: "Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva."
	},
	{
		id: "gym-bench",
		name: "Press de banca con barra",
		slot: "empuje",
		level: 3,
		mode: "reps",
		range: [6, 10],
		muscles: {
			pecho: 1,
			triceps: 1,
			hombros: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Ojos debajo de la barra, pies firmes en el piso",
			"Baja la barra a la parte baja del pecho",
			"Siempre con alguien que te cuide"
		],
		mistakes: ["Rebotar la barra en el pecho", "Levantar sin quien te cuide"],
		caution: "Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva."
	},
	{
		id: "gym-db-shoulder",
		name: "Press de hombro con mancuernas",
		slot: "hombro",
		level: 1,
		mode: "reps",
		range: [8, 12],
		muscles: {
			hombros: 1,
			triceps: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Sentado con respaldo, mancuernas a la altura de las orejas",
			"Empuja arriba sin chocarlas",
			"Abdomen apretado"
		],
		mistakes: ["Arquear la espalda baja", "Bajar a medias"],
		caution: "Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva."
	},
	{
		id: "gym-lateral",
		name: "Elevaciones laterales",
		slot: "hombro",
		level: 2,
		mode: "reps",
		range: [10, 15],
		muscles: { hombros: 1 },
		equipment: ["gym"],
		gym: true,
		cues: [
			"Mancuernas ligeras, codos apenas doblados",
			"Sube los brazos a los lados hasta los hombros",
			"Baja en 2 segundos"
		],
		mistakes: ["Columpiarte", "Subir más arriba de los hombros"]
	},
	{
		id: "gym-cable-row",
		name: "Remo en polea baja",
		slot: "jalon",
		level: 1,
		mode: "reps",
		range: [8, 12],
		muscles: {
			espalda: 1,
			biceps: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Pecho alto, espalda recta",
			"Jala el agarre al ombligo juntando omóplatos",
			"Regresa estirando los brazos sin encorvarte"
		],
		mistakes: ["Echarte para atrás para jalar", "Redondear la espalda"]
	},
	{
		id: "gym-db-row",
		name: "Remo con mancuerna a una mano",
		slot: "jalon",
		level: 2,
		mode: "reps",
		range: [8, 12],
		muscles: {
			espalda: 1,
			biceps: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Rodilla y mano en el banco, espalda plana",
			"Jala la mancuerna hacia la cadera",
			"Cuenta un lado y luego el otro"
		],
		mistakes: ["Girar el torso", "Jalar hacia el hombro"]
	},
	{
		id: "gym-pulldown",
		name: "Jalón al pecho",
		slot: "aduccion",
		level: 1,
		mode: "reps",
		range: [8, 12],
		muscles: {
			espalda: 1,
			biceps: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Agarre un poco más abierto que los hombros",
			"Jala la barra a la parte alta del pecho",
			"Sube controlado hasta brazos rectos"
		],
		mistakes: ["Jalar detrás de la nuca", "Echarte muy atrás"]
	},
	{
		id: "gym-assisted-pullup",
		name: "Dominada asistida en máquina",
		slot: "aduccion",
		level: 2,
		mode: "reps",
		range: [5, 10],
		muscles: {
			espalda: 1,
			biceps: 1
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Más peso en la máquina es más ayuda",
			"Barbilla arriba de la barra",
			"Cuando hagas 10, quita ayuda"
		],
		mistakes: ["Medio rango"]
	},
	{
		id: "gym-pullup",
		name: "Dominada",
		slot: "aduccion",
		level: 3,
		mode: "reps",
		range: [3, 10],
		muscles: {
			espalda: 1,
			biceps: 1,
			antebrazo: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: ["Brazos estirados abajo, barbilla arriba de la barra", "Con cinturón y disco cuando hagas 10"],
		mistakes: ["Medio rango", "Patear para subir"]
	},
	{
		id: "gym-face-pull",
		name: "Face pull en polea",
		slot: "jalon_ancho",
		level: 1,
		mode: "reps",
		range: [12, 15],
		muscles: {
			espalda: 1,
			hombros: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Polea a la altura de la cara, con cuerda",
			"Jala hacia la frente abriendo las manos",
			"Codos altos"
		],
		mistakes: ["Peso de más que te hace echarte para atrás"]
	},
	{
		id: "gym-db-curl",
		name: "Curl con mancuernas",
		slot: "biceps",
		level: 1,
		mode: "reps",
		range: [8, 12],
		muscles: {
			biceps: 1,
			antebrazo: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Codos pegados al cuerpo",
			"Sube girando la palma hacia arriba",
			"Baja en 2 segundos"
		],
		mistakes: ["Columpiar la espalda"]
	},
	{
		id: "gym-goblet",
		name: "Sentadilla goblet",
		slot: "pierna",
		level: 1,
		mode: "reps",
		range: [8, 12],
		muscles: {
			cuadriceps: 1,
			gluteos: 1
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Mancuerna pegada al pecho",
			"Baja entre las piernas con el pecho alto",
			"Rodillas siguen la dirección de los pies"
		],
		mistakes: ["Talones despegados", "Rodillas hacia adentro"],
		caution: "Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva."
	},
	{
		id: "gym-leg-press",
		name: "Prensa de piernas",
		slot: "pierna",
		level: 2,
		mode: "reps",
		range: [8, 15],
		muscles: {
			cuadriceps: 1,
			gluteos: 1
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Pies al ancho de hombros en la plataforma",
			"Baja hasta 90 grados sin despegar la cadera",
			"Empuja con todo el pie"
		],
		mistakes: ["Bloquear las rodillas arriba", "Despegar la espalda baja"],
		caution: "Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva."
	},
	{
		id: "gym-squat",
		name: "Sentadilla con barra",
		slot: "pierna",
		level: 3,
		mode: "reps",
		range: [6, 10],
		muscles: {
			cuadriceps: 1,
			gluteos: 1,
			core: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"En el rack, con seguros a la altura correcta",
			"Barra en la parte alta de la espalda",
			"Baja con el pecho alto y sube empujando el piso"
		],
		mistakes: ["Redondear la espalda", "Cargar más de lo que controlas"],
		caution: "Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva."
	},
	{
		id: "gym-rdl",
		name: "Peso muerto rumano con mancuernas",
		slot: "bisagra",
		level: 1,
		mode: "reps",
		range: [8, 12],
		muscles: {
			isquios: 1,
			gluteos: 1
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Rodillas apenas dobladas",
			"Lleva la cadera atrás y baja las mancuernas pegadas a las piernas",
			"Espalda recta todo el tiempo"
		],
		mistakes: ["Redondear la espalda", "Doblar mucho las rodillas"],
		caution: "Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva."
	},
	{
		id: "gym-hip-thrust",
		name: "Hip thrust con barra",
		slot: "bisagra",
		level: 2,
		mode: "reps",
		range: [8, 12],
		muscles: {
			gluteos: 1,
			isquios: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Espalda alta en el banco, barra con protector en la cadera",
			"Sube hasta quedar como mesa",
			"Aprieta glúteos arriba"
		],
		mistakes: ["Arquear la espalda baja"]
	},
	{
		id: "gym-leg-curl",
		name: "Curl femoral en máquina",
		slot: "nordico",
		level: 1,
		mode: "reps",
		range: [10, 15],
		muscles: { isquios: 1 },
		equipment: ["gym"],
		gym: true,
		cues: [
			"Rodilla alineada con el eje de la máquina",
			"Dobla las piernas hasta el fondo",
			"Regresa lento"
		],
		mistakes: ["Levantar la cadera"]
	},
	{
		id: "gym-calf",
		name: "Pantorrilla en máquina",
		slot: "pantorrilla",
		level: 1,
		mode: "reps",
		range: [10, 15],
		muscles: { pantorrillas: 1 },
		equipment: ["gym"],
		gym: true,
		cues: ["Baja el talón todo lo que puedas", "Sube a puntitas y aguanta un segundo"],
		mistakes: ["Rebotar", "Medio rango"]
	},
	{
		id: "gym-cable-crunch",
		name: "Crunch en polea",
		slot: "core",
		level: 1,
		mode: "reps",
		range: [10, 15],
		muscles: { core: 1 },
		equipment: ["gym"],
		gym: true,
		cues: [
			"De rodillas, cuerda junto a la cabeza",
			"Enrolla la espalda llevando los codos a los muslos",
			"Cadera quieta"
		],
		mistakes: ["Jalar con los brazos", "Sentarte en los talones"]
	},
	{
		id: "gym-hanging-leg",
		name: "Elevación de piernas colgado",
		slot: "core",
		level: 2,
		mode: "reps",
		range: [6, 12],
		muscles: {
			core: 1,
			antebrazo: .5
		},
		equipment: ["gym"],
		gym: true,
		cues: [
			"Cuélgate quieto",
			"Sube las piernas enrollando la cadera",
			"Baja lento sin columpiarte"
		],
		mistakes: ["Impulso"]
	}
];
/** Las dos sesiones del método de Juanma (torso y pierna), adaptadas a casa. */
var TEMPLATES = [{
	id: "torso",
	name: "Torso",
	slots: [
		"empuje",
		"jalon",
		"hombro",
		"jalon_ancho",
		"biceps",
		"aduccion",
		"cuello_flex",
		"cuello_ext"
	]
}, {
	id: "pierna",
	name: "Pierna y core",
	slots: [
		"pierna",
		"bisagra",
		"pantorrilla",
		"core",
		"antebrazo_flex",
		"agarre"
	]
}];
/** Blindaje de futbolista: dos ejercicios con ensayos que bajan lesiones de ingle e isquio. Va en días de fútbol. */
var SHIELD_SLOTS = ["aductor", "nordico"];
var BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));
function exercise(id) {
	return BY_ID.get(id);
}
/**
* 29-nov: Libre, Redes y Mi rutina guardan la serie con el NOMBRE del catálogo ("Lagartijas"), no con
* el id del coach. El coach solo buscaba por id, así que esas series no contaban para la recuperación
* ni para "Esta semana": podía decir "te toca torso" con el pecho recién entrenado. El orden importa:
* lo más específico primero ("talones en wall sit" es pantorrilla, "pike push up" es hombro).
*/
var POR_NOMBRE = [
	[/burpee|jumping|climber|cuerda|cindy|wod/, {}],
	[/talon/, { pantorrillas: 1 }],
	[/nordic|isquio|femoral/, {
		isquios: 1,
		gluteos: .5
	}],
	[/puente|gluteo|hip thrust/, {
		gluteos: 1,
		isquios: .5
	}],
	[/aductor|copenhag/, { aductores: 1 }],
	[/cuello/, { cuello: 1 }],
	[/abs|abdom|plancha|hollow|russian|crunch|\bl sit|dragon|v-up|toes|core|elevaciones? de piernas|leg raise|bicicleta|escalador/, { core: 1 }],
	[/handstand|pike|parado de cabeza|planche/, {
		hombros: 1,
		triceps: .5
	}],
	[/diamante|tricep|fondos en banco/, {
		triceps: 1,
		pecho: .5
	}],
	[/lagartij|push|fondo|pecho/, {
		pecho: 1,
		triceps: .5,
		hombros: .5
	}],
	[/hombro/, {
		hombros: 1,
		triceps: .5
	}],
	[/bicep|curl/, {
		biceps: 1,
		antebrazo: .5
	}],
	[/domin|chin|pull|remo|australian|lever|muscle up|espalda|toalla/, {
		espalda: 1,
		biceps: .5
	}],
	[/antebrazo|colgar|agarre/, { antebrazo: 1 }],
	[/sentadill|squat|desplante|zancada|wall sit|pierna|pistol|step|salto/, {
		cuadriceps: 1,
		gluteos: .5
	}]
];
/** Qué músculos trabaja una serie, venga del coach (por id) o de Libre y Redes (por nombre). */
function musculosDeSerie(name) {
	const ex = exercise(name);
	if (ex) return ex.muscles;
	const n = name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
	return POR_NOMBRE.find(([re]) => re.test(n))?.[1] ?? {};
}
/** Si una serie es de torso o de pierna, por su músculo principal. */
function grupoDeSerie(name) {
	const principal = Object.entries(musculosDeSerie(name)).find(([, w]) => w === 1)?.[0];
	return MUSCLES.find((m) => m.id === principal)?.group ?? null;
}
/** La escalera de casa de un patrón (sin los del gym). */
function ladder(slot) {
	return EXERCISES.filter((e) => e.slot === slot && !e.gym).sort((a, b) => a.level - b.level);
}
/** 22-dic: la escalera del gimnasio de un patrón. Vacía si ese patrón no tiene versión de gym. */
function gymLadder(slot) {
	return EXERCISES.filter((e) => e.slot === slot && e.gym).sort((a, b) => a.level - b.level);
}
var escaleraDe = (e) => e.gym ? gymLadder(e.slot) : ladder(e.slot);
function nextInLadder(id) {
	const e = exercise(id);
	if (!e) return void 0;
	const up = escaleraDe(e).filter((x) => x.level > e.level);
	return up.find((x) => x.mode === e.mode && x.level - e.level <= 2) ?? up[0];
}
/** El escalón de abajo, para cuando todavía no sale con buena técnica. */
function prevInLadder(id, equipment) {
	const e = exercise(id);
	if (!e) return void 0;
	return escaleraDe(e).filter((x) => x.level < e.level && (!equipment || x.equipment.every((q) => q === "nada" || equipment.includes(q)))).pop();
}
// src/lib/musculoNombre.ts
var GUESS = [
	[/handstand|pike|hombro|parado de cabeza|planche/, "Hombros"],
	[/lagartij|push|fondo|pecho/, "Pecho"],
	[/domin|chin|pull|remo|australian|lever|muscle up|espalda|toalla/, "Espalda"],
	[/sentadill|squat|desplante|zancada|talon|gluteo|wall sit|puente|pierna|nordic/, "Piernas"],
	[/abs|abdom|plancha|hollow|russian|crunch|l sit|dragon|v-up|toes/, "Abdomen"],
	[/bicep|tricep|curl|brazo|antebrazo|colgar/, "Brazos"]
];
var sinAcentos = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
function musculoDeNombre(name) {
	const n = sinAcentos(name);
	return GUESS.find(([re]) => re.test(n))?.[1] ?? null;
}
// src/lib/deportes.ts
var TODO = [
	"Pecho",
	"Espalda",
	"Hombros",
	"Brazos",
	"Abdomen",
	"Piernas"
];
var RAQUETA = {
	hombros: 1,
	antebrazo: 1,
	cuadriceps: .5,
	pantorrillas: .5
};
var DEPORTES = [
	{
		id: "futbol",
		name: "Fútbol",
		musculos: ["Piernas"],
		cuerpo: {
			cuadriceps: 1,
			isquios: 1,
			gluteos: 1,
			pantorrillas: 1,
			aductores: .5
		},
		alias: [
			"soccer",
			"fut",
			"cascarita"
		]
	},
	{
		id: "basquet",
		name: "Básquet",
		musculos: ["Piernas", "Hombros"],
		cuerpo: {
			cuadriceps: 1,
			pantorrillas: 1,
			gluteos: .5,
			hombros: .5
		},
		alias: [
			"basketball",
			"basket",
			"baloncesto"
		]
	},
	{
		id: "voleibol",
		name: "Vóleibol",
		musculos: ["Piernas", "Hombros"],
		cuerpo: {
			cuadriceps: 1,
			pantorrillas: 1,
			hombros: 1,
			gluteos: .5
		},
		alias: [
			"volleyball",
			"voley",
			"volei"
		]
	},
	{
		id: "americano",
		name: "Fútbol americano",
		musculos: [
			"Piernas",
			"Pecho",
			"Hombros"
		],
		cuerpo: {
			cuadriceps: 1,
			gluteos: 1,
			pecho: .5,
			hombros: .5,
			core: .5
		},
		alias: [
			"football americano",
			"tochito",
			"tocho"
		]
	},
	{
		id: "beisbol",
		name: "Béisbol",
		musculos: ["Hombros", "Brazos"],
		cuerpo: {
			hombros: 1,
			antebrazo: .5,
			core: .5
		},
		alias: ["baseball", "softbol"]
	},
	{
		id: "rugby",
		name: "Rugby",
		musculos: [
			"Piernas",
			"Pecho",
			"Hombros"
		],
		cuerpo: {
			cuadriceps: 1,
			gluteos: 1,
			pecho: .5,
			hombros: .5,
			cuello: .5
		}
	},
	{
		id: "hockey",
		name: "Hockey",
		musculos: ["Piernas"],
		cuerpo: {
			cuadriceps: 1,
			gluteos: 1,
			aductores: .5
		}
	},
	{
		id: "handball",
		name: "Handball",
		musculos: ["Piernas", "Hombros"],
		cuerpo: {
			hombros: 1,
			cuadriceps: 1,
			pantorrillas: .5
		},
		alias: ["balonmano"]
	},
	{
		id: "escalar",
		name: "Escalar",
		musculos: [
			"Espalda",
			"Brazos",
			"Abdomen"
		],
		cuerpo: {
			espalda: 1,
			biceps: 1,
			antebrazo: 1,
			hombros: .5,
			core: .5
		},
		alias: [
			"climbing",
			"climb",
			"boulder",
			"bulder",
			"escalada",
			"rocodromo",
			"muro",
			"roca"
		]
	},
	{
		id: "nadar",
		name: "Nadar",
		musculos: [
			"Espalda",
			"Hombros",
			"Pecho"
		],
		cuerpo: {
			espalda: 1,
			hombros: 1,
			pecho: .5,
			triceps: .5
		},
		alias: [
			"natacion",
			"swim",
			"alberca"
		]
	},
	{
		id: "box",
		name: "Box",
		musculos: [
			"Hombros",
			"Brazos",
			"Abdomen"
		],
		cuerpo: {
			hombros: 1,
			triceps: .5,
			core: .5,
			pantorrillas: .5
		},
		alias: ["boxeo", "boxing"]
	},
	{
		id: "artes",
		name: "Artes marciales",
		musculos: [
			"Piernas",
			"Abdomen",
			"Hombros"
		],
		cuerpo: {
			cuadriceps: 1,
			gluteos: 1,
			aductores: .5,
			core: .5
		},
		alias: [
			"karate",
			"taekwondo",
			"kung fu",
			"muay thai",
			"kickboxing"
		]
	},
	{
		id: "lucha",
		name: "Lucha o jiu-jitsu",
		musculos: [
			"Espalda",
			"Brazos",
			"Abdomen"
		],
		cuerpo: {
			espalda: 1,
			antebrazo: 1,
			core: 1,
			biceps: .5,
			cuello: .5
		},
		alias: [
			"bjj",
			"judo",
			"grappling",
			"wrestling"
		]
	},
	{
		id: "correr",
		name: "Correr",
		musculos: ["Piernas"],
		cuerpo: {
			cuadriceps: 1,
			pantorrillas: 1,
			isquios: .5,
			gluteos: .5
		},
		alias: [
			"running",
			"trotar",
			"run"
		]
	},
	{
		id: "bici",
		name: "Bici",
		musculos: ["Piernas"],
		cuerpo: {
			cuadriceps: 1,
			gluteos: .5,
			pantorrillas: .5
		},
		alias: [
			"bicicleta",
			"ciclismo",
			"cycling",
			"spinning"
		]
	},
	{
		id: "caminar",
		name: "Caminar",
		musculos: ["Piernas"],
		cuerpo: {},
		alias: ["walk"]
	},
	{
		id: "senderismo",
		name: "Senderismo",
		musculos: ["Piernas"],
		cuerpo: {
			cuadriceps: 1,
			gluteos: 1,
			pantorrillas: .5
		},
		alias: [
			"hiking",
			"cerro",
			"montana"
		]
	},
	{
		id: "tenis",
		name: "Tenis",
		musculos: [
			"Hombros",
			"Brazos",
			"Piernas"
		],
		cuerpo: RAQUETA,
		alias: ["tennis"]
	},
	{
		id: "padel",
		name: "Pádel",
		musculos: [
			"Hombros",
			"Brazos",
			"Piernas"
		],
		cuerpo: RAQUETA
	},
	{
		id: "frontenis",
		name: "Frontenis",
		musculos: [
			"Hombros",
			"Brazos",
			"Piernas"
		],
		cuerpo: RAQUETA,
		alias: ["fronton", "squash"]
	},
	{
		id: "pingpong",
		name: "Ping pong",
		musculos: ["Brazos"],
		cuerpo: { antebrazo: .5 },
		alias: ["tenis de mesa"]
	},
	{
		id: "badminton",
		name: "Bádminton",
		musculos: ["Hombros", "Piernas"],
		cuerpo: {
			hombros: 1,
			cuadriceps: .5,
			pantorrillas: .5
		}
	},
	{
		id: "remo",
		name: "Remo",
		musculos: [
			"Espalda",
			"Brazos",
			"Piernas"
		],
		cuerpo: {
			espalda: 1,
			cuadriceps: 1,
			biceps: .5,
			antebrazo: .5
		},
		alias: ["rowing", "kayak"]
	},
	{
		id: "surf",
		name: "Surf",
		musculos: ["Espalda", "Hombros"],
		cuerpo: {
			espalda: 1,
			hombros: 1,
			core: .5
		}
	},
	{
		id: "patinar",
		name: "Patinar o skate",
		musculos: ["Piernas"],
		cuerpo: {
			cuadriceps: 1,
			gluteos: 1,
			aductores: .5
		},
		alias: [
			"skate",
			"patineta",
			"patines"
		]
	},
	{
		id: "baile",
		name: "Baile",
		musculos: ["Piernas"],
		cuerpo: {
			cuadriceps: .5,
			pantorrillas: .5
		},
		alias: ["danza", "dance"]
	},
	{
		id: "yoga",
		name: "Yoga",
		musculos: [],
		cuerpo: {}
	},
	{
		id: "pilates",
		name: "Pilates",
		musculos: ["Abdomen"],
		cuerpo: { core: 1 }
	},
	{
		id: "crossfit",
		name: "CrossFit",
		musculos: TODO,
		cuerpo: {
			cuadriceps: 1,
			gluteos: 1,
			hombros: 1,
			espalda: .5,
			pecho: .5,
			core: .5
		}
	},
	{
		id: "pesas",
		name: "Gimnasio con pesas",
		musculos: TODO,
		cuerpo: {
			pecho: .5,
			espalda: .5,
			cuadriceps: .5,
			gluteos: .5
		},
		alias: [
			"gym",
			"gimnasio",
			"pesas"
		]
	},
	{
		id: "golf",
		name: "Golf",
		musculos: [],
		cuerpo: {}
	}
];
function deportePorId(id) {
	return DEPORTES.find((d) => d.id === id) ?? null;
}
function carga(minutos, intensidad) {
	return minutos * (intensidad >= 3 ? 2 : intensidad === 2 ? 1.5 : 1);
}
function nivelDe(c) {
	return c >= 120 ? "descanso" : c >= 45 ? "rebaja" : "nada";
}
function nombreDeporte(a) {
	return deportePorId(a.deporte)?.name ?? ((a.note ?? "").replace("Deporte:", "").trim() || "Otro deporte");
}
function deportesOn(data, day) {
	return data.activities.filter((a) => a.day === day && !!a.deporte);
}
function resumen(list) {
	if (!list.length) return null;
	const minutos = list.reduce((m, a) => m + (a.minutes ?? 0), 0);
	const c = list.reduce((m, a) => m + carga(a.minutes ?? 0, a.intensity ?? 2), 0);
	const musculos = [...new Set(list.flatMap((a) => deportePorId(a.deporte)?.musculos ?? []))];
	return {
		nivel: nivelDe(c),
		musculos,
		nombres: list.map(nombreDeporte),
		minutos
	};
}
function diaAntes(day) {
	const d = /* @__PURE__ */ new Date(`${day}T12:00:00`);
	d.setDate(d.getDate() - 1);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/**
* Lo que tus deportes le hacen a la rutina de HOY. Antes solo miraba el mismo día, pero las agujetas llegan
* al día siguiente (pico de 24 a 72 h, Cheung 2003): escalabas el lunes y el martes la rutina de espalda te
* pedía 5 rondas de dominadas. Ahora un deporte fuerte de ayer también quita esos músculos, nunca todo el día.
*/
function ajusteDe(data, day) {
	const hoy = resumen(deportesOn(data, day).filter((a) => !a.sinAjuste));
	const ayer = deportesOn(data, diaAntes(day)).filter((a) => !a.sinAjuste && cargaDe(a) >= 60);
	const musAyer = [...new Set(ayer.flatMap((a) => deportePorId(a.deporte)?.musculos ?? []))];
	if (!musAyer.length) return hoy;
	const nombresAyer = [...new Set(ayer.map(nombreDeporte))];
	if (!hoy) return {
		nivel: "rebaja",
		musculos: musAyer,
		nombres: [],
		minutos: 0,
		ayer: nombresAyer
	};
	return {
		...hoy,
		nivel: hoy.nivel === "descanso" ? "descanso" : "rebaja",
		musculos: [.../* @__PURE__ */ new Set([...hoy.musculos, ...musAyer])],
		ayer: nombresAyer
	};
}
function ajustar(rt, aj) {
	if (!aj || aj.nivel === "nada") return rt;
	if (aj.nivel === "descanso") return null;
	const usado = (name) => {
		const m = musculoDeNombre(name);
		return !!m && aj.musculos.includes(m);
	};
	const items = rt.items.filter((i) => i.when || !usado(i.name)).map((i) => !i.when && i.rounds ? {
		...i,
		rounds: Math.min(i.rounds, 2)
	} : i);
	if (!items.some((i) => !i.when)) return null;
	return {
		...rt,
		rounds: Math.min(rt.rounds, 2),
		items
	};
}
function cargaDe(a) {
	return carga(a.minutes ?? (a.kind === "football" ? 90 : 0), a.intensity ?? 2);
}
function cuerpoDeporte(id) {
	return deportePorId(id)?.cuerpo ?? {};
}
// src/lib/coach.ts
/**
* El coach de entrenamiento. Funciones puras: reciben tus datos y la hora, devuelven qué
* toca. Nada aquí adivina: cada recomendación sale de lo que registraste y de una regla
* escrita (casi todas del método de Juanma, ver juanma.ts).
*/
var HOUR = 36e5;
var DAY = 24 * HOUR;
function shift$1(day, n) {
	const d = /* @__PURE__ */ new Date(`${day}T12:00:00`);
	d.setDate(d.getDate() + n);
	return dateKey(d);
}
function weekday(day) {
	return (/* @__PURE__ */ new Date(`${day}T12:00:00`)).getDay();
}
function mondayOf$1(day) {
	return shift$1(day, -((weekday(day) + 6) % 7));
}
/** Una serie cuenta como dura si quedaron 3 o menos repeticiones en reserva (o no se anotó). */
function isHard(set) {
	return set.rir === void 0 || set.rir <= 3;
}
function setValue(set) {
	return set.reps ?? set.seconds ?? 0;
}
function footballEnd(day) {
	return (/* @__PURE__ */ new Date(`${day}T20:00:00`)).getTime();
}
/**
* Series duras que vale un deporte para el conteo de la semana: unos 30 de carga por serie, tope 4 por sesión.
* Es una estimación (ningún estudio traduce minutos de muro a series), pero evita que el coach te pida más
* espalda la semana que escalaste dos veces. Tope bajo a propósito: nunca sustituye una sesión completa.
*/
function seriesDeDeporte(carga) {
	return Math.min(4, Math.round(carga / 30));
}
function muscleStates(data, now = Date.now()) {
	const today = dateKey(new Date(now));
	const weekStart = shift$1(today, -6);
	const since = shift$1(today, -10);
	const recent = data.sets.filter((s) => s.day >= since && isHard(s));
	const sore = new Set(data.checkins.find((c) => c.day === today)?.soreness ?? []);
	const football = data.activities.filter((a) => a.kind === "football" && a.day >= shift$1(today, -3) && a.day <= today);
	const sports = data.activities.filter((a) => !!a.deporte && a.day >= shift$1(today, -3) && a.day <= today);
	return MUSCLES.map((m) => {
		let weekSets = 0;
		let lastAt = null;
		const perDay = /* @__PURE__ */ new Map();
		for (const set of recent) {
			const weight = musculosDeSerie(set.exercise)[m.id] ?? 0;
			if (!weight) continue;
			if (set.day >= weekStart) weekSets += weight;
			if (weight === 1) {
				const entry = perDay.get(set.day) ?? {
					sets: 0,
					failures: 0,
					last: 0
				};
				entry.sets++;
				if (set.rir === 0) entry.failures++;
				entry.last = Math.max(entry.last, set.at);
				perDay.set(set.day, entry);
				lastAt = Math.max(lastAt ?? 0, set.at);
			}
		}
		let readyAt = null;
		let reason = "Sin entrenar en los últimos días.";
		for (const [, entry] of perDay) {
			if (entry.sets < 2) continue;
			const extra = entry.sets >= 6 || entry.failures >= 3 ? 24 : 0;
			const at = entry.last + (m.recoveryHours + extra) * HOUR;
			if (!readyAt || at > readyAt) {
				readyAt = at;
				reason = extra ? "Sesión fuerte: necesita un día más." : "Entrenado hace poco.";
			}
		}
		if (m.group === "pierna") for (const game of football) {
			const at = footballEnd(game.day) + 36 * HOUR;
			if (!readyAt || at > readyAt) {
				readyAt = at;
				reason = "El fútbol ya cargó tus piernas.";
			}
		}
		for (const a of sports) {
			const w = cuerpoDeporte(a.deporte)[m.id] ?? 0;
			if (!w) continue;
			const c = cargaDe(a), end = footballEnd(a.day);
			if (a.day >= weekStart) weekSets += w * seriesDeDeporte(c);
			if (w !== 1 || c < 30) continue;
			lastAt = Math.max(lastAt ?? 0, end);
			if ((a.intensity ?? 2) < 2 || c < 45) continue;
			const extra = (a.intensity ?? 2) >= 3 && c >= 120 ? 24 : 0;
			const at = end + (m.recoveryHours + extra) * HOUR;
			if (!readyAt || at > readyAt) {
				readyAt = at;
				reason = `Descansa de ${nombreDeporte(a).toLowerCase()}${extra ? ", que fue fuerte" : ""}.`;
			}
		}
		if (sore.has(m.id)) {
			const at = (/* @__PURE__ */ new Date(`${shift$1(today, 1)}T08:00:00`)).getTime();
			if (!readyAt || at > readyAt) {
				readyAt = at;
				reason = "Reportaste agujetas hoy.";
			}
		}
		const recovering = readyAt !== null && readyAt > now;
		const idle = !recovering && (lastAt === null || now - lastAt > 5 * DAY);
		return {
			id: m.id,
			label: m.label,
			group: m.group,
			target: m.weekly,
			weekSets: Math.round(weekSets * 10) / 10,
			lastAt,
			readyAt: recovering ? readyAt : null,
			status: recovering ? "recuperando" : idle ? "pendiente" : "listo",
			reason: recovering ? reason : idle ? lastAt ? "Más de 5 días sin estímulo: es prioridad." : "Aún sin registros." : "Recuperado."
		};
	});
}
function readyLabel(at, now = Date.now()) {
	const d = new Date(at);
	const today = dateKey(new Date(now));
	const day = dateKey(d);
	const part = d.getHours() < 12 ? "en la mañana" : d.getHours() < 19 ? "en la tarde" : "en la noche";
	if (day === today) return `hoy ${part}`;
	if (day === shift$1(today, 1)) return `mañana ${part}`;
	return `el ${new Intl.DateTimeFormat("es-MX", { weekday: "long" }).format(d)} ${part}`;
}
/** Las sesiones de un ejercicio, de la más nueva a la más vieja. */
var sessionsOf = porDatos((data, exerciseId) => {
	const byDay = /* @__PURE__ */ new Map();
	for (const s of data.sets) if (s.exercise === exerciseId) {
		const l = byDay.get(s.day);
		if (l) l.push(s);
		else byDay.set(s.day, [s]);
	}
	return [...byDay.entries()].map(([day, sets]) => ({
		day,
		sets: sets.sort((a, b) => a.at - b.at)
	})).sort((a, b) => b.day.localeCompare(a.day));
});
var DEFAULT_START = {
	empuje: "pushup",
	hombro: "pike",
	jalon: "row-backpack",
	jalon_ancho: "row-backpack-1arm",
	aduccion: "floor-towel-pull",
	biceps: "curl-backpack",
	cuello_flex: "neck-curl",
	cuello_ext: "neck-extension",
	pierna: "squat",
	bisagra: "glute-bridge",
	pantorrilla: "calf-raise",
	core: "plank",
	antebrazo_flex: "wrist-curl",
	antebrazo_ext: "wrist-extension",
	agarre: "backpack-hold",
	aductor: "copenhagen",
	nordico: "nordic"
};
function available(ex, equipment) {
	return ex.equipment.every((e) => e === "nada" || equipment.includes(e));
}
/**
* La serie más reciente de esos ejercicios (21-dic). Antes se copiaba y ORDENABA todo data.sets por cada patrón (17)
* en cada pantalla: con un año era lo que más bloqueaba al abrir Hoy. Ahora mira solo las series de esos ejercicios
* (índice de memo.ts). Mismo resultado: la de mayor `at` y, si empatan, la que va primero en data.sets.
*/
function ultimaDe(data, ejercicios) {
	let mejor;
	for (const id of ejercicios) for (const s of seriesDeEjercicio(data, id)) if (!mejor || s.at > mejor.at || s.at === mejor.at && data.sets.indexOf(s) < data.sets.indexOf(mejor)) mejor = s;
	return mejor;
}
/** El escalón en el que estás en un patrón: el último que registraste, o el de arranque. */
/** 22-dic: entrenas en el gimnasio si tu equipo incluye "gym" (el botón Casa o Gym de Entrenar). */
function enGym(data) {
	return data.settings.equipment.includes("gym");
}
function currentForSlot(data, slot) {
	const gym = enGym(data) ? gymLadder(slot) : [];
	const options = gym.length ? gym : ladder(slot);
	const ids = new Set(options.map((e) => e.id));
	const last = ultimaDe(data, options.map((e) => e.id));
	const elegido = data.settings.escalones?.[slot];
	const ex = elegido && ids.has(elegido.id) ? exercise(elegido.id) : void 0;
	if (ex && (!last || elegido.at > last.at)) return ex;
	if (last) return exercise(last.exercise) ?? options[0];
	const level = data.settings.trainingLevel;
	if (level && LEVELED.includes(slot)) {
		const usable = options.filter((e) => available(e, data.settings.equipment));
		if (usable.length) return usable[Math.round((level - 1) / 3 * (usable.length - 1))];
	}
	if (gym.length) return options[0];
	return exercise(DEFAULT_START[slot]) ?? options[0];
}
/** Patrones grandes donde el nivel de arranque cambia el ejercicio. Cuello, agarre y antebrazo arrancan siempre en lo más seguro. */
var LEVELED = [
	"empuje",
	"hombro",
	"pierna",
	"bisagra",
	"core",
	"jalon"
];
/** Doble progresión: si todas tus series tocaron el tope del rango, sube; si no, una repetición más. */
function progression(data, ex, plannedSets = 2, today = dateKey()) {
	const sessions = sessionsOf(data, ex.id).filter((s) => s.day < today);
	const [lo, hi] = ex.range;
	const unit = ex.mode === "seconds" ? "s" : "";
	if (!sessions.length) return {
		verdict: "nuevo",
		last: [],
		target: Array(plannedSets).fill(lo),
		message: `Primera vez: busca ${lo} a ${hi}${unit} con buena técnica y anota cuántas salieron.`
	};
	const last = sessions[0].sets.map(setValue);
	const prevTotal = sessions[1]?.sets.map(setValue).reduce((a, b) => a + b, 0);
	const lastTotal = last.reduce((a, b) => a + b, 0);
	const working = last.slice(0, plannedSets);
	const allTop = working.length >= Math.min(plannedSets, 2) && working.every((v) => v >= hi);
	const loaded = sessions[0].sets.some((s) => (s.loadKg ?? 0) > 0);
	if (allTop) {
		const next = nextInLadder(ex.id);
		return {
			verdict: "subir",
			last,
			target: Array(plannedSets).fill(lo),
			next: ex.gym ? void 0 : next,
			message: ex.gym ? `Llegaste al tope (${hi}) en todas tus series. Súbele 2.5 kg o el siguiente disco y vuelve a ${lo}.` : next ? `Llegaste al tope (${hi}${unit}) en todas tus series. Sube a ${next.name} y vuelve a ${lo}.` : loaded ? `Tope alcanzado con peso. Súbele 1 o 2 kg a la mochila y vuelve a ${lo}.` : `Tope alcanzado. Métele peso con la mochila o libros y vuelve a ${lo}.`
		};
	}
	const prev = prevInLadder(ex.id, data.settings.equipment);
	if (prev && working.length && Math.max(...working) < Math.ceil(lo / 2)) return {
		verdict: "bajar",
		last,
		target: Array(plannedSets).fill(prev.range[0]),
		prev,
		message: `La vez pasada no llegaste ni a ${Math.ceil(lo / 2)}${unit}. Primero domina ${prev.name}: cuando hagas ${prev.range[1]}${prev.mode === "seconds" ? "s" : ""} en tus series, regresas aquí más fuerte.`
	};
	if (prevTotal && lastTotal < prevTotal * .8) return {
		verdict: "fatiga",
		last,
		target: last.slice(0, plannedSets),
		message: "La última vez saliste 20% abajo de la anterior. Repite esa meta; revisa sueño y comida."
	};
	const target = Array.from({ length: plannedSets }, (_, i) => Math.min(hi, (working[i] ?? working[working.length - 1] ?? lo) + (ex.mode === "seconds" ? 5 : 1)));
	return {
		verdict: "progresando",
		last,
		target,
		message: `Última vez ${last.join(" · ")}${unit}. Hoy busca ${target.join(" · ")}${unit}.`
	};
}
/** Un deporte cuenta como carga del día desde 45 (30 min normal): lo mismo que en Mi rutina. */
var DEPORTE_PESA = 45;
function deporteFuerte(data, day) {
	return data.activities.some((a) => a.day === day && !!a.deporte && cargaDe(a) >= DEPORTE_PESA);
}
function dayLoad(data, day) {
	return seriesDel(data, day).filter((s) => isHard(s)).length >= 4 || data.activities.some((a) => a.day === day && a.kind === "football") || deporteFuerte(data, day);
}
function sessionKind(sets) {
	const counts = {
		torso: 0,
		pierna: 0
	};
	sets.forEach((s) => {
		const slot = exercise(s.exercise)?.slot;
		if (!slot) {
			const g = grupoDeSerie(s.exercise);
			if (g === "torso") counts.torso++;
			if (g === "pierna") counts.pierna++;
			return;
		}
		if (TEMPLATES[0].slots.includes(slot)) counts.torso++;
		if (TEMPLATES[1].slots.includes(slot)) counts.pierna++;
	});
	if (!counts.torso && !counts.pierna) return null;
	return counts.torso >= counts.pierna ? "torso" : "pierna";
}
function weekSessions(data, today = dateKey()) {
	const start = mondayOf$1(today);
	const days = Array.from({ length: 7 }, (_, i) => shift$1(start, i));
	let torso = 0, pierna = 0;
	days.forEach((day) => {
		const kind = sessionKind(seriesDel(data, day));
		if (kind === "torso") torso++;
		if (kind === "pierna") pierna++;
	});
	const football = new Set(data.activities.filter((a) => a.kind === "football" && days.includes(a.day)).map((a) => a.day)).size;
	const deportes = days.filter((d) => deporteFuerte(data, d)).length;
	return {
		torso,
		pierna,
		football,
		deportes,
		days
	};
}
/** Los patrones grandes de cada sesión: si quedan menos de dos libres, no hay sesión que valga la pena. */
var PRINCIPALES = {
	torso: [
		"empuje",
		"jalon",
		"hombro",
		"jalon_ancho",
		"biceps",
		"aduccion"
	],
	pierna: [
		"pierna",
		"bisagra",
		"pantorrilla"
	]
};
var JALONES = [
	"jalon",
	"jalon_ancho",
	"aduccion",
	"biceps"
];
function itemsFor(data, template, today) {
	const slots = template === "blindaje" ? SHIELD_SLOTS : TEMPLATES.find((t) => t.id === template).slots;
	const sets = template === "blindaje" ? 1 : 2;
	return slots.map((slot) => {
		let ex = currentForSlot(data, slot);
		if (!available(ex, data.settings.equipment)) ex = ladder(slot).filter((e) => available(e, data.settings.equipment)).pop() ?? ex;
		const n = template === "blindaje" ? sets : ex.sets ?? sets;
		return {
			slot,
			exercise: ex,
			sets: n,
			progression: progression(data, ex, n),
			doneToday: data.sets.filter((s) => s.day === today && s.exercise === ex.id).length
		};
	});
}
/** v14 · ¿Te alcanza la semana si mueves hoy? Sesiones que faltan contra días que quedan después de hoy. */
function semanaFlexible(data, today = dateKey()) {
	const week = weekSessions(data, today);
	const legTarget = data.settings.footballDays.length >= 3 ? 1 : 2;
	const faltan = Math.max(0, 3 - week.torso) + Math.max(0, legTarget - week.pierna);
	const quedanDias = 6 - (weekday(today) + 6) % 7;
	return {
		faltan,
		quedanDias,
		alcanza: faltan <= quedanDias
	};
}
/**
* 21-dic: el plan del día se pedía desde Hoy, el siguiente paso, la rutina, el tallo y el coach, cada uno con su
* propio `now`, y se recalculaba entero cada vez (recorre la semana y los 13 músculos). Se guarda por objeto de
* datos y por minuto: dentro del mismo minuto la respuesta es la misma.
*/
var planPorMinuto = porDatos((data, minuto) => calcularPlan(data, Number(minuto) * 6e4));
function todayPlan(data, now = Date.now()) {
	return planPorMinuto(data, String(Math.floor(now / 6e4)));
}
function calcularPlan(data, now) {
	const today = dateKey(new Date(now));
	const checkin = data.checkins.find((c) => c.day === today) ?? (data.checkins.find((c) => c.day === shift$1(today, -1))?.pain === "pecho" ? data.checkins.find((c) => c.day === shift$1(today, -1)) : void 0);
	if (checkin?.pain === "pecho") return {
		kind: "dolor",
		urgent: true,
		title: "Hoy no entrenes.",
		items: [],
		summary: "Reportaste dolor en el pecho. Avísale hoy a tu mamá, papá o un adulto. Si te falta el aire, te mareas o el dolor es fuerte, es urgencia: pide ayuda ya.",
		reasons: [{ text: "El dolor de pecho no es agujeta. Un adulto y un médico deciden cuándo vuelves." }]
	};
	const states = muscleStates({
		...data,
		sets: data.sets.filter((s) => s.day !== today)
	}, (/* @__PURE__ */ new Date(`${today}T23:59:59`)).getTime());
	const ready = (group) => states.filter((s) => s.group === group).every((s) => s.status !== "recuperando");
	const cargado = new Map(states.filter((s) => s.status === "recuperando").map((s) => [s.id, s]));
	const libre = (it) => Object.entries(it.exercise.muscles).every(([m, w]) => w !== 1 || !cargado.has(m));
	const porQue = (it) => {
		const s = Object.entries(it.exercise.muscles).map(([m, w]) => w === 1 ? cargado.get(m) : void 0).find(Boolean);
		return s ? `${s.label}: ${s.reason.charAt(0).toLowerCase()}${s.reason.slice(1).replace(/\.$/, "")}` : "";
	};
	const separar = (items) => ({
		items: items.filter(libre),
		fuera: items.filter((it) => !libre(it)).map((it) => ({
			name: it.exercise.name,
			why: porQue(it)
		}))
	});
	const week = weekSessions(data, today);
	const footballToday = data.settings.footballDays.includes(weekday(today)) || data.activities.some((a) => a.day === today && a.kind === "football");
	const legTarget = data.settings.footballDays.length >= 3 ? 1 : 2;
	const reasons = [];
	const trainedToday = sessionKind(data.sets.filter((s) => s.day === today));
	if (checkin?.pain) reasons.push({ text: `Reportaste dolor en ${checkin.pain}: salta cualquier ejercicio que lo provoque.` });
	if (trainedToday) {
		const { items, fuera } = separar(itemsFor(data, trainedToday, today));
		return {
			kind: trainedToday,
			title: trainedToday === "torso" ? "Hoy ya entrenaste torso." : "Hoy ya entrenaste pierna.",
			summary: "Termina tus series pendientes o descansa. La recuperación también construye.",
			reasons,
			items,
			...fuera.length ? { fuera } : {}
		};
	}
	const hoyNo = data.settings.hoyNo?.day === today ? data.settings.hoyNo.names : [];
	if (hoyNo.includes("*")) {
		const f = semanaFlexible(data, today);
		return {
			kind: "descanso",
			title: "Hoy lo moviste.",
			items: [],
			reasons,
			summary: f.faltan ? `Te quedan ${f.faltan} ${f.faltan === 1 ? "sesión" : "sesiones"} y ${f.quedanDias} ${f.quedanDias === 1 ? "día" : "días"} para cerrar la semana.` : "Ya cerraste las sesiones de la semana."
		};
	}
	if (footballToday) return {
		kind: "futbol",
		title: "Hoy toca fútbol.",
		items: itemsFor(data, "blindaje", today),
		summary: "El partido es tu sesión de pierna. En tu calentamiento, 5 minutos de blindaje: una serie de Copenhagen por lado y una de nórdico.",
		reasons: [
			...reasons,
			{ text: `Tus piernas ya trabajan en el fútbol. Tu plan incluye ${legTarget === 1 ? "una sesión" : "dos sesiones"} de pierna a la semana.` },
			{
				text: "El Copenhagen bajó 41% los problemas de ingle en futbolistas y el nórdico baja a la mitad las lesiones de isquio.",
				source: "HAROY"
			}
		]
	};
	if ([
		1,
		2,
		3,
		4,
		5
	].every((n) => dayLoad(data, shift$1(today, -n)))) return {
		kind: "descanso",
		title: "Hoy descansa.",
		items: [],
		summary: `Llevas cinco días seguidos con carga. Camina, estírate y cuida tu meta de ${data.settings.sleepTarget} horas de sueño: el músculo crece cuando descansas.`,
		reasons: [...reasons, {
			text: "Juanma se recupera bien porque hace pocas series y duerme 9 horas.",
			source: "J009"
		}]
	};
	const deportesHoy = data.activities.filter((a) => a.day === today && !!a.deporte);
	if (deportesHoy.reduce((m, a) => m + cargaDe(a), 0) >= 90) return {
		kind: "descanso",
		title: `Hoy ya entrenaste: ${[...new Set(deportesHoy.map((a) => nombreDeporte(a).toLowerCase()))].join(" y ")}.`,
		items: [],
		reasons,
		summary: "Eso fue tu sesión de hoy y ya cerró tu anillo de Cuerpo. Come proteína, estira suave y duerme tus horas: mañana el coach ajusta con lo que cargaste."
	};
	const torsoBehind = 3 - week.torso;
	const legBehind = legTarget - week.pierna;
	const nextFootball = [1, 2].some((n) => data.settings.footballDays.includes(weekday(shift$1(today, n))));
	const canLegs = ready("pierna") && legBehind > 0 && !data.settings.footballDays.includes(weekday(shift$1(today, 1)));
	const canTorso = ready("torso") && torsoBehind > 0;
	const torsoLibres = separar(itemsFor(data, "torso", today)).items.filter((it) => PRINCIPALES.torso.includes(it.slot)).length;
	const canTorsoParcial = !ready("torso") && torsoBehind > 0 && torsoLibres >= 2;
	let kind = null;
	if (canLegs && (!canTorso || legBehind >= torsoBehind)) kind = "pierna";
	else if (canTorso || canTorsoParcial) kind = "torso";
	if (!kind) {
		const pending = states.filter((s) => s.status === "recuperando");
		return {
			kind: "descanso",
			title: "Hoy descanso activo.",
			items: [],
			summary: torsoBehind <= 0 && legBehind <= 0 ? "Ya cumpliste las sesiones de la semana. Camina y estírate." : `Tus músculos siguen recuperando${pending[0]?.readyAt ? `: ${pending[0].label.toLowerCase()} listo ${readyLabel(pending[0].readyAt, now)}` : ""}.`,
			reasons: [...reasons, { text: "Entrenar un músculo que no se ha recuperado no lo hace crecer más rápido." }]
		};
	}
	reasons.push({
		text: kind === "torso" ? `Llevas ${week.torso} de 3 sesiones de torso esta semana.` : `Llevas ${week.pierna} de ${legTarget} de pierna esta semana.`,
		source: "J009"
	});
	const later = muscleStates(data, now).filter((s) => s.group === kind && s.readyAt && !cargado.has(s.id)).sort((a, b) => b.readyAt - a.readyAt)[0];
	if (later) {
		const hora = new Date(later.readyAt).toLocaleTimeString("es-MX", {
			hour: "numeric",
			minute: "2-digit"
		});
		reasons.push({ text: `${kind === "torso" ? "Tu torso termina" : "Tus piernas terminan"} de recuperar hoy a las ${hora}${hora.endsWith(".") ? "" : "."} Si puedes, entrena de esa hora en adelante.` });
	}
	if (kind === "pierna" && nextFootball) reasons.push({ text: "Hay fútbol pronto: haz las series limpias, sin llegar al fallo en pierna." });
	const { items, fuera } = separar(itemsFor(data, kind, today));
	const sinJalones = kind === "torso" && fuera.length > 0 && itemsFor(data, "torso", today).filter((it) => !libre(it)).every((it) => JALONES.includes(it.slot));
	if (fuera.length) reasons.unshift({ text: `Hoy sale ${fuera.map((f) => f.name.toLowerCase()).join(", ")}. ${fuera[0].why}. Entrenar un músculo con agujetas rinde menos y no lo hace crecer más rápido; lo demás sí toca.` });
	if (kind === "torso" && items.some((it) => it.slot.startsWith("cuello"))) reasons.push({
		text: "El cuello va con torso: dos series de 10 a 20 en flexión y extensión.",
		source: "J004"
	});
	return {
		kind,
		title: kind === "torso" ? sinJalones ? "Hoy toca torso sin jalones." : "Hoy toca torso." : "Hoy toca pierna y core.",
		items: items.filter((it) => !hoyNo.includes(it.exercise.id)),
		reasons,
		...fuera.length ? { fuera } : {},
		summary: sinJalones ? "Tu espalda descansa: empuje, hombro y cuello, dos series cada uno. Cuenta como tu sesión de torso." : "Dos series por ejercicio. La primera a 1 o 2 del fallo; la última hasta que la técnica se rompa."
	};
}
function avg$1(values) {
	return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}
function massPlan(data, today = dateKey()) {
	const weights = data.body.filter((b) => b.weightKg).sort((a, b) => a.day.localeCompare(b.day));
	const inRange = (from, to) => weights.filter((b) => b.day > shift$1(today, -from) && b.day <= shift$1(today, -to)).map((b) => b.weightKg);
	const weekAvg = avg$1(inRange(7, 0));
	const prevAvg = avg$1(inRange(14, 7));
	const monthAgo = avg$1(inRange(35, 28));
	const weight = weights[weights.length - 1]?.weightKg ?? null;
	const monthPct = weekAvg && monthAgo ? Math.round((weekAvg / monthAgo - 1) * 1e3) / 10 : null;
	const proteinGrams = weight ? Math.round(weight * 1.6) : null;
	const last7 = data.checkins.filter((c) => c.day > shift$1(today, -7));
	const mealsAvg = avg$1([.../* @__PURE__ */ new Set([...last7.map((c) => c.day), ...data.meals.filter((m) => m.day > shift$1(today, -7) && m.day <= today).map((m) => m.day)])].flatMap((d) => {
		const n = proteinMealsOn(data, d);
		return n === void 0 ? [] : [n];
	}));
	const sleepAvg = avg$1(last7.flatMap((c) => c.sleepHours === void 0 ? [] : [c.sleepHours]));
	const lastPhotos = [...data.body].filter((b) => b.photos).sort((a, b) => b.day.localeCompare(a.day))[0]?.day ?? null;
	const photosDue = !lastPhotos || lastPhotos <= shift$1(today, -30);
	let status = "sin-datos";
	let message = "Pésate 3 a 5 mañanas por semana, en ayunas y después del baño. Con dos semanas de datos el coach te dice si vas bien.";
	if (monthPct !== null) {
		if (monthPct < .5) {
			status = "lento";
			message = "Tu promedio casi no se mueve. Agrega una comida o un snack de comida real al día (plátano con crema de cacahuate, vaso de leche, huevos, frijoles con tortilla) y revisa en dos semanas.";
		} else if (monthPct > 2) {
			status = "rapido";
			message = "Subes rápido. Quita primero ultraprocesados y bebidas dulces; la comida real se queda.";
		} else {
			status = "bien";
			message = "Vas al ritmo de un volumen limpio. Sigue igual y entrena duro.";
		}
	} else if (weekAvg && prevAvg) message = `Promedio de esta semana ${weekAvg.toFixed(1)} kg contra ${prevAvg.toFixed(1)} kg la anterior. Con un mes de datos ya hay tendencia.`;
	return {
		weight,
		weekAvg,
		prevAvg,
		monthPct,
		proteinGrams,
		proteinPerMeal: proteinGrams ? Math.round(proteinGrams / 4) : null,
		mealsAvg,
		sleepAvg,
		status,
		message,
		photosDue,
		lastPhotos
	};
}
/**
* La semana de lunes a domingo. Lo pasado dice lo que de verdad pasó; hoy, lo que dice el
* coach; lo que viene es una proyección con las mismas reglas que todayPlan: fútbol en sus
* días, 2 días entre sesiones del mismo grupo y nada de pierna la víspera del partido.
* La proyección cambia en cuanto registras algo: es un mapa, no un contrato.
*/
function weekPlan(data, now = Date.now()) {
	const today = dateKey(new Date(now));
	const start = mondayOf$1(today);
	const football = (day) => data.settings.footballDays.includes(weekday(day)) || data.activities.some((a) => a.day === day && a.kind === "football");
	const doneOn = (day) => {
		const out = [];
		const kind = sessionKind(seriesDel(data, day));
		if (kind) out.push(kind);
		if (data.activities.some((a) => a.day === day && a.kind === "football")) out.push("futbol");
		if (deporteFuerte(data, day)) out.push("deporte");
		if (!out.length && data.activities.some((a) => a.day === day && a.kind === "rest")) out.push("descanso");
		return out;
	};
	const week = weekSessions(data, today);
	const legTarget = data.settings.footballDays.length >= 3 ? 1 : 2;
	let torsoLeft = 3 - week.torso, legLeft = legTarget - week.pierna;
	let lastTorso = "", lastLeg = "";
	for (let n = 1; n <= 3; n++) {
		const d = shift$1(today, -n), done = doneOn(d);
		if (!lastTorso && done.includes("torso")) lastTorso = d;
		if (!lastLeg && (done.includes("pierna") || done.includes("futbol"))) lastLeg = d;
	}
	const gap = (from, to) => from ? Math.round(((/* @__PURE__ */ new Date(`${to}T12:00:00`)).getTime() - (/* @__PURE__ */ new Date(`${from}T12:00:00`)).getTime()) / DAY) : 99;
	return Array.from({ length: 7 }, (_, i) => {
		const day = shift$1(start, i);
		const done = day <= today ? doneOn(day) : [];
		if (day < today) return {
			day,
			past: true,
			isToday: false,
			plan: null,
			done
		};
		let plan;
		if (day === today) {
			plan = todayPlan(data, now).kind;
			if (done.includes("torso")) lastTorso = day;
			else if (plan === "torso") {
				torsoLeft--;
				lastTorso = day;
			}
			if (done.includes("pierna") || plan === "futbol") lastLeg = day;
			else if (plan === "pierna") {
				legLeft--;
				lastLeg = day;
			}
		} else if (football(day)) {
			plan = "futbol";
			lastLeg = day;
		} else {
			const legOk = legLeft > 0 && gap(lastLeg, day) >= 2 && !football(shift$1(day, 1));
			const torsoOk = torsoLeft > 0 && gap(lastTorso, day) >= 2;
			if (legOk && (!torsoOk || legLeft >= torsoLeft)) {
				plan = "pierna";
				legLeft--;
				lastLeg = day;
			} else if (torsoOk) {
				plan = "torso";
				torsoLeft--;
				lastTorso = day;
			} else plan = "descanso";
		}
		return {
			day,
			past: false,
			isToday: day === today,
			plan,
			done
		};
	});
}
// src/lib/rutina.ts
var r = (n, t) => [
	n,
	"reps",
	t
];
var s = (n, t) => [
	n,
	"seconds",
	t
];
function routine(day, title, seeds) {
	return {
		title,
		rounds: 3,
		items: seeds.map(([name, kind, target, extra], i) => ({
			id: `d${day}-${i}`,
			name,
			kind,
			target,
			...extra ?? {}
		}))
	};
}
/** Rutina de inicio (v9): 3 días no seguidos, cuerpo completo, 2 rondas, sin candado. Así entra alguien que nunca ha entrenado. */
var START_A = [
	r("Lagartijas inclinadas", 10),
	r("Sentadillas", 12),
	r("Dominadas australianas", 8),
	r("Puente de glúteo", 12),
	s("Plancha", 30)
];
var START_B = [
	r("Lagartijas en rodillas", 12),
	r("Desplantes", 10),
	r("Dominadas australianas", 8),
	r("Elevaciones de talones", 15),
	s("Plancha lateral", 20),
	r("Jumping jacks", 30)
];
function seedWeek() {
	const start = (day, title, seeds) => ({
		...routine(day, title, seeds),
		rounds: 2
	});
	return {
		deadline: "19:00",
		lock: false,
		restSeconds: 60,
		week: [
			start(0, "Cuerpo completo A", START_A),
			null,
			start(2, "Cuerpo completo B", START_B),
			null,
			start(4, "Cuerpo completo A", START_A),
			null,
			null
		]
	};
}
function weekIndex(day) {
	return ((/* @__PURE__ */ new Date(`${day}T12:00:00`)).getDay() + 6) % 7;
}
function planOf(data) {
	return data.settings.train ?? seedWeek();
}
function routineFor(data, day, now = Date.now()) {
	if (usesCoach(data)) return coachRoutine(data, day, now);
	const rt = planOf(data).week[weekIndex(day)];
	return rt && rt.items.length ? ajustar(rt, ajusteDe(data, day)) : null;
}
/**
* La hora de pared: el instante que el reloj de ESTE runtime lee como la hora local del usuario.
* En el teléfono es la hora real. En el servidor (UTC) va corrida por la zona del usuario: sin esto, después
* de las 6 pm de México el coach del servidor creía que ya era mañana (sin aviso de entrenar, NFC sin plan).
*/
function paredDe(day, clock, real) {
	const t = (/* @__PURE__ */ new Date(`${day}T${clock}:00`)).getTime();
	return Number.isFinite(t) ? t + real % 6e4 : real;
}
/** Los mismos datos con la hora de cada serie en el marco de pared, para que el coach decida como en la app. Nunca se guarda. */
function enPared(data, desfase) {
	return desfase ? {
		...data,
		sets: data.sets.map((s) => ({
			...s,
			at: s.at + desfase
		}))
	} : data;
}
/**
* Sin rutina propia, el día lo decide el coach original (torso y pierna según tus días de fútbol,
* método de Juanma). Se traduce a una Routine para que Hoy, los anillos, la XP y el widget lo lean igual.
* Cada item se llama con el id del ejercicio porque así guarda las series el coach.
*/
function usesCoach(data) {
	return !data.settings.train;
}
var COACH_TITLE = {
	torso: "Torso",
	pierna: "Pierna"
};
/** Marca de un día futuro del coach: el plan exacto se decide ese día con tus datos. */
var COACH_FUTURE = "plan del coach";
function coachRoutine(data, day, now = Date.now()) {
	const today = dateKey(new Date(now));
	if (day === today) {
		const plan = todayPlan(data, now);
		if (plan.kind !== "torso" && plan.kind !== "pierna") return null;
		return {
			title: COACH_TITLE[plan.kind],
			rounds: 1,
			items: plan.items.map((it, i) => ({
				id: `c${i}`,
				name: it.exercise.id,
				kind: it.exercise.mode,
				target: it.exercise.range[0],
				rounds: it.sets,
				when: "before"
			}))
		};
	}
	if (day < today) return null;
	const kind = weekPlan(data, now).find((w) => w.day === day)?.plan;
	return kind && COACH_TITLE[kind] ? {
		title: COACH_TITLE[kind],
		rounds: 1,
		items: [{
			id: "f0",
			name: COACH_FUTURE,
			kind: "reps",
			target: 0,
			rounds: 1,
			when: "before"
		}]
	} : null;
}
function trainedOn(data, day) {
	return seriesDel(data, day).length > 0;
}
function minutes(hhmm) {
	const [h, m] = hhmm.split(":").map(Number);
	return h * 60 + m;
}
function lockActive(data, day, clock) {
	const plan = planOf(data);
	if (!plan.lock || !modulesOf(data.settings).training || !routineFor(data, day) || trainedOn(data, day)) return false;
	return minutes(clock) >= minutes(plan.deadline);
}
function clockOf(now) {
	const d = new Date(now);
	return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
// src/lib/text.ts
/** "1 serie", "2 series". Todo conteo visible pasa por aquí: un "1 hábitos" se nota y resta confianza. */
function plural(n, one, many) {
	return `${n} ${n === 1 ? one : many}`;
}
// src/lib/bible.ts
var BOOKS = [
	{
		id: 1,
		name: "Génesis",
		testament: "AT",
		chapters: 50
	},
	{
		id: 2,
		name: "Éxodo",
		testament: "AT",
		chapters: 40
	},
	{
		id: 3,
		name: "Levítico",
		testament: "AT",
		chapters: 27
	},
	{
		id: 4,
		name: "Números",
		testament: "AT",
		chapters: 36
	},
	{
		id: 5,
		name: "Deuteronomio",
		testament: "AT",
		chapters: 34
	},
	{
		id: 6,
		name: "Josué",
		testament: "AT",
		chapters: 24
	},
	{
		id: 7,
		name: "Jueces",
		testament: "AT",
		chapters: 21
	},
	{
		id: 8,
		name: "Rut",
		testament: "AT",
		chapters: 4
	},
	{
		id: 9,
		name: "1 Samuel",
		testament: "AT",
		chapters: 31
	},
	{
		id: 10,
		name: "2 Samuel",
		testament: "AT",
		chapters: 24
	},
	{
		id: 11,
		name: "1 Reyes",
		testament: "AT",
		chapters: 22
	},
	{
		id: 12,
		name: "2 Reyes",
		testament: "AT",
		chapters: 25
	},
	{
		id: 13,
		name: "1 Crónicas",
		testament: "AT",
		chapters: 29
	},
	{
		id: 14,
		name: "2 Crónicas",
		testament: "AT",
		chapters: 36
	},
	{
		id: 15,
		name: "Esdras",
		testament: "AT",
		chapters: 10
	},
	{
		id: 16,
		name: "Nehemías",
		testament: "AT",
		chapters: 13
	},
	{
		id: 17,
		name: "Ester",
		testament: "AT",
		chapters: 10
	},
	{
		id: 18,
		name: "Job",
		testament: "AT",
		chapters: 42
	},
	{
		id: 19,
		name: "Salmos",
		testament: "AT",
		chapters: 150
	},
	{
		id: 20,
		name: "Proverbios",
		testament: "AT",
		chapters: 31
	},
	{
		id: 21,
		name: "Eclesiastés",
		testament: "AT",
		chapters: 12
	},
	{
		id: 22,
		name: "Cantares",
		testament: "AT",
		chapters: 8
	},
	{
		id: 23,
		name: "Isaías",
		testament: "AT",
		chapters: 66
	},
	{
		id: 24,
		name: "Jeremías",
		testament: "AT",
		chapters: 52
	},
	{
		id: 25,
		name: "Lamentaciones",
		testament: "AT",
		chapters: 5
	},
	{
		id: 26,
		name: "Ezequiel",
		testament: "AT",
		chapters: 48
	},
	{
		id: 27,
		name: "Daniel",
		testament: "AT",
		chapters: 14
	},
	{
		id: 28,
		name: "Oseas",
		testament: "AT",
		chapters: 14
	},
	{
		id: 29,
		name: "Joel",
		testament: "AT",
		chapters: 3
	},
	{
		id: 30,
		name: "Amós",
		testament: "AT",
		chapters: 9
	},
	{
		id: 31,
		name: "Abdías",
		testament: "AT",
		chapters: 1
	},
	{
		id: 32,
		name: "Jonás",
		testament: "AT",
		chapters: 4
	},
	{
		id: 33,
		name: "Miqueas",
		testament: "AT",
		chapters: 7
	},
	{
		id: 34,
		name: "Nahúm",
		testament: "AT",
		chapters: 3
	},
	{
		id: 35,
		name: "Habacuc",
		testament: "AT",
		chapters: 3
	},
	{
		id: 36,
		name: "Sofonías",
		testament: "AT",
		chapters: 3
	},
	{
		id: 37,
		name: "Hageo",
		testament: "AT",
		chapters: 2
	},
	{
		id: 38,
		name: "Zacarías",
		testament: "AT",
		chapters: 14
	},
	{
		id: 39,
		name: "Malaquías",
		testament: "AT",
		chapters: 4
	},
	{
		id: 40,
		name: "Mateo",
		testament: "NT",
		chapters: 28
	},
	{
		id: 41,
		name: "Marcos",
		testament: "NT",
		chapters: 16
	},
	{
		id: 42,
		name: "Lucas",
		testament: "NT",
		chapters: 24
	},
	{
		id: 43,
		name: "Juan",
		testament: "NT",
		chapters: 21
	},
	{
		id: 44,
		name: "Hechos",
		testament: "NT",
		chapters: 28
	},
	{
		id: 45,
		name: "Romanos",
		testament: "NT",
		chapters: 16
	},
	{
		id: 46,
		name: "1 Corintios",
		testament: "NT",
		chapters: 16
	},
	{
		id: 47,
		name: "2 Corintios",
		testament: "NT",
		chapters: 13
	},
	{
		id: 48,
		name: "Gálatas",
		testament: "NT",
		chapters: 6
	},
	{
		id: 49,
		name: "Efesios",
		testament: "NT",
		chapters: 6
	},
	{
		id: 50,
		name: "Filipenses",
		testament: "NT",
		chapters: 4
	},
	{
		id: 51,
		name: "Colosenses",
		testament: "NT",
		chapters: 4
	},
	{
		id: 52,
		name: "1 Tesalonicenses",
		testament: "NT",
		chapters: 5
	},
	{
		id: 53,
		name: "2 Tesalonicenses",
		testament: "NT",
		chapters: 3
	},
	{
		id: 54,
		name: "1 Timoteo",
		testament: "NT",
		chapters: 6
	},
	{
		id: 55,
		name: "2 Timoteo",
		testament: "NT",
		chapters: 4
	},
	{
		id: 56,
		name: "Tito",
		testament: "NT",
		chapters: 3
	},
	{
		id: 57,
		name: "Filemón",
		testament: "NT",
		chapters: 1
	},
	{
		id: 58,
		name: "Hebreos",
		testament: "NT",
		chapters: 13
	},
	{
		id: 59,
		name: "Santiago",
		testament: "NT",
		chapters: 5
	},
	{
		id: 60,
		name: "1 Pedro",
		testament: "NT",
		chapters: 5
	},
	{
		id: 61,
		name: "2 Pedro",
		testament: "NT",
		chapters: 3
	},
	{
		id: 62,
		name: "1 Juan",
		testament: "NT",
		chapters: 5
	},
	{
		id: 63,
		name: "2 Juan",
		testament: "NT",
		chapters: 1
	},
	{
		id: 64,
		name: "3 Juan",
		testament: "NT",
		chapters: 1
	},
	{
		id: 65,
		name: "Judas",
		testament: "NT",
		chapters: 1
	},
	{
		id: 66,
		name: "Apocalipsis",
		testament: "NT",
		chapters: 22
	},
	{
		id: 67,
		name: "Tobías",
		testament: "AT",
		chapters: 14,
		deutero: true
	},
	{
		id: 68,
		name: "Judit",
		testament: "AT",
		chapters: 16,
		deutero: true
	},
	{
		id: 69,
		name: "1 Macabeos",
		testament: "AT",
		chapters: 16,
		deutero: true
	},
	{
		id: 70,
		name: "2 Macabeos",
		testament: "AT",
		chapters: 15,
		deutero: true
	},
	{
		id: 71,
		name: "Sabiduría",
		testament: "AT",
		chapters: 19,
		deutero: true
	},
	{
		id: 72,
		name: "Eclesiástico",
		testament: "AT",
		chapters: 51,
		deutero: true
	},
	{
		id: 73,
		name: "Baruc",
		testament: "AT",
		chapters: 6,
		deutero: true
	}
];
BOOKS.reduce((s, b) => s + b.chapters, 0);
/** El orden de la Biblia católica: los deuterocanónicos van en su lugar, no al final. */
var CANON = [
	1,
	2,
	3,
	4,
	5,
	6,
	7,
	8,
	9,
	10,
	11,
	12,
	13,
	14,
	15,
	16,
	67,
	68,
	17,
	69,
	70,
	18,
	19,
	20,
	21,
	22,
	71,
	72,
	23,
	24,
	25,
	73,
	26,
	27,
	28,
	29,
	30,
	31,
	32,
	33,
	34,
	35,
	36,
	37,
	38,
	39,
	40,
	41,
	42,
	43,
	44,
	45,
	46,
	47,
	48,
	49,
	50,
	51,
	52,
	53,
	54,
	55,
	56,
	57,
	58,
	59,
	60,
	61,
	62,
	63,
	64,
	65,
	66
];
var ROUTE = [
	{
		nombre: "Jesús",
		porQue: "el corazón de todo: quién es y qué hizo",
		libros: [43, 41]
	},
	{
		nombre: "Los orígenes",
		porQue: "de la creación a la salida de Egipto",
		libros: [1, 2]
	},
	{
		nombre: "La historia sigue",
		porQue: "Lucas y el nacimiento de la iglesia",
		libros: [42, 44]
	},
	{
		nombre: "Las cartas esenciales",
		porQue: "qué significa todo lo anterior, en la práctica",
		libros: [
			45,
			48,
			49,
			50,
			51,
			59
		]
	},
	{
		nombre: "Sabiduría y cantos",
		porQue: "la poesía y el consejo de Israel",
		libros: [
			19,
			20,
			21,
			71,
			72,
			18,
			22
		]
	},
	{
		nombre: "La tierra y los reyes",
		porQue: "Israel entra a la tierra, pide rey y se parte en dos",
		libros: [
			5,
			6,
			7,
			8,
			9,
			10,
			11,
			12
		]
	},
	{
		nombre: "Mateo y el resto de cartas",
		porQue: "el evangelio que ata el AT y las cartas que faltaban",
		libros: [
			40,
			46,
			47,
			52,
			53,
			54,
			55,
			56,
			57,
			58,
			60,
			61,
			62,
			63,
			64,
			65
		]
	},
	{
		nombre: "Historias de fe",
		porQue: "familias y pueblos que confían en Dios en tiempos difíciles",
		libros: [
			67,
			68,
			69,
			70
		]
	},
	{
		nombre: "Los profetas mayores",
		porQue: "las voces grandes del exilio",
		libros: [
			23,
			24,
			25,
			73,
			26,
			27
		]
	},
	{
		nombre: "Los doce",
		porQue: "los profetas menores: cortos y directos",
		libros: [
			28,
			29,
			30,
			31,
			32,
			33,
			34,
			35,
			36,
			37,
			38,
			39
		]
	},
	{
		nombre: "La ley y el regreso",
		porQue: "lo más denso, para cuando ya tienes ritmo",
		libros: [
			3,
			4,
			13,
			14,
			15,
			16,
			17
		]
	},
	{
		nombre: "El final",
		porQue: "la visión que cierra el libro",
		libros: [66]
	}
].flatMap((e) => e.libros);
if (new Set(ROUTE).size !== BOOKS.length || ROUTE.length !== BOOKS.length) throw new Error("La ruta debe cubrir cada libro una vez.");
if (new Set(CANON).size !== BOOKS.length || CANON.length !== BOOKS.length) throw new Error("El orden católico debe cubrir cada libro una vez.");
/** El día de lectura a partir del día y la hora de pared ("00:12" del 5 de dic es el 4). Lo usa también el servidor. */
function diaLecturaDe(day, clock) {
	return Number(clock.slice(0, 2)) < 4 ? shiftDay$1(day, -1) : day;
}
var WAKE_PREFIX = "Despertar:";
function shiftDay(day, n) {
	const d = /* @__PURE__ */ new Date(`${day}T12:00:00`);
	d.setDate(d.getDate() + n);
	return dateKey(d);
}
// src/lib/despertador.ts
var DESP_PREFIX = "Despertador:";
var DESP_REPS = [
	5,
	10,
	15,
	20
];
var DESP_DEFAULT = {
	on: false,
	reps: 10
};
function despertadorDe(data) {
	const d = data.settings.despertador;
	const reps = DESP_REPS.find((r) => r === d?.reps) ?? DESP_DEFAULT.reps;
	return {
		on: d?.on === true,
		reps
	};
}
var despertoHoy = (data, day) => data.activities.some((a) => a.day === day && a.kind === "other" && !!a.note?.startsWith("Despertador:"));
/** Guarda que te levantaste con tus lagartijas. También deja tu hora de despertar si no había. */
function logDespertar(data, day, reps, clock) {
	if (despertoHoy(data, day) || !(reps > 0)) return data;
	const n = Math.min(Math.round(reps), 300);
	const woke = data.activities.some((a) => a.day === day && a.kind === "other" && a.note?.startsWith("Despertar:"));
	return {
		...data,
		activities: [
			...data.activities,
			{
				id: `despertador:${day}`,
				day,
				kind: "other",
				note: `${DESP_PREFIX} ${n} lagartijas a las ${clock}`
			},
			...woke ? [] : [{
				id: `wake:${day}`,
				day,
				kind: "other",
				note: `${WAKE_PREFIX} ${clock}`
			}]
		]
	};
}
var mins = (hhmm) => {
	const [h, m] = hhmm.split(":").map(Number);
	return h * 60 + m;
};
/**
* ¿Toca insistir ahora? Devuelve la ranura de 5 min (para que cada aviso tenga su llave) o null.
* Solo dentro de la hora siguiente a tu hora de despertar y si aún no las hiciste.
*/
function ranuraInsistir(data, day, clock) {
	if (!despertadorDe(data).on || despertoHoy(data, day)) return null;
	const desde = mins(clock) - mins(data.settings.reminders.wake);
	if (desde < 0 || desde >= 60) return null;
	return Math.floor(desde / 5);
}
function minutesOf$1(hhmm) {
	const [h, m] = hhmm.split(":").map(Number);
	return h * 60 + m;
}
function hhmm(minutes) {
	const m = (Math.round(minutes) % 1440 + 1440) % 1440;
	return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
/** Hora de acostarse: las horas de sueño meta antes de levantarse (regla de Juanma: 9 h). */
function bedtime(r, sleepTarget) {
	return hhmm(minutesOf$1(r.wake) - sleepTarget * 60);
}
/** El horario del día: a qué minuto suena cada aviso. Los vacíos están apagados. */
function schedule(r, sleepTarget) {
	const out = [];
	if (r.checkin) out.push({
		kind: "checkin",
		at: minutesOf$1(r.checkin)
	});
	if (r.photos) out.push({
		kind: "photos",
		at: minutesOf$1(r.wake)
	});
	if (r.train) out.push({
		kind: "train",
		at: minutesOf$1(r.train)
	});
	if (r.read) out.push({
		kind: "read",
		at: minutesOf$1(r.read)
	});
	out.push({
		kind: "sleep",
		at: minutesOf$1(bedtime(r, sleepTarget)) - 30
	});
	return out.map((x) => ({
		...x,
		at: (x.at % 1440 + 1440) % 1440
	})).sort((a, b) => a.at - b.at);
}
/** Avisos cuya hora ya pasó y siguen dentro de la gracia. */
function dueKinds(r, sleepTarget, now) {
	if (!r.on) return [];
	const d = new Date(now);
	const minute = d.getHours() * 60 + d.getMinutes();
	return schedule(r, sleepTarget).filter((x) => minute >= x.at && minute < x.at + 90).map((x) => x.kind);
}
/** La llave que impide mandar el mismo aviso dos veces: una por día (fotos, una por mes). */
function noteKey(kind, now) {
	const day = dateKey(new Date(now));
	return kind === "photos" ? `photos:${day.slice(0, 7)}` : `${kind}:${day}`;
}
/** El texto del aviso, o null si ya no hace falta (ya lo hiciste o hoy no toca). */
function reminderNote(kind, data, now) {
	const today = dateKey(new Date(now));
	const key = noteKey(kind, now);
	const r = cleanReminders(data.settings.reminders);
	const modules = modulesOf(data.settings);
	if (kind === "read" && !modules.reading) return null;
	if ((kind === "train" || kind === "trainLate" || kind === "photos") && !modules.training) return null;
	if (kind === "checkin") {
		if (data.checkins.some((c) => c.day === today)) return null;
		return {
			kind,
			key,
			url: "/?ir=hoy",
			title: "Buenos días, ¿cómo dormiste?",
			body: "Check-in de 20 segundos: sueño, energía y dolor. Con eso el coach arma tu día."
		};
	}
	if (kind === "read") {
		const s = streak(data.reading.filter(realReading).map((x) => x.day), today);
		if (s.todayDone) return null;
		return {
			kind,
			key,
			url: "/?ir=lectura",
			title: s.current ? `Llevas ${plural(s.current, "día", "días")} leyendo` : "Hoy toca leer",
			body: s.current ? "Cinco minutos cuentan. Sigue a tu ritmo." : "Cinco minutos y arrancas racha nueva."
		};
	}
	if (kind === "train" || kind === "trainLate") {
		const rt = routineFor(data, today, now);
		if (!rt || trainedOn(data, today)) return null;
		const plan = planOf(data);
		if (kind === "trainLate") return plan.lock ? {
			kind,
			key,
			url: "/?ir=entrenar",
			title: "Tus redes ya están bloqueadas",
			body: "Pasó tu hora límite. Toca el piso y haz tu rutina para liberarlas."
		} : null;
		return {
			kind,
			key,
			url: "/?ir=entrenar",
			title: `Hoy toca ${rt.title}`,
			body: plan.lock ? `Toca el piso antes de las ${plan.deadline} o tus redes se bloquean.` : "Toca la etiqueta del piso y arranca."
		};
	}
	if (kind === "sleep") return {
		kind,
		key,
		url: "/?ir=hoy",
		title: "En 30 minutos, a la cama",
		body: `Te levantas a las ${r.wake}. Tu meta es dormir ${data.settings.sleepTarget} horas para descansar.`
	};
	if (!massPlan(data, today).photosDue) return null;
	return {
		kind,
		key,
		url: "/?ir=entrenar",
		title: "Toca foto de progreso",
		body: "Frente, lado y espalda, antes de desayunar. Se quedan en tu teléfono; en Bambú solo marcas que ya."
	};
}
/** Todo lo que toca mandar ahora, ya filtrado por lo que hiciste. */
/**
* Aviso al acabar tu pase de redes (idea de Ricardo, 27-nov, portada de Firebase al cron de Supabase).
* El cron corre cada 5 min, así que llega entre 0 y 5 min después de la hora. `real` es la hora real
* (epoch), no la del reloj de pared del usuario. Si cerraste con Ya terminé, `hasta` ya no existe.
*/
var PASE_VENTANA_MS = 36e4;
function paseNote(data, real) {
	const hasta = data.settings.candado?.hasta;
	if (!hasta || real < hasta || real >= hasta + 36e4) return null;
	return {
		kind: "pase",
		key: `pase:${hasta}`,
		url: "/?candado=redes",
		title: "Se acabó tu tiempo de redes",
		body: "Cierra la app y vuelve a lo tuyo. Si necesitas más, gánalo con la cámara."
	};
}
function dueNotes(data, now, real = now) {
	const r = cleanReminders(data.settings.reminders);
	const kinds = dueKinds(r, data.settings.sleepTarget, now);
	if (r.on) {
		const d = new Date(now), minute = d.getHours() * 60 + d.getMinutes(), at = minutesOf$1(planOf(data).deadline);
		if (minute >= at && minute < at + 90) kinds.push("trainLate");
	}
	const pared = enPared(data, now - real);
	const notes = kinds.flatMap((kind) => {
		const note = reminderNote(kind, pared, now);
		return note ? [note] : [];
	});
	const d = new Date(now), clock = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
	const today = dateKey(d), slot = ranuraInsistir(data, today, clock);
	if (slot !== null) {
		const reps = despertadorDe(data).reps;
		notes.unshift({
			kind: "alarm",
			key: `alarm:${today}:${slot}`,
			url: "/?nfc=despertar",
			title: slot === 0 ? "¡Arriba! Tus lagartijas te esperan" : `Sigues sin tus ${reps} lagartijas`,
			body: slot === 0 ? `Haz ${reps} frente a la cámara y se apaga.` : `Te vuelvo a avisar en 5 minutos. ${reps} lagartijas y se acaba.`
		});
	}
	const pase = paseNote(data, real);
	if (pase) notes.unshift(pase);
	return notes;
}
function testNote() {
	return {
		kind: "checkin",
		key: "test",
		url: "/?ir=ajustes",
		title: "Bambú ya te puede avisar",
		body: "Así se ven tus recordatorios. Puedes cambiar las horas en Ajustes."
	};
}
// src/lib/pause.ts
/**
* Pausa antes de las apps (estilo Opal, sin app nativa).
*
* Cómo funciona: una automatización de Atajos de iOS ("Al abrir Instagram") abre este enlace en
* Safari con tu llave, igual que una etiqueta NFC. Bambú te para unos segundos, te pregunta a qué
* venías y anota el resultado en tu cuenta. Si eliges entrar, el botón corre el atajo "Bambú Pase",
* que guarda la hora de vencimiento y abre la app: mientras el pase sigue vivo, la automatización
* no vuelve a frenarte (así no hay ciclo infinito).
*
* Se guarda como actividad 'other' con nota "Pausa: ...", igual que el rescate: no cambia la forma
* de ningún registro.
*/
var PAUSE_PREFIX = "Pausa:";
var PAUSE_APPS = [
	{
		id: "youtube",
		name: "YouTube",
		scheme: "youtube://"
	},
	{
		id: "instagram",
		name: "Instagram",
		scheme: "instagram://"
	},
	{
		id: "tiktok",
		name: "TikTok",
		scheme: "snssdk1233://"
	},
	{
		id: "x",
		name: "X",
		scheme: "twitter://"
	},
	{
		id: "whatsapp",
		name: "WhatsApp",
		scheme: "whatsapp://"
	},
	{
		id: "snapchat",
		name: "Snapchat",
		scheme: "snapchat://"
	},
	{
		id: "juegos",
		name: "tus juegos",
		scheme: ""
	}
];
var PASS_MINUTES = [
	5,
	10,
	15
];
function pauseApp(id) {
	return PAUSE_APPS.find((a) => a.id === id) ?? {
		id: "otra",
		name: "esa app",
		scheme: ""
	};
}
/** `o=r` resististe, `o=p10` pase de 10 minutos. Cualquier otra cosa no anota nada. */
function parseOutcome(o) {
	if (o === "r") return { kind: "resistida" };
	const m = /^p(\d{1,2})$/.exec(o ?? "");
	const minutes = m ? Number(m[1]) : 0;
	return PASS_MINUTES.includes(minutes) ? {
		kind: "pase",
		minutes
	} : void 0;
}
function pauseNote(app, outcome) {
	return `${PAUSE_PREFIX} ${app.id} · ${outcome.kind === "resistida" ? "resistida" : `pase ${outcome.minutes} min`}`;
}
function pauseActivity(day, app, outcome) {
	return {
		id: `pause:${makeId()}`,
		day,
		kind: "other",
		note: pauseNote(app, outcome)
	};
}
function pauseStats(data, day) {
	const rows = data.activities.filter((a) => a.day === day && a.kind === "other" && a.note?.startsWith("Pausa:"));
	return {
		total: rows.length,
		resisted: rows.filter((a) => a.note?.endsWith("resistida")).length
	};
}
// src/lib/nfc.ts
/**
* Etiquetas NFC. Cada etiqueta guarda solo un enlace (sin cuenta ni contraseña). Al
* acercar el teléfono, el sistema abre el enlace y Bambú decide qué hacer según tu estado:
* si no hay sesión la empieza, si hay una abierta la cierra. Así una sola etiqueta sirve
* para el inicio y el final.
*/
function parseNfc(search) {
	const params = new URLSearchParams(search);
	if (params.get("quick") === "read") return { tag: "reading" };
	const tag = params.get("nfc");
	if (tag === "pause") {
		const app = (params.get("app") ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20);
		const outcome = parseOutcome(params.get("o"));
		return {
			tag: "pause",
			app: app || "otra",
			...outcome ? { outcome } : {}
		};
	}
	if (tag === "habit") {
		const habit = (params.get("h") ?? "").slice(0, 40);
		return habit ? {
			tag: "habit",
			habit
		} : null;
	}
	return tag && [
		"reading",
		"training",
		"focus",
		"checkin",
		"weigh",
		"night",
		"cama",
		"estirar",
		"despertar"
	].includes(tag) ? { tag } : null;
}
function gave(capacity, given) {
	return given >= capacity - 5;
}
function verdict(capacity, given) {
	if (given > capacity + 10) return {
		kind: "mas",
		text: "Diste más de lo que traías. Cuidaste mucho el día: mañana protege tu descanso."
	};
	if (gave(capacity, given)) return {
		kind: "todo",
		text: capacity <= 40 ? `Traías ${capacity}% y lo diste. Eso vale tanto como un día de cien.` : "Diste lo que traías. Duerme tranquilo."
	};
	return {
		kind: "parte",
		text: `Diste ${given}% de los ${capacity}% que traías. Sin culpa: mañana se mide con la medida de mañana.`
	};
}
// src/lib/stretch.ts
/**
* Estiramiento diario, armado como lo haría un fisio (4-dic-2026, pedido de Gael: "se siente monótono").
*
* Antes eran 12 posturas fijas que solo rotaban el orden, y "Sin ganas" siempre daba las mismas dos.
* Ahora hay 46 posturas con foto real revisada, y cada sesión se arma con tres reglas:
*  1. Primero lo que USASTE: lo que entrenaste ayer y hoy, tus deportes y el fútbol (escalar pide antebrazo y
*     dorsal; el fútbol, cadera, ingle e isquios).
*  2. Luego el tema del día: siete temas rotan para que en la semana toques todo el cuerpo (Thomas 2018: lo que
*     cuenta es el tiempo por semana de cada músculo y estirar varios días).
*  3. Nada repetido de ayer si se puede evitar, y nunca más de dos posturas de la misma zona.
*
* Dosis (ACSM, Garber 2011): 10 a 30 s por postura hasta tensión cómoda, juntar unos 60 s por músculo, diario es
* lo más efectivo. Por eso en la noche cada postura dura 30 s por lado y las dos más importantes van dos veces.
* En la mañana solo movilidad dinámica (Behm 2016: lo sostenido va al final del día, no antes de moverte).
* Con agujetas se estira suave: estirar no las quita (Cochrane, Herbert 2011), pero moverse suave se siente mejor.
*
* Se guarda como actividad 'other' con la nota "Estiramiento: noche" (igual que el rescate), así que no cambia la
* forma de ningún registro y los teléfonos viejos y el servidor lo conservan.
*/
var D = "stretch-dynamic";
var S$1 = "stretch-dose";
/** Movilidad para despertar: todo en movimiento, rango cómodo, sin rebotes. 30 s por postura (por lado si aplica). */
var MANANA = [
	{
		name: "Gato suave",
		zone: "espalda_baja",
		also: ["espalda_alta"],
		pos: 1,
		steps: [
			"Ponte en cuatro patas: manos bajo los hombros, rodillas bajo la cadera.",
			"Suelta el aire y empuja el piso con las manos: la espalda sube como gato enojado.",
			"Toma aire y regresa a la espalda plana. Repite lento."
		],
		feel: "el centro de la espalda, como si se despegara",
		how: "En cuatro puntos, redondea un poco la espalda y vuelve al centro. No hundas la cintura ni fuerces el cuello.",
		seconds: 30,
		photo: "gato",
		muscle: "Espalda",
		why: "Recorre un rango cómodo al despertar.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Círculos de cadera con apoyo",
		zone: "cadera",
		also: ["gluteos"],
		pos: 0,
		steps: [
			"Párate de lado a una pared y apoya una mano.",
			"Sube la rodilla de afuera a la altura de la cadera.",
			"Dibuja con la rodilla un círculo del tamaño de un plato, lento. El cuerpo no se mueve, solo la pierna."
		],
		feel: "la cadera, por dentro de la articulación",
		how: "Sujétate de una pared firme. Levanta una rodilla y dibuja círculos pequeños, sin girar la cintura.",
		seconds: 30,
		sides: true,
		photo: "cadera",
		muscle: "Glúteos y cadera",
		why: "Practica el movimiento de la cadera con control.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Círculos de tobillo",
		zone: "pantorrillas",
		pos: 0,
		steps: [
			"Apóyate en la pared y levanta un pie un poquito del piso.",
			"Dibuja círculos con la punta del pie, como si pintaras con el dedo gordo.",
			"A la mitad cambia de sentido."
		],
		feel: "el tobillo y la pantorrilla",
		how: "Con apoyo firme, levanta un poco el pie y dibuja círculos lentos. Cambia de sentido a la mitad.",
		seconds: 30,
		sides: true,
		photo: "tobillo",
		muscle: "Pantorrillas",
		why: "Mueve el tobillo antes de caminar o correr.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Círculos de brazos",
		zone: "hombros",
		pos: 0,
		how: "Abre los brazos y haz círculos pequeños. Cambia de sentido a la mitad, sin subir los hombros.",
		steps: [
			"Párate derecho y abre los brazos a los lados, a la altura de los hombros.",
			"Haz círculos pequeños hacia adelante, como si dibujaras monedas.",
			"A la mitad cambia hacia atrás. Los hombros lejos de las orejas."
		],
		feel: "los hombros, por dentro",
		seconds: 30,
		photo: "brazos",
		muscle: "Hombros",
		why: "Prepara el movimiento de los brazos.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Apertura de pecho",
		zone: "pecho",
		also: ["hombros"],
		pos: 0,
		how: "Abre y cierra los brazos despacio, como un abrazo. Quédate en un rango fácil, sin lanzarlos hacia atrás.",
		steps: [
			"Brazos al frente a la altura del pecho.",
			"Ábrelos despacio hacia atrás hasta sentir el pecho, sin lanzarlos.",
			"Ciérralos como si abrazaras a alguien. Repite con la respiración."
		],
		feel: "el pecho y el frente del hombro",
		seconds: 30,
		photo: "pecho",
		muscle: "Pecho",
		why: "Mueve los hombros sin sostener tensión.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Balanceo corto de pierna",
		zone: "isquios",
		also: ["cadera"],
		pos: 0,
		steps: [
			"Apóyate de lado en la pared.",
			"Balancea la pierna de afuera adelante y atrás como péndulo, relajada.",
			"Que suba poquito: no es patada. La espalda se queda derecha."
		],
		feel: "atrás del muslo al ir adelante, y al frente de la cadera al ir atrás",
		how: "Con apoyo firme, mueve la pierna adelante y atrás lentamente. No busques altura ni arquees la cintura.",
		seconds: 30,
		sides: true,
		photo: "pierna",
		muscle: "Isquiotibiales y flexores de cadera",
		why: "Prepara la cadera para moverse.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Círculos suaves de hombros",
		zone: "cuello",
		also: ["hombros"],
		pos: 0,
		how: "Deja los brazos sueltos y rueda los hombros despacio, hacia atrás y luego hacia adelante.",
		steps: [
			"Brazos sueltos a los lados.",
			"Sube los hombros a las orejas, llévalos atrás y bájalos: un círculo lento.",
			"A la mitad cambia de sentido."
		],
		feel: "arriba de los hombros y la base del cuello",
		seconds: 30,
		photo: "hombros",
		muscle: "Hombros y cuello",
		why: "Suelta la tensión de dormir.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "El mejor estiramiento del mundo",
		zone: "cadera",
		also: ["isquios", "espalda_alta"],
		pos: 1,
		steps: [
			"Da un paso largo al frente y baja a un desplante. La rodilla de atrás puede tocar el piso.",
			"Pon la mano del lado de adentro en el piso, junto al pie de adelante, y baja el codo hacia el tobillo.",
			"Gira el pecho y sube ese brazo al techo, siguiéndolo con la mirada. Regresa y repite lento."
		],
		feel: "el frente de la cadera de atrás y la espalda alta al girar",
		how: "Desplante largo, codo hacia el tobillo de adelante y luego abre el brazo al techo girando el pecho.",
		tip: "Así lo ponen los fisios en el calentamiento de futbolistas: cadera, isquio y espalda en una sola postura.",
		seconds: 30,
		sides: true,
		photo: "worlds",
		muscle: "Cadera, isquios y espalda alta",
		why: "Despierta tres zonas a la vez antes de moverte.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Gusano",
		zone: "isquios",
		also: ["hombros"],
		pos: 0,
		steps: [
			"De pie, baja las manos al piso. Dobla las rodillas lo que necesites.",
			"Camina con las manos hacia adelante hasta quedar en plancha.",
			"Ahora camina con los pies hacia las manos, con pasos cortos, y vuelve a empezar."
		],
		feel: "atrás de las piernas y los hombros",
		how: "De pie a plancha caminando con las manos, y de regreso caminando con los pies. Lento.",
		seconds: 30,
		photo: "gusano",
		muscle: "Isquios, hombros y abdomen",
		why: "Calienta todo el cuerpo sin impacto.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Círculos de muñecas",
		zone: "antebrazo",
		pos: 0,
		steps: [
			"Brazos al frente o a los lados, puños suaves.",
			"Dibuja círculos con las muñecas, lento, en todo el rango que tengas.",
			"A la mitad cambia de sentido. Abre y cierra las manos al final."
		],
		feel: "las muñecas y el antebrazo",
		how: "Círculos lentos con las muñecas, cambiando de sentido a la mitad.",
		tip: "Antes de lagartijas, handstands o escalar, tus muñecas lo agradecen.",
		seconds: 30,
		photo: "munecas",
		frame: 0,
		muscle: "Muñecas y antebrazos",
		why: "Las muñecas cargan todo tu peso en lagartijas y handstands.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Balanceo lateral de pierna",
		zone: "aductores",
		also: ["gluteos"],
		pos: 0,
		steps: [
			"Párate de frente a una silla o pared y apóyate con las manos.",
			"Balancea una pierna de lado a lado frente a ti, como péndulo.",
			"Que suba poco y el tronco no se mueva."
		],
		feel: "la ingle al cruzar y el costado de la cadera al abrir",
		how: "De frente a un apoyo, balancea una pierna de lado a lado, relajada.",
		seconds: 30,
		sides: true,
		photo: "lateral",
		muscle: "Ingle y cadera",
		why: "Prepara la ingle para cambios de dirección.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Pie junto a la mano",
		zone: "aductores",
		also: ["cadera"],
		pos: 1,
		steps: [
			"Ponte en plancha con los brazos estirados.",
			"Lleva un pie por fuera de la mano del mismo lado. Deja que la cadera baje un poco.",
			"Regresa a plancha y cambia de pierna. Lento, sin brincar."
		],
		feel: "la ingle y el frente de la cadera",
		how: "Desde plancha, lleva un pie junto a la mano, regresa y cambia.",
		seconds: 30,
		photo: "pie-mano",
		muscle: "Ingle y cadera",
		why: "Abre la cadera con el abdomen trabajando.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Giro de espalda en silla",
		zone: "espalda_alta",
		pos: 2,
		steps: [
			"Siéntate en una silla con los pies firmes en el piso.",
			"Pon las manos detrás de la cabeza y abre los codos.",
			"Gira el pecho a un lado y luego al otro, lento. La cadera no se mueve."
		],
		feel: "la espalda alta, entre los omóplatos",
		how: "Sentado, manos detrás de la cabeza, gira el pecho de lado a lado con la cadera quieta.",
		seconds: 30,
		photo: "giro-silla",
		muscle: "Espalda alta",
		why: "La espalda alta se pone rígida de estar sentado.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Inclinación lateral",
		zone: "dorsal",
		also: ["espalda_baja"],
		pos: 0,
		steps: [
			"Párate con los pies a lo ancho de la cadera.",
			"Sube un brazo por encima de la cabeza.",
			"Inclínate hacia el lado contrario, regresa y cambia de brazo. Ritmo lento."
		],
		feel: "el costado, desde la cadera hasta la axila",
		how: "Brazo arriba, inclínate al lado contrario y regresa. Alterna.",
		seconds: 30,
		photo: "costado",
		muscle: "Dorsales y costados",
		why: "Alarga el costado que acortas al jalar.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Crecer hacia el techo",
		zone: "hombros",
		also: ["dorsal"],
		pos: 0,
		steps: [
			"Entrelaza los dedos y sube los brazos por encima de la cabeza, palmas al techo.",
			"Ponte de puntitas y crece lo más alto que puedas mientras tomas aire.",
			"Baja los talones al soltar el aire. Repite."
		],
		feel: "los costados, los hombros y la espalda",
		how: "Dedos entrelazados arriba, de puntitas al tomar aire y abajo al soltarlo.",
		seconds: 30,
		photo: "techo",
		frame: 1,
		muscle: "Hombros y espalda",
		why: "Un estiramiento de todo el cuerpo para arrancar.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Molino acostado",
		zone: "espalda_baja",
		also: ["gluteos", "isquios"],
		pos: 3,
		steps: [
			"Acuéstate boca arriba con los brazos en cruz.",
			"Sube una pierna estirada hacia el techo, hasta donde puedas sin doblarla mucho.",
			"Bájala cruzando hacia la mano contraria, solo hasta donde los hombros sigan pegados al piso. Regresa."
		],
		feel: "la espalda baja y el costado de la cadera",
		how: "Boca arriba, brazos en cruz: sube una pierna y crúzala hacia la mano contraria sin despegar los hombros.",
		seconds: 30,
		sides: true,
		photo: "molino",
		muscle: "Espalda baja y cadera",
		why: "Mueve la columna en giro, acostado y seguro.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Círculos de cadera en cuatro puntos",
		zone: "cadera",
		also: ["gluteos"],
		pos: 1,
		steps: [
			"En cuatro puntos, espalda plana.",
			"Despega una rodilla y dibuja círculos grandes con ella: adelante, a un lado, atrás.",
			"Cambia de sentido a la mitad. La espalda no se tuerce."
		],
		feel: "la cadera y la nalga",
		how: "En cuatro puntos, círculos lentos con una rodilla, sin torcer la espalda.",
		seconds: 30,
		sides: true,
		photo: "cadera4",
		muscle: "Cadera y glúteos",
		why: "Recorre toda la cadera, clave para patear y correr.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Giro de tronco de pie",
		zone: "espalda_alta",
		also: ["espalda_baja"],
		pos: 0,
		steps: [
			"De pie, manos en la cintura, rodillas un poco sueltas.",
			"Gira el pecho y la cabeza hacia un lado, lento.",
			"Regresa al centro y gira al otro lado. La cadera mira al frente."
		],
		feel: "la espalda alta y los costados",
		how: "Manos en la cintura, gira el pecho de un lado al otro con la cadera al frente.",
		seconds: 30,
		photo: "giro-pie",
		muscle: "Espalda",
		why: "Despierta el giro de la columna.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Puente vértebra por vértebra",
		zone: "espalda_baja",
		also: ["gluteos"],
		pos: 3,
		steps: [
			"Boca arriba, rodillas dobladas y pies en el piso.",
			"Aprieta la nalga y sube la cadera despegando la espalda poco a poco, de abajo hacia arriba.",
			"Baja igual de lento, vértebra por vértebra."
		],
		feel: "las nalgas y la espalda baja",
		how: "Sube la cadera despegando la espalda poco a poco y baja igual de lento.",
		seconds: 30,
		photo: "puente",
		muscle: "Glúteos y espalda baja",
		why: "Despierta los glúteos y mueve la espalda baja.",
		kind: "dynamic",
		evidence: D
	},
	{
		name: "Desplante que abre la cadera",
		zone: "cadera",
		also: ["cuadriceps"],
		pos: 0,
		steps: [
			"Da un paso largo al frente.",
			"Baja la rodilla de atrás hacia el piso sin tocarlo y aprieta la nalga de esa pierna.",
			"Sube y repite lento. A la mitad del tiempo cambia de pierna."
		],
		feel: "el frente de la cadera de la pierna de atrás",
		how: "Paso largo, baja apretando la nalga de atrás y sube. Lento.",
		seconds: 30,
		sides: true,
		photo: "desplante",
		muscle: "Flexores de cadera",
		why: "Abre la cadera que se cierra de estar sentado.",
		kind: "dynamic",
		evidence: D
	}
];
/** Posturas sostenidas para cerrar el día: 30 s por lado, tensión cómoda, respirando lento. */
var NOCHE = [
	{
		name: "Flexor de cadera",
		zone: "cadera",
		also: ["cuadriceps"],
		pos: 1,
		steps: [
			"Hinca una rodilla en una almohada. El otro pie va adelante, plano, con la rodilla en ángulo recto.",
			"Aprieta la nalga de la pierna que está en el piso, como si guardaras una moneda.",
			"Sin arquear la espalda, mueve la cadera unos centímetros hacia adelante y quédate ahí."
		],
		feel: "el frente de la cadera de la pierna que está en el piso",
		how: "Apoya la rodilla en algo suave. Aprieta el glúteo y mueve apenas la cadera adelante, sin arquear la espalda.",
		seconds: 30,
		sides: true,
		photo: "flexor",
		frame: 1,
		muscle: "Flexores de cadera",
		why: "Trabaja su flexibilidad después del fútbol.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Isquiotibiales acostado",
		zone: "isquios",
		pos: 3,
		steps: [
			"Acuéstate boca arriba con las dos rodillas dobladas.",
			"Sube una pierna y abrázala con las manos detrás del muslo, no del pie.",
			"Estira la rodilla poco a poco hasta sentir tensión. Si no llegas a recta, perfecto, ahí te quedas."
		],
		feel: "atrás del muslo, nunca atrás de la rodilla",
		how: "Boca arriba, sujeta detrás del muslo y extiende la rodilla hasta tensión cómoda. No la bloquees ni jales el pie.",
		tip: "Truco de fisio: empuja 5 segundos el muslo contra tus manos sin moverte, suelta el aire y vas a llegar un poquito más lejos.",
		seconds: 30,
		sides: true,
		photo: "isquios",
		frame: 1,
		muscle: "Isquiotibiales",
		why: "Practica flexibilidad sin doblar la espalda baja.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Glúteo en figura 4",
		zone: "gluteos",
		pos: 3,
		steps: [
			"Boca arriba, rodillas dobladas y pies en el piso.",
			"Cruza un tobillo encima de la otra rodilla: tus piernas forman un 4.",
			"Pasa las manos detrás del muslo de abajo y jálalo hacia tu pecho, despacio."
		],
		feel: "la nalga de la pierna cruzada",
		how: "Boca arriba, tobillo sobre el muslo contrario. Acerca suavemente las piernas sujetando detrás del muslo. No empujes la rodilla.",
		seconds: 30,
		sides: true,
		photo: "gluteo",
		frame: 1,
		muscle: "Glúteos",
		why: "Trabaja la flexibilidad de la parte posterior de la cadera.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Cuádriceps de lado",
		zone: "cuadriceps",
		pos: 3,
		steps: [
			"Acuéstate de lado con la cabeza apoyada en tu brazo de abajo.",
			"Dobla la rodilla de arriba y toma ese pie o tobillo con la mano.",
			"Lleva el talón hacia tu nalga sin jalar fuerte. Las rodillas juntas y la cadera quieta."
		],
		feel: "el frente del muslo de arriba",
		how: "Acostado de lado, toma el pie de arriba sin jalar fuerte. Mantén la cintura quieta. Si molesta la rodilla, salta esta postura.",
		seconds: 30,
		sides: true,
		photo: "cuadriceps",
		frame: 1,
		muscle: "Cuádriceps",
		why: "Trabaja la flexibilidad del frente del muslo.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Mariposa cómoda",
		zone: "aductores",
		pos: 2,
		steps: [
			"Siéntate y junta las plantas de los pies, con los talones a un paso de ti.",
			"Toma tus pies con las manos y siéntate derecho, como si te jalaran de la cabeza.",
			"Deja que las rodillas caigan solas. No las empujes."
		],
		feel: "la parte de adentro de los muslos",
		how: "Sentado, junta las plantas de los pies como en la primera foto. Espalda cómoda. Deja las rodillas libres, sin empujarlas con manos ni codos.",
		seconds: 30,
		photo: "aductores",
		frame: 0,
		muscle: "Aductores",
		why: "Trabaja la flexibilidad de la cara interna del muslo.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Postura del niño",
		zone: "espalda_baja",
		also: ["dorsal"],
		pos: 1,
		steps: [
			"Hínate y siéntate sobre tus talones.",
			"Inclínate hacia adelante hasta apoyar la frente en el piso o en una almohada.",
			"Estira los brazos al frente y respira lento, inflando la espalda."
		],
		feel: "la espalda baja y los costados",
		how: "Lleva la cadera hacia los talones solo hasta donde sea cómodo y respira. No fuerces la espalda. Si molesta la rodilla, salta esta postura.",
		seconds: 30,
		photo: "nino",
		frame: 0,
		muscle: "Espalda",
		why: "Permite una postura suave al terminar el día.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Dorsal en la pared",
		zone: "dorsal",
		also: ["hombros"],
		pos: 0,
		steps: [
			"Párate de frente a una pared y apoya un antebrazo arriba de tu cabeza.",
			"Da un paso atrás y deja caer el pecho hacia la pared.",
			"Lleva la cadera un poco hacia atrás y respira. El codo se queda en la pared."
		],
		feel: "el costado, debajo de la axila",
		how: "Antebrazo en la pared arriba de tu cabeza, paso atrás y pecho hacia la pared.",
		tip: "Si escalas o haces dominadas, este es tu estiramiento: el dorsal es el músculo que más jala.",
		seconds: 30,
		sides: true,
		photo: "dorsal-pared",
		frame: 0,
		muscle: "Dorsales",
		why: "Alarga el músculo que trabaja en cada jalón.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Dorsal acostado de lado",
		zone: "dorsal",
		pos: 3,
		steps: [
			"Acuéstate de lado con las rodillas un poco dobladas.",
			"Estira el brazo de arriba por encima de tu cabeza, en línea con el cuerpo.",
			"Alárgalo lejos de tus pies, como si quisieras tocar la pared de enfrente."
		],
		feel: "todo el costado de arriba",
		how: "De lado, brazo de arriba estirado sobre la cabeza, alargándolo lejos de los pies.",
		seconds: 30,
		sides: true,
		photo: "dorsal-suelo",
		frame: 1,
		muscle: "Dorsales y costado",
		why: "Estira el costado acostado, ideal antes de dormir.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Costado en silla",
		zone: "dorsal",
		also: ["espalda_baja"],
		pos: 2,
		steps: [
			"Siéntate en una silla con los pies firmes.",
			"Sube un brazo por encima de la cabeza.",
			"Inclínate hacia el lado contrario y quédate. Las dos nalgas pegadas a la silla."
		],
		feel: "el costado del brazo que está arriba",
		how: "Sentado, brazo arriba, inclínate al lado contrario sin despegar las nalgas.",
		seconds: 30,
		sides: true,
		photo: "dorsal-silla",
		frame: 0,
		muscle: "Dorsales y costado",
		why: "Alarga el costado sin cargar las rodillas.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Hombro cruzado",
		zone: "hombros",
		also: ["espalda_alta"],
		pos: 0,
		steps: [
			"Cruza un brazo estirado frente a tu pecho.",
			"Sujétalo arriba del codo con la otra mano, nunca del codo mismo.",
			"Acércalo a tu pecho sin subir el hombro."
		],
		feel: "la parte de atrás del hombro",
		how: "Brazo cruzado frente al pecho, sujeto arriba del codo, sin subir el hombro.",
		seconds: 30,
		sides: true,
		photo: "hombro-cruzado",
		frame: 1,
		muscle: "Hombro de atrás",
		why: "La parte de atrás del hombro se acorta con lagartijas y lanzamientos.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Tríceps detrás de la cabeza",
		zone: "brazos",
		also: ["dorsal"],
		pos: 0,
		steps: [
			"Sube un brazo y dobla el codo para que la mano caiga entre tus omóplatos.",
			"Con la otra mano empuja suave el codo hacia atrás.",
			"Cabeza derecha, no la agaches."
		],
		feel: "atrás del brazo y el costado",
		how: "Mano entre los omóplatos y la otra empuja suave el codo. Cabeza derecha.",
		seconds: 30,
		sides: true,
		photo: "triceps",
		frame: 1,
		muscle: "Tríceps",
		why: "El tríceps trabaja en cada lagartija y fondo.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Antebrazos en cuatro puntos",
		zone: "antebrazo",
		pos: 1,
		steps: [
			"Ponte en cuatro puntos.",
			"Gira las manos para que los dedos apunten hacia tus rodillas, palmas pegadas al piso.",
			"Lleva la cadera un poco hacia atrás hasta sentir la parte de abajo del antebrazo."
		],
		feel: "la parte de abajo del antebrazo",
		how: "En cuatro puntos, dedos hacia las rodillas y cadera un poco atrás.",
		tip: "Si la muñeca molesta, apoya menos peso. Para escaladores y handstands es obligatoria.",
		seconds: 30,
		photo: "antebrazo",
		frame: 1,
		muscle: "Antebrazos y muñecas",
		why: "Los flexores del antebrazo son los que más se cansan al agarrar y al escalar.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Bíceps con manos atrás",
		zone: "brazos",
		also: ["pecho", "hombros"],
		pos: 0,
		steps: [
			"Entrelaza los dedos detrás de la espalda.",
			"Estira los brazos y saca el pecho.",
			"Sube un poco las manos, solo hasta sentir el frente de los brazos."
		],
		feel: "el frente de los brazos y el pecho",
		how: "Dedos entrelazados atrás, brazos estirados, pecho afuera y manos un poco arriba.",
		seconds: 30,
		photo: "biceps",
		frame: 1,
		muscle: "Bíceps y pecho",
		why: "Abre lo que cierran los jalones y el celular.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Cuello de lado",
		zone: "cuello",
		pos: 0,
		steps: [
			"Párate o siéntate derecho, hombros abajo.",
			"Lleva la oreja hacia el hombro sin subir el hombro.",
			"La mano de ese lado solo acompaña la cabeza, sin jalar. El hombro contrario baja."
		],
		feel: "el costado del cuello",
		how: "Oreja al hombro, la mano solo acompaña. El otro hombro baja.",
		tip: "Si sientes hormigueo en el brazo, suelta: eso ya no es estiramiento.",
		seconds: 30,
		sides: true,
		photo: "cuello",
		frame: 1,
		muscle: "Cuello",
		why: "Tu cuello entrena con torso: también necesita soltarse.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Abrazo al frente",
		zone: "espalda_alta",
		pos: 0,
		steps: [
			"Entrelaza las manos al frente con los brazos estirados.",
			"Empuja las manos lejos de ti.",
			"Redondea la espalda alta, como si abrazaras un barril, y baja un poco la cabeza."
		],
		feel: "entre los omóplatos",
		how: "Manos entrelazadas al frente, empújalas lejos y redondea la espalda alta.",
		seconds: 30,
		photo: "espalda-alta",
		frame: 1,
		muscle: "Espalda alta",
		why: "Suelta los músculos que juntan los omóplatos al remar.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Pantorrilla en la pared",
		zone: "pantorrillas",
		pos: 0,
		steps: [
			"Pon las manos en la pared.",
			"Lleva una pierna atrás estirada, con el talón pegado al piso y el pie apuntando derecho.",
			"Inclina la cadera hacia la pared hasta sentir la pantorrilla."
		],
		feel: "la pantorrilla de la pierna de atrás",
		how: "Manos en la pared, pierna de atrás estirada, talón abajo y cadera hacia la pared.",
		tip: "El pie apunta derecho, no hacia afuera, o la tensión se escapa.",
		seconds: 30,
		sides: true,
		photo: "pantorrilla",
		frame: 0,
		muscle: "Pantorrillas",
		why: "La pantorrilla trabaja en cada carrera y salto.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Sóleo con rodilla doblada",
		zone: "pantorrillas",
		pos: 0,
		steps: [
			"Párate con un pie adelante y otro atrás, a un paso corto.",
			"Dobla las dos rodillas sin despegar el talón de atrás.",
			"Baja hasta sentir la parte baja de la pantorrilla, cerca del tobillo."
		],
		feel: "la parte baja de la pantorrilla, cerca del tendón",
		how: "Paso corto, dobla las dos rodillas sin despegar el talón de atrás.",
		seconds: 30,
		sides: true,
		photo: "soleo",
		frame: 0,
		muscle: "Sóleo y tendón de Aquiles",
		why: "El músculo de abajo de la pantorrilla, el que más trabaja al correr.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Rodillas al pecho",
		zone: "espalda_baja",
		also: ["gluteos"],
		pos: 3,
		steps: [
			"Acuéstate boca arriba.",
			"Abraza tus dos rodillas y acércalas al pecho.",
			"Respira lento. Si quieres, mécete un poquito de lado a lado."
		],
		feel: "la espalda baja",
		how: "Boca arriba, abraza las dos rodillas al pecho y respira.",
		seconds: 30,
		photo: "rodillas-pecho",
		frame: 1,
		muscle: "Espalda baja",
		why: "Una de las mejores para soltar antes de dormir.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Una rodilla al pecho",
		zone: "gluteos",
		also: ["espalda_baja", "cadera"],
		pos: 3,
		steps: [
			"Boca arriba con las dos piernas estiradas.",
			"Abraza una rodilla y acércala al pecho.",
			"La otra pierna se queda estirada y pesada en el piso."
		],
		feel: "la nalga de la pierna doblada y el frente de la cadera de la estirada",
		how: "Boca arriba, una rodilla al pecho y la otra pierna estirada en el piso.",
		seconds: 30,
		sides: true,
		photo: "rodilla-pecho",
		frame: 1,
		muscle: "Glúteos y cadera",
		why: "Estira dos zonas a la vez, una de cada pierna.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Torsión acostado",
		zone: "espalda_baja",
		also: ["gluteos"],
		pos: 3,
		steps: [
			"Boca arriba con los brazos en cruz.",
			"Dobla una rodilla y llévala al lado contrario, hacia el piso.",
			"Los dos hombros se quedan pegados al piso. Mira hacia el brazo contrario."
		],
		feel: "la espalda baja y el costado de la nalga",
		how: "Boca arriba, una rodilla cruza al otro lado con los dos hombros en el piso.",
		seconds: 30,
		sides: true,
		photo: "torsion",
		frame: 1,
		muscle: "Espalda baja y glúteos",
		why: "Suelta la columna en giro, perfecta para terminar.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Isquios con toalla",
		zone: "isquios",
		also: ["pantorrillas"],
		pos: 3,
		steps: [
			"Boca arriba, una rodilla doblada con el pie en el piso.",
			"Pasa una toalla por la planta del otro pie.",
			"Sube esa pierna estirada con la toalla hasta tensión cómoda."
		],
		feel: "atrás del muslo y algo de pantorrilla",
		how: "Boca arriba, toalla en la planta del pie y la pierna estirada hacia arriba.",
		seconds: 30,
		sides: true,
		photo: "isquio-toalla",
		frame: 1,
		muscle: "Isquiotibiales",
		why: "La toalla te deja relajar el cuerpo mientras estiras.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Isquio sentado, una pierna",
		zone: "isquios",
		pos: 2,
		steps: [
			"Siéntate con una pierna estirada.",
			"Dobla la otra y pon la planta del pie junto a tu muslo.",
			"Inclínate desde la cadera hacia el pie estirado, con la espalda larga, sin redondearte."
		],
		feel: "atrás del muslo de la pierna estirada",
		how: "Sentado, una pierna estirada, inclínate desde la cadera con la espalda larga.",
		seconds: 30,
		sides: true,
		photo: "isquio-sentado",
		frame: 1,
		muscle: "Isquiotibiales",
		why: "Clásico del fútbol, ahora con la espalda bien puesta.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Cuádriceps en cuatro puntos",
		zone: "cuadriceps",
		also: ["cadera"],
		pos: 1,
		steps: [
			"En cuatro puntos, con una almohada bajo las rodillas.",
			"Dobla una rodilla y toma ese pie con la mano del mismo lado.",
			"Acerca el talón a la nalga sin girar la cadera."
		],
		feel: "el frente del muslo",
		how: "En cuatro puntos, toma un pie y acerca el talón a la nalga.",
		tip: "Si pierdes el equilibrio, hazlo acostado de lado.",
		seconds: 30,
		sides: true,
		photo: "cuadriceps4",
		frame: 1,
		muscle: "Cuádriceps",
		why: "Otra forma de estirar el frente del muslo.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Giro sentado",
		zone: "espalda_baja",
		also: ["gluteos", "espalda_alta"],
		pos: 2,
		steps: [
			"Siéntate con las piernas estiradas.",
			"Cruza un pie por encima de la otra rodilla, con la planta en el piso.",
			"Gira el pecho hacia la rodilla doblada, con la mano de atrás en el piso."
		],
		feel: "la espalda y la nalga de la pierna cruzada",
		how: "Sentado, un pie cruza la otra rodilla y giras el pecho hacia ella.",
		seconds: 30,
		sides: true,
		photo: "giro-sentado",
		frame: 1,
		muscle: "Espalda y glúteos",
		why: "Gira la columna y estira la nalga a la vez.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Piernas abiertas",
		zone: "aductores",
		also: ["isquios"],
		pos: 2,
		steps: [
			"Siéntate con las piernas abiertas, hasta donde sea cómodo.",
			"Pon las manos al frente en el piso.",
			"Inclínate hacia adelante con la espalda larga, poco a poco."
		],
		feel: "la parte de adentro de los muslos",
		how: "Sentado con piernas abiertas, inclínate al frente con la espalda larga.",
		seconds: 30,
		photo: "piernas-abiertas",
		frame: 1,
		muscle: "Aductores",
		why: "La ingle es la zona que más se lastima en fútbol.",
		kind: "static",
		evidence: S$1
	},
	{
		name: "Costado jalando la muñeca",
		zone: "dorsal",
		pos: 0,
		steps: [
			"Sube los dos brazos por encima de la cabeza.",
			"Con una mano toma la muñeca de la otra.",
			"Jálala suave hacia un lado e inclínate un poco hacia allá."
		],
		feel: "el costado del brazo que jalas",
		how: "Brazos arriba, toma una muñeca y jálala suave hacia un lado.",
		seconds: 30,
		sides: true,
		photo: "costado-muneca",
		frame: 1,
		muscle: "Dorsales",
		why: "Alarga el dorsal de pie, en cualquier lugar.",
		kind: "static",
		evidence: S$1
	}
];
[...MANANA, ...NOCHE];
var STRETCH_PREFIX = "Estiramiento";
var WHEN_NOTE = {
	manana: "mañana",
	noche: "noche"
};
function stretchRow(when, seconds, day = dateKey()) {
	return {
		id: makeId(),
		day,
		kind: "other",
		minutes: Math.max(1, Math.round(seconds / 60)),
		note: `${STRETCH_PREFIX}: ${WHEN_NOTE[when]}`
	};
}
/** Guarda un estiramiento y tacha el hábito Estiramiento si lo tienes. Lo usan la app y la etiqueta. */
function logStretch(data, when, seconds, day = dateKey(), row = stretchRow(when, seconds, day)) {
	const habit = activeHabits(data.settings).find((h) => h.id === "stretch");
	const marked = (data.habits[day] ?? []).includes("stretch");
	return {
		...data,
		activities: [...data.activities, row],
		habits: habit && !marked ? {
			...data.habits,
			[day]: [...data.habits[day] ?? [], "stretch"]
		} : data.habits
	};
}
// src/lib/nfcActions.ts
/**
* Lo que hace una etiqueta NFC cuando NO hay sesión en el navegador.
*
* Por qué existe: en iPhone una etiqueta solo puede abrir Safari, nunca la app instalada, y
* Safari tiene su propia sesión (en modo privado, ninguna). Así que la etiqueta lleva una llave
* tuya y el servidor hace la acción directo en tu cuenta; la app instalada la ve al sincronizar.
*
* Analogía: el control de la cochera. No necesitas entrar a la casa para abrir el portón: el
* control ya trae su código. Si lo pierdes, cambias el código (rotar la llave en Ajustes).
*
* Función pura: recibe tus datos y devuelve los datos nuevos y el mensaje. La usa la función
* bambu-nfc (empaquetada en core.js) y las pruebas.
*/
var BED_HABIT = {
	id: "cama",
	label: "Tender la cama",
	mark: "T"
};
function minutesOf(hhmm) {
	const [h, m] = hhmm.split(":").map(Number);
	return h * 60 + m;
}
function bedAction(data, day, clock) {
	const habits = data.settings.habits;
	const existing = habits.find((h) => !h.archived && (h.id === BED_HABIT.id || /cama/i.test(h.label)));
	const habit = existing ?? BED_HABIT;
	const settings = existing ? data.settings : {
		...data.settings,
		habits: [BED_HABIT, ...habits.filter((h) => h.id !== BED_HABIT.id)]
	};
	const marked = (data.habits[day] ?? []).includes(habit.id);
	const woke = data.activities.some((a) => a.day === day && a.kind === "other" && a.note?.startsWith("Despertar:"));
	if (marked && woke) return {
		next: data,
		title: "Tu cama ya estaba",
		text: "Ya la habías tachado hoy."
	};
	const next = {
		...data,
		settings,
		habits: marked ? data.habits : {
			...data.habits,
			[day]: [...data.habits[day] ?? [], habit.id]
		},
		activities: woke ? data.activities : [...data.activities, {
			id: `wake:${day}`,
			day,
			kind: "other",
			note: `${WAKE_PREFIX} ${clock}`
		}]
	};
	const goal = data.settings.reminders.wake;
	const diff = minutesOf(clock) - minutesOf(goal);
	const late = diff >= 60 ? `${Math.floor(diff / 60)} h${diff % 60 ? ` ${diff % 60} min` : ""}` : `${diff} min`;
	const text = diff <= 0 ? `A tiempo. Tu meta era ${goal}.` : `${late} después de tu meta de ${goal}.`;
	return {
		next,
		title: `Cama tendida a las ${clock}`,
		text
	};
}
function trainingAction(data, now, day, clock = clockOf(now)) {
	const w = data.activeWorkout && !data.activeWorkout.endedAt ? data.activeWorkout : null;
	if (w && now - w.startedAt < SAME_TOUCH) return {
		next: data,
		title: "Tu rutina ya empezó",
		text: "Vuelve a tocar el piso al terminar."
	};
	if (w) {
		const sets = data.sets.filter((s) => s.day === day).length;
		const min = Math.round((now - w.startedAt) / 6e4);
		if (!sets) return {
			next: {
				...data,
				activeWorkout: null
			},
			title: "Cerrada sin series",
			text: "No registraste ninguna serie, así que hoy no cuenta como entreno."
		};
		return {
			next: {
				...data,
				activeWorkout: null
			},
			title: `Rutina cerrada: ${sets} ${sets === 1 ? "serie" : "series"}`,
			text: `${min} min. Buen trabajo.`
		};
	}
	const pared = paredDe(day, clock, now);
	const rt = routineFor(enPared(data, pared - now), day, pared);
	return {
		next: {
			...data,
			activeWorkout: { startedAt: now }
		},
		open: true,
		title: rt ? `Hoy: ${rt.title}` : "Rutina iniciada",
		text: "Abre Bambú desde el ícono y registra cada serie."
	};
}
/** iPhone a veces lee la etiqueta dos veces seguidas: lo de menos de 8 s se toma como el mismo toque. */
var SAME_TOUCH = 8e3;
/** De 12 a 4 am la noche que cierras es la de ayer, igual que en la app (Night.tsx) y en la lectura. */
var diaNoche = diaLecturaDe;
function nfcServerAction(data, action, now, day, clock = clockOf(now)) {
	if (action.tag === "cama") return bedAction(data, day, clock);
	if (action.tag === "despertar") {
		if (despertoHoy(data, day)) return {
			next: data,
			title: "Ya te levantaste",
			text: "Tus lagartijas de hoy ya estaban."
		};
		const meta = despertadorDe(data).reps, hechas = Math.round(action.wake?.reps ?? 0);
		if (hechas < meta) return {
			next: data,
			title: "Todavía no",
			text: `Te ${meta - Math.max(0, hechas) === 1 ? "falta 1 lagartija" : `faltan ${meta - Math.max(0, hechas)} lagartijas`} para apagarla.`
		};
		return {
			next: logDespertar(data, day, hechas, clock),
			title: `¡Arriba! ${hechas} lagartijas`,
			text: `A las ${clock}. Ya ganaste tu primer round del día.`
		};
	}
	if (action.tag === "estirar") {
		const s = action.stretch;
		if (!s || !(s.seconds >= 60)) return {
			next: data,
			title: "Estiramiento sin guardar",
			text: "Para que cuente, estira al menos un minuto."
		};
		const min = Math.round(Math.min(s.seconds, 1800) / 60);
		return {
			next: logStretch(data, s.when, Math.min(s.seconds, 1800), day),
			title: "Estiramiento guardado",
			text: `${min} min. Tu cuerpo te lo agradece.`
		};
	}
	if (action.tag === "reading") {
		const s = data.activeReading;
		if (s && s.endedAt) return {
			next: data,
			open: true,
			title: "Tu lectura está detenida",
			text: "Abre Bambú desde el ícono para completar los detalles de tu lectura."
		};
		if (s) {
			if (now - s.startedAt < SAME_TOUCH) return {
				next: data,
				title: "Tu lectura ya empezó",
				text: "Vuelve a tocar la etiqueta cuando termines."
			};
			const done = finishReading(s, now);
			const segundos = readingSeconds(done, now);
			if (segundos < 30) return {
				next: {
					...data,
					activeReading: null
				},
				title: "Muy corta, no se guardó",
				text: "Fueron menos de 30 segundos. Toca otra vez la etiqueta cuando empieces."
			};
			const min = minutosDeLectura(segundos);
			return {
				next: {
					...data,
					activeReading: done,
					reading: data.reading.some((r) => r.id === done.id) ? data.reading : [...data.reading, {
						id: done.id,
						day: done.day,
						minutes: min,
						seconds: segundos,
						title: done.title || "Lectura",
						note: done.note || "",
						captureMode: "timer",
						source: "bambu"
					}]
				},
				open: true,
				title: `Lectura guardada: ${min} min`,
				text: "Tu tiempo ya está registrado. Abre Bambú para añadir los capítulos y tu idea."
			};
		}
		return {
			next: {
				...data,
				activeReading: {
					id: `reading:${makeId()}`,
					day: diaLecturaDe(day, clock),
					startedAt: now,
					title: "",
					location: ""
				}
			},
			title: "Lectura iniciada",
			text: "El cronómetro ya corre. Toca otra vez la etiqueta al terminar."
		};
	}
	if (action.tag === "training") return trainingAction(data, now, day, clock);
	if (action.tag === "night") {
		const n = action.night;
		if (!n) return {
			next: data,
			open: true,
			title: "Tu reflexión de la noche",
			text: "Ábrela desde el ícono de Bambú, en Más, Noche."
		};
		const capacity = Math.max(0, Math.min(100, Math.round(n.capacity))), given = Math.max(0, Math.min(100, Math.round(n.given)));
		const noche = diaNoche(day, clock);
		const row = data.checkins.find((c) => c.day === noche) ?? {
			id: noche,
			day: noche
		};
		const reflection = n.reflection?.trim().slice(0, 600) || void 0;
		return {
			next: {
				...data,
				checkins: [...data.checkins.filter((c) => c.day !== noche), {
					...row,
					id: noche,
					day: noche,
					capacity,
					given,
					...reflection ? { reflection } : {}
				}]
			},
			title: `Noche registrada: ${given}% de ${capacity}%`,
			text: verdict(capacity, given).text
		};
	}
	if (action.tag === "pause") {
		const app = pauseApp(action.app), outcome = action.outcome;
		if (!outcome) return {
			next: data,
			title: "Pausa",
			text: `Antes de ${app.name}, respira.`,
			locked: lockActive(data, day, clock)
		};
		if (outcome.kind === "pase" && lockActive(data, day, clock)) return {
			next: data,
			locked: true,
			title: "Primero entrena",
			text: `Ya pasó tu hora límite y no has tocado el piso. Haz tu rutina y ${app.name} se abre solo.`
		};
		const next = {
			...data,
			activities: [...data.activities, pauseActivity(day, app, outcome)]
		};
		const s = pauseStats(next, day);
		const tally = `Hoy: ${s.resisted} de ${s.total} ${s.total === 1 ? "vez" : "veces"} elegiste otra cosa.`;
		return outcome.kind === "resistida" ? {
			next,
			title: "Elegiste tu vida real",
			text: `${tally} Tu yo de la noche te lo agradece.`
		} : {
			next,
			title: `Pase de ${outcome.minutes} min`,
			text: `${tally} Entra con intención y sal cuando acabes.`
		};
	}
	if (action.tag === "habit") {
		const habit = activeHabits(data.settings).find((h) => h.id === action.habit);
		if (!habit) return {
			next: data,
			title: "Hábito no encontrado",
			text: "Esa etiqueta apunta a un hábito que ya no existe. Grábala de nuevo desde Ajustes."
		};
		if ((data.habits[day] ?? []).includes(habit.id)) return {
			next: data,
			title: `${habit.label}: ya estaba`,
			text: "Ya lo habías marcado hoy."
		};
		return {
			next: {
				...data,
				habits: {
					...data.habits,
					[day]: [...data.habits[day] ?? [], habit.id]
				}
			},
			title: `Hecho: ${habit.label}`,
			text: "Marcado en tu día."
		};
	}
	return {
		next: data,
		open: true,
		title: "Abre Bambú desde el ícono",
		text: `Para ${action.tag === "focus" ? "preparar tu bloque" : action.tag === "checkin" ? "tu check-in de la mañana" : "registrar tu peso"} necesitas la app.`
	};
}
// src/lib/wod.ts
var WODS = { cindy: {
	nombre: "Cindy",
	seg: 1200,
	partes: [
		{
			ej: "Dominadas",
			reps: 5
		},
		{
			ej: "Lagartijas",
			reps: 10
		},
		{
			ej: "Sentadillas",
			reps: 15
		}
	],
	como: "Pon el teléfono de lado a unos 3 metros, que se vean la barra y el piso.",
	reglas: [
		"20 minutos: 5 dominadas, 10 lagartijas y 15 sentadillas. Todas las rondas que puedas.",
		"Cuando terminas un ejercicio te digo cuál sigue.",
		"Media repetición vale cero. Si sales de Bambú se guarda lo que llevas."
	]
} };
var wodDe = (nombre) => WODS[nombre.trim().toLowerCase()];
var porRonda = (w) => w.partes.reduce((m, p) => m + p.reps, 0);
function wodTexto(w, total) {
	const r = porRonda(w), rondas = Math.floor(total / r), resto = total % r;
	return `${rondas} ${rondas === 1 ? "ronda" : "rondas"}${resto ? ` + ${resto}` : ""}`;
}
var mmss = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
// src/lib/retos.ts
var VENCE = 1728e5;
var TIPOS = [
	{
		tipo: "reps",
		nombre: "Más repeticiones",
		texto: "60 segundos con la cámara. Gana quien haga más.",
		ejercicios: [
			"Lagartijas",
			"Sentadillas",
			"Fondos",
			"Dominadas",
			"Burpees",
			"Jumping jacks",
			"Lagartijas diamante",
			"Pike push ups",
			"Chin ups",
			"Dominadas australianas"
		]
	},
	{
		tipo: "aguante",
		nombre: "Aguantar más",
		texto: "Sin límite. El tiempo corre con la postura correcta; si la pierdes 3 segundos, se acaba.",
		ejercicios: [
			"Plancha",
			"Plancha con brazos estirados",
			"Plancha lateral",
			"Wall sit",
			"Colgarse de la barra",
			"Hollow hold",
			"L sit"
		]
	},
	{
		tipo: "cindy",
		nombre: "Cindy",
		texto: "20 minutos de 5 dominadas, 10 lagartijas y 15 sentadillas. Gana quien haga más.",
		ejercicios: ["Cindy"]
	}
];
var tipoDeReto = (t) => t === "aguante" || t === "cindy" ? t : "reps";
var nombreTipo = (t) => TIPOS.find((x) => x.tipo === t)?.nombre ?? "";
function valorTexto(r, v) {
	if (r.tipo === "aguante") return mmss(v);
	if (r.tipo === "cindy") {
		const w = wodDe(r.ejercicio) ?? wodDe("Cindy");
		return w ? wodTexto(w, v) : String(v);
	}
	return String(v);
}
function estadoReto(r, uid, ahora = Date.now()) {
	const vencido = r.creado > 0 && ahora - r.creado > 1728e5;
	if (r.participantes.every((p) => p in r.marcas)) return "terminado";
	if (!(uid in r.marcas)) return vencido ? "vencido" : "te-toca";
	return vencido ? "terminado" : "esperando";
}
function lugares(r) {
	const filas = r.participantes.filter((p) => p in r.marcas).map((p) => ({
		uid: p,
		valor: r.marcas[p]
	})).sort((a, b) => b.valor - a.valor || a.uid.localeCompare(b.uid));
	return filas.map((f) => ({
		...f,
		lugar: filas.findIndex((x) => x.valor === f.valor) + 1
	}));
}
function lugarDe(r, uid) {
	const l = lugares(r);
	const mio = l.find((x) => x.uid === uid);
	if (!mio) return null;
	return {
		lugar: mio.lugar,
		de: l.length,
		empate: l.filter((x) => x.lugar === mio.lugar).length > 1
	};
}
function aVencer(r) {
	const l = lugares(r);
	return l.length ? {
		uid: l[0].uid,
		valor: l[0].valor
	} : null;
}
function retoDesdeFila(f) {
	const nums = (o) => {
		const out = {};
		for (const [k, v] of Object.entries(o ?? {})) if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
		return out;
	};
	return {
		id: f.id,
		de: f.de,
		participantes: f.participantes ?? [],
		tipo: tipoDeReto(f.tipo),
		ejercicio: f.ejercicio,
		marcas: nums(f.marcas),
		marcado: nums(f.marcado),
		creado: Date.parse(f.creado) || 0,
		movido: Date.parse(f.movido) || 0,
		version: f.movido
	};
}
/**
* Avisos push de retos (los manda bambu-remind, que corre cada 5 min):
*  - "X te retó": un reto nuevo que te toca.
*  - "X te superó": alguien marcó DESPUÉS de ti y te pasó. Si tú marcaste después y perdiste, ya lo viste
*    en la pantalla: no se avisa. Por eso hace falta `marcado`.
* Solo cuenta lo que pasó en la ventana; la llave evita mandarlo dos veces.
*/
var AVISO_RETO_VENTANA_MS = 18e5;
function avisosReto(lista, uid, nombre, ahora = Date.now()) {
	const out = [];
	const url = "/?ir=retos";
	for (const r of lista) {
		if (!r.participantes.includes(uid)) continue;
		const que = r.tipo === "cindy" ? "Cindy" : `${nombreTipo(r.tipo)} en ${r.ejercicio}`;
		const mia = r.marcas[uid];
		if (mia === void 0) {
			if (estadoReto(r, uid, ahora) !== "te-toca" || ahora - r.creado >= 18e5) continue;
			const top = aVencer(r);
			out.push({
				kind: "reto",
				key: `reto:${r.id}`,
				url,
				title: `${nombre(r.de)} te retó`,
				body: `${que}${top ? `, a vencer ${valorTexto(r, top.valor)}` : ""}. Tienes 2 días.`
			});
			continue;
		}
		const cuando = r.marcado ?? {}, yoCuando = cuando[uid] ?? 0;
		const rival = lugares(r).filter((x) => x.uid !== uid && x.valor > mia && (cuando[x.uid] ?? 0) > yoCuando).sort((a, b) => cuando[b.uid] - cuando[a.uid])[0];
		if (!rival || ahora - cuando[rival.uid] >= 18e5) continue;
		out.push({
			kind: "reto",
			key: `reto:${r.id}:${rival.uid}`,
			url,
			title: `${nombre(rival.uid)} te superó`,
			body: `${valorTexto(r, rival.valor)} contra tu ${valorTexto(r, mia)} en ${r.ejercicio}.`
		});
	}
	return out;
}
var R = (...n) => n.map((name) => ({
	name,
	kind: "reps"
}));
var S = (...n) => n.map((name) => ({
	name,
	kind: "seconds"
}));
[
	{
		grupo: "Lagartijas y empuje",
		ejercicios: R("Lagartijas", "Lagartijas diamante", "Lagartijas abiertas", "Lagartijas arqueras", "Lagartijas declinadas", "Lagartijas inclinadas", "Lagartijas en rodillas", "Lagartijas explosivas", "Lagartijas a una mano", "Pseudo planche push ups", "Pike push ups", "Handstand push up con pared", "Fondos", "Fondos en banco")
	},
	{
		grupo: "Dominadas y jalón",
		ejercicios: R("Dominadas", "Chin ups", "Dominadas abiertas", "Dominadas arqueras", "Dominadas australianas", "Muscle up", "Curl de toalla superior", "Curl de toalla inferior")
	},
	{
		grupo: "Piernas",
		ejercicios: R("Sentadillas", "Sentadilla sumo", "Sentadilla con salto", "Sentadilla búlgara", "Desplantes", "Pistol squat", "Shrimp squat", "Puente de glúteo", "Elevaciones de talones")
	},
	{
		grupo: "Abdomen",
		ejercicios: R("Crunches", "Abs con piernas arriba", "V-ups", "Elevaciones de piernas colgado", "Toes to bar", "Mountain climbers", "Russian twist")
	},
	{
		grupo: "Cuerpo completo",
		ejercicios: R("Burpees", "Jumping jacks")
	},
	{
		grupo: "Aguantes",
		ejercicios: S("Plancha", "Plancha con brazos estirados", "Plancha lateral", "Wall sit", "Hollow hold", "L sit", "Colgarse de la barra")
	},
	{
		grupo: "Skills",
		ejercicios: S("Tuck planche", "Planche", "Cuervo", "Front lever tuck", "Front lever", "Back lever tuck", "Back lever", "Handstand contra pared", "Handstand libre", "Bandera humana")
	}
].flatMap((g) => g.ejercicios).filter((e) => [
	"Lagartijas",
	"Sentadillas",
	"Fondos",
	"Dominadas",
	"Burpees",
	"Jumping jacks",
	"Plancha",
	"Plancha lateral",
	"Wall sit"
].includes(e.name));
// src/lib/libre.ts
function shift(day, n) {
	const d = /* @__PURE__ */ new Date(`${day}T12:00:00`);
	d.setDate(d.getDate() + n);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function mondayOf(day) {
	return shift(day, -(((/* @__PURE__ */ new Date(`${day}T12:00:00`)).getDay() + 6) % 7));
}
// src/lib/avisosKiki.ts
/**
* Avisos de la versión de Ricardo. Quien los prendió tiene su fila en `bambu_avisos` y recibe estos
* en vez de los recordatorios de siempre; el fin del pase y el despertador le llegan igual a todos.
*
* Lógica pura, como reminders.ts: `now` es la hora de pared del usuario y `real` la hora real.
* Nada suena de 10 de la noche a 7 de la mañana: lo que pasó de noche sale en la mañana.
*/
var APP = "/kiki/";
var GRACIA = 45;
var VENTANA_KIKI_MS = VENCE;
var dias = (n) => plural(n, "día", "días");
var callado = (now) => {
	const h = new Date(now).getHours();
	return h >= 22 || h < 7;
};
function delDia(f, now) {
	const d = new Date(now), hoy = dateKey(d), minuto = d.getHours() * 60 + d.getMinutes();
	const activo = f.ultimo === hoy;
	const racha = activo || f.ultimo === shiftDay(hoy, -1) ? f.racha : 0;
	const out = [];
	if (d.getHours() >= 9) {
		const url = `${APP}?ir=finanzas`;
		if (f.fijos.includes(hoy)) out.push({
			kind: "fijo",
			key: `fijo:${hoy}`,
			url,
			title: "💸 Hoy toca un gasto fijo",
			body: "Ya quedó anotado en Finanzas. Entra y confirma si lo pagaste."
		});
		if (f.cobros.includes(hoy)) out.push({
			kind: "cobro",
			key: `cobro:${hoy}`,
			url,
			title: "💰 Hoy toca cobrar",
			body: "Tienes algo por recibir hoy. Cuando te llegue, anótalo en Finanzas."
		});
		if (f.pagos.includes(hoy)) out.push({
			kind: "pago",
			key: `pago:${hoy}`,
			url,
			title: "📌 Hoy toca pagar una deuda",
			body: "Quedaste de pagar hoy. Cuando lo hagas, anótalo en Finanzas."
		});
	}
	const [h, m] = f.hora.split(":").map(Number), meta = h * 60 + m;
	if (minuto >= meta && minuto < meta + GRACIA && !(activo && f.hecho)) {
		const giro = [...hoy].reduce((s, c) => s + c.charCodeAt(0), 0);
		const [title, body] = activo ? ["¡Vas bien! ⚡", "Te falta poco para tu meta de hoy. Remátala."] : racha > 0 ? [
			["Brote te está esperando 🌱", `Tu racha de ${dias(racha)} no se va a cuidar sola.`],
			["¿Hoy no? 🔥", `Llevas ${dias(racha)} seguidos. Cinco minutos y sigue viva.`],
			["Tu bambú tiene sed 💧", `${dias(racha)} de racha y hoy todavía no entrenas.`]
		][giro % 3] : [["Brote te está esperando 🌱", "Cinco minutos. Eso es todo lo que te pido hoy."], ["¿Una serie rápida? 💪", "Abre la cámara, haz una serie y ya cuenta para hoy."]][giro % 2];
		out.push({
			kind: "recordatorio",
			key: `rec:${hoy}`,
			url: APP,
			title,
			body
		});
	}
	if (racha > 0 && !activo && d.getHours() === 21 && d.getMinutes() < GRACIA) out.push({
		kind: "racha",
		key: `racha:${hoy}`,
		url: APP,
		title: `🔥 Tu racha de ${dias(racha)} está en peligro`,
		body: "Se acaba a la medianoche. Brote ya se está poniendo nervioso."
	});
	return out;
}
function deRetos(lista, uid, nombre, real) {
	const out = [], url = `${APP}?ir=retos`;
	for (const r of lista) {
		if (!r.participantes.includes(uid) || r.participantes.length < 2) continue;
		const que = r.tipo === "aguante" ? `Aguantar más en ${r.ejercicio.toLowerCase()}` : r.tipo === "cindy" ? "Cindy, 20 minutos" : `${r.ejercicio} en 60 segundos`;
		if (estadoReto(r, uid, real) === "te-toca") {
			const top = aVencer(r), grupo = r.participantes.length > 2 ? ` con ${r.participantes.length - 1} personas` : "";
			out.push({
				kind: "reto",
				key: `reto:${r.id}`,
				url,
				title: `⚔️ ${nombre(r.de)} te retó${grupo}`,
				body: `${que}.${top && top.valor > 0 ? ` A vencer: ${valorTexto(r, top.valor)}.` : ""} ${r.tipo === "aguante" ? "¿Aguantas más?" : "¿Te vas a dejar?"}`
			});
			continue;
		}
		if (!r.participantes.every((p) => p in r.marcas) || real - r.movido >= 864e5) continue;
		const mio = lugarDe(r, uid), primero = lugares(r)[0];
		if (!mio) continue;
		const mia = valorTexto(r, r.marcas[uid]);
		out.push({
			kind: "reto",
			key: `retofin:${r.id}`,
			url,
			title: mio.lugar > 1 ? `Quedaste ${mio.lugar}.º de ${mio.de}` : mio.empate ? "🤝 Empate en primer lugar" : "🏆 ¡Felicidades, ganaste el reto!",
			body: mio.lugar > 1 ? `${r.ejercicio}: ganó ${nombre(primero.uid)} con ${valorTexto(r, primero.valor)}. Tú: ${mia}. ¿Revancha?` : mio.empate ? `${r.ejercicio}: ${mia}. Pide el desempate.` : `${r.ejercicio}: hiciste ${mia} y nadie te alcanzó.`
		});
	}
	return out;
}
/** Te pasaron en la liga: solo cuando alguien que iba detrás de ti esta semana ya va adelante. */
function deLiga(f, yo, amigos, nombre, hoy) {
	const semana = mondayOf(hoy);
	if (!yo || yo.semanaDe !== semana) return {
		notas: [],
		liga: f.liga
	};
	const xp = (p) => p.semanaDe === semana ? p.xp : 0;
	const antes = f.liga.semana === semana ? f.liga.detras ?? [] : [];
	const detras = amigos.filter((a) => xp(a) <= yo.xp).map((a) => a.uid).sort();
	return {
		notas: amigos.filter((a) => antes.includes(a.uid) && xp(a) > yo.xp).map((a) => ({
			kind: "liga",
			key: `liga:${a.uid}:${hoy}`,
			url: `${APP}?ir=amigos`,
			title: `📉 ${nombre(a.uid)} te pasó en la liga`,
			body: `Tiene ${xp(a)} XP esta semana y tú ${yo.xp}. ¿Lo vas a permitir?`
		})),
		liga: {
			semana,
			detras
		}
	};
}
/** Todo lo que toca mandarle ahora a quien tiene prendidos los avisos de Ricardo, y cómo queda su liga. */
function avisosKiki(f, a, now, real) {
	if (callado(now)) return {
		notas: [],
		liga: f.liga
	};
	const amistad = a.solicitudes.filter((s) => real - s.creado < VENTANA_KIKI_MS).map((s) => ({
		kind: "amigos",
		key: `amistad:${s.de}:${s.creado}`,
		url: `${APP}?ir=amigos`,
		title: `👋 ${a.nombre(s.de)} quiere ser tu amigo`,
		body: "Acéptalo en Amigos para competir juntos."
	}));
	const liga = deLiga(f, a.yo, a.amigos, a.nombre, dateKey(new Date(now)));
	return {
		notas: [
			...delDia(f, now),
			...deRetos(a.retos, f.user_id, a.nombre, real),
			...amistad,
			...liga.notas
		],
		liga: liga.liga
	};
}
/** La fila tal como llega de la base, con lo raro corregido. */
function filaAvisos(v) {
	const fechas = (x) => Array.isArray(x) ? x.filter((d) => typeof d === "string") : [];
	const liga = v.liga && typeof v.liga === "object" ? v.liga : {};
	return {
		user_id: String(v.user_id),
		hora: typeof v.hora === "string" && /^\d{2}:\d{2}$/.test(v.hora) ? v.hora : "19:00",
		ultimo: typeof v.ultimo === "string" ? v.ultimo : "",
		hecho: v.hecho === true,
		racha: Number(v.racha) || 0,
		fijos: fechas(v.fijos),
		cobros: fechas(v.cobros),
		pagos: fechas(v.pagos),
		liga: {
			semana: typeof liga.semana === "string" ? liga.semana : void 0,
			detras: fechas(liga.detras)
		}
	};
}
export { AVISO_RETO_VENTANA_MS, EMPTY_DATA, PASE_VENTANA_MS, VENTANA_KIKI_MS, applyRecords, avisosKiki, avisosReto, cleanSettings, diaNoche, diffRecords, dueKinds, dueNotes, filaAvisos, nfcServerAction, parseNfc, retoDesdeFila, testNote };
