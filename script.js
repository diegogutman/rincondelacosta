// WhatsApp de contacto: código de país + 9 + área sin 0 + número sin 15.
const WHATSAPP = "5491167271080";

const waLink = (text) =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

document.getElementById("year").textContent = new Date().getFullYear();

const saludo = "Hola! Quería consultar por los departamentos en Santa Clara del Mar.";
document.querySelectorAll("#wa-float, .js-wa").forEach((a) => (a.href = waLink(saludo)));

const form = document.getElementById("consulta");

// La cantidad de personas se ajusta a la capacidad del departamento elegido
const actualizarPersonas = () => {
  const max = Number(form.capacidad.value);
  const prev = Number(form.personas.value) || max;
  form.personas.innerHTML = "";
  for (let i = 1; i <= max; i++) form.personas.add(new Option(i, i));
  form.personas.value = Math.min(prev, max);
};
form.capacidad.addEventListener("change", actualizarPersonas);
actualizarPersonas();

// Los botones "Consultar" de cada departamento preseleccionan la capacidad
document.querySelectorAll("[data-capacidad]").forEach((btn) =>
  btn.addEventListener("click", () => {
    form.capacidad.value = btn.dataset.capacidad;
    actualizarPersonas();
  })
);

// Fechas: no permitir días pasados y que la salida sea posterior a la llegada
const hoy = new Date().toISOString().split("T")[0];
form.desde.min = hoy;
form.hasta.min = hoy;
form.desde.addEventListener("change", () => {
  form.hasta.min = form.desde.value;
  validarFechas();
});
form.hasta.addEventListener("change", validarFechas);

const errFechas = document.getElementById("err-fechas");
const estado = document.getElementById("form-estado");

function validarFechas() {
  const { desde, hasta } = form.elements;
  const mal = desde.value && hasta.value && hasta.value <= desde.value;
  errFechas.textContent = mal ? "La fecha de salida tiene que ser posterior a la de llegada." : "";
  if (mal) hasta.setAttribute("aria-invalid", "true");
  else if (hasta.value) hasta.setAttribute("aria-invalid", "false");
  return !mal;
}

const fmt = (iso) => iso.split("-").reverse().join("/");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const d = form.elements;
  estado.textContent = "";

  // Validación accesible: marcar campos, anunciar y llevar el foco al primero con error
  const requeridos = [d.nombre, d.desde, d.hasta];
  requeridos.forEach((el) => el.setAttribute("aria-invalid", el.value.trim() ? "false" : "true"));
  const fechasOk = validarFechas();
  const primero = requeridos.find((el) => !el.value.trim()) || (!fechasOk && d.hasta);
  if (primero) {
    estado.textContent = !fechasOk && primero === d.hasta
      ? "Revisá las fechas: la salida tiene que ser posterior a la llegada."
      : "Faltan completar campos obligatorios: nombre, llegada y salida.";
    estado.classList.add("error");
    primero.focus();
    return;
  }
  estado.classList.remove("error");
  let msg =
    `Hola! Soy ${d.nombre.value.trim()}. Quería consultar disponibilidad:\n` +
    `• Departamento para ${d.capacidad.value} personas\n` +
    `• Somos ${d.personas.value} ${d.personas.value === "1" ? "persona" : "personas"}\n` +
    `• Llegada: ${fmt(d.desde.value)}\n` +
    `• Salida: ${fmt(d.hasta.value)}`;
  if (d.telefono.value.trim()) msg += `\n• Teléfono: ${d.telefono.value.trim()}`;
  if (d.mensaje.value.trim()) msg += `\n\n${d.mensaje.value.trim()}`;
  window.open(waLink(msg), "_blank", "noopener");
  estado.textContent = "Listo: abrimos WhatsApp en una pestaña nueva con tu consulta. Solo falta tocar Enviar.";
});

// ===== Galerías de fotos =====
const GALERIAS = {
  2: [
    ["depto-2-2.jpg", "Dormitorio con cama matrimonial"],
    ["depto-2-1.jpg", "Ambiente con cocina"],
    ["depto-2-3.jpg", "Baño"],
  ],
  4: [
    ["depto-4-4.jpg", "Dormitorio con cucheta y cama"],
    ["depto-4-1.jpg", "Cocina comedor"],
    ["depto-4-2.jpg", "Cocina comedor"],
    ["depto-4-5.jpg", "Comedor"],
    ["depto-4-6.jpg", "Dormitorio"],
    ["depto-4-3.jpg", "Baño"],
  ],
  6: [
    ["depto-6-8.jpg", "Entrepiso: cama matrimonial y cama de una plaza"],
    ["depto-6-2.jpg", "Dormitorio en planta baja"],
    ["depto-6-3.jpg", "Comedor con entrepiso"],
    ["depto-6-4.jpg", "Cocina comedor"],
    ["depto-6-5.jpg", "Escalera al entrepiso"],
    ["depto-6-7.jpg", "Entrepiso"],
    ["depto-6-1.jpg", "Ingreso"],
    ["depto-6-6.jpg", "Baño"],
  ],
};

const lb = document.getElementById("lightbox");
const lbImg = document.getElementById("lb-img");
const lbCap = document.getElementById("lb-cap");
let actual = { n: null, fotos: [] }, idx = 0, ultimoFoco = null, toqueX = null;

const mostrar = (i) => {
  const fotos = actual.fotos;
  idx = (i + fotos.length) % fotos.length;
  const [archivo, texto] = fotos[idx];
  lbImg.src = `/img/${archivo}`;
  lbImg.alt = `${texto} · Departamento para ${actual.n} personas`;
  lbCap.textContent = `Depto. para ${actual.n} · ${texto} (${idx + 1}/${fotos.length})`;
  // precargar la siguiente
  new Image().src = `/img/${fotos[(idx + 1) % fotos.length][0]}`;
};

const fondo = () => document.querySelectorAll("body > :not(#lightbox):not(script)");

const abrir = (n, i = 0) => {
  actual = { n, fotos: GALERIAS[n] };
  ultimoFoco = document.activeElement;
  fondo().forEach((el) => (el.inert = true));
  lb.hidden = false;
  document.body.style.overflow = "hidden";
  mostrar(i);
  lb.querySelector(".lb-next").focus();
};

const cerrar = () => {
  lb.hidden = true;
  fondo().forEach((el) => (el.inert = false));
  document.body.style.overflow = "";
  ultimoFoco?.focus();
};

// ===== Tarjetas: dar vuelta, seleccionar y galería en el dorso =====
const tarjetas = document.querySelectorAll(".card[data-depto]");

const voltear = (card, mostrarDorso) => {
  tarjetas.forEach((c) => {
    const activa = c === card && mostrarDorso;
    c.classList.toggle("volteada", activa);
    c.classList.toggle("seleccionada", activa);
    c.querySelector(".card-back").inert = !activa;
    c.querySelector(".card-front").inert = activa;
    c.querySelector(".js-ver-fotos").setAttribute("aria-expanded", activa);
  });
  if (mostrarDorso) card.querySelector(".thumbs button")?.focus({ preventScroll: true });
};

tarjetas.forEach((card) => {
  const n = card.dataset.depto;
  const thumbs = card.querySelector(".thumbs");
  const total = GALERIAS[n].length;
  GALERIAS[n].forEach(([archivo, texto], i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Ampliar foto ${i + 1} de ${total}: ${texto}`);
    b.innerHTML = `<img src="/img/${archivo}" alt="${texto} del departamento para ${n} personas en Santa Clara del Mar" loading="lazy">`;
    b.addEventListener("click", () => abrir(n, i));
    li.appendChild(b);
    thumbs.appendChild(li);
  });

  const frente = card.querySelector(".card-front");
  const verFotos = card.querySelector(".js-ver-fotos");
  // El control accesible es el botón de la foto; con el mouse también se puede tocar cualquier parte del frente
  frente.addEventListener("click", (e) => {
    if (e.target.closest("a")) return; // el botón Consultar no da vuelta la tarjeta
    voltear(card, true);
  });
  card.querySelector(".btn-volver").addEventListener("click", () => {
    voltear(card, false);
    verFotos.focus({ preventScroll: true });
  });
});
voltear(null, false);

// ===== Página de cada departamento: galería grande =====
document.querySelectorAll(".galeria[data-depto]").forEach((galeria) =>
  galeria.querySelectorAll("[data-foto]").forEach((b) =>
    b.addEventListener("click", () => abrir(galeria.dataset.depto, Number(b.dataset.foto)))
  )
);
lb.querySelector(".lb-close").addEventListener("click", cerrar);
lb.querySelector(".lb-prev").addEventListener("click", () => mostrar(idx - 1));
lb.querySelector(".lb-next").addEventListener("click", () => mostrar(idx + 1));
lb.addEventListener("click", (e) => { if (e.target === lb) cerrar(); });
document.addEventListener("keydown", (e) => {
  if (lb.hidden) return;
  if (e.key === "Escape") cerrar();
  if (e.key === "Tab") {
    // mantener el foco dentro del modal
    const focos = [...lb.querySelectorAll("button")];
    const i = focos.indexOf(document.activeElement);
    e.preventDefault();
    focos[(i + (e.shiftKey ? -1 : 1) + focos.length) % focos.length].focus();
  }
  if (e.key === "ArrowLeft") mostrar(idx - 1);
  if (e.key === "ArrowRight") mostrar(idx + 1);
});
// Deslizar con el dedo en el celular
lb.addEventListener("touchstart", (e) => (toqueX = e.touches[0].clientX), { passive: true });
lb.addEventListener("touchend", (e) => {
  if (toqueX === null) return;
  const dx = e.changedTouches[0].clientX - toqueX;
  if (Math.abs(dx) > 40) mostrar(idx + (dx < 0 ? 1 : -1));
  toqueX = null;
});
