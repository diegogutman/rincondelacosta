// WhatsApp de contacto: código de país + 9 + área sin 0 + número sin 15.
const WHATSAPP = "5491167271080";

const waLink = (text) =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

document.getElementById("year").textContent = new Date().getFullYear();

// ===== Copiar el número de WhatsApp =====
document.querySelectorAll("[data-copiar]").forEach((btn) =>
  btn.addEventListener("click", async () => {
    const aviso = btn.nextElementSibling;
    try {
      await navigator.clipboard.writeText(btn.dataset.copiar);
      aviso.textContent = "¡Copiado!";
    } catch {
      // Sin acceso al portapapeles: seleccionar el número para copiarlo a mano
      getSelection().selectAllChildren(btn.previousElementSibling);
      aviso.textContent = "Seleccionado: copialo con Ctrl+C";
    }
    clearTimeout(btn._t);
    btn._t = setTimeout(() => (aviso.textContent = ""), 2500);
  })
);

// ===== Menú hamburguesa (celular) =====
const burger = document.querySelector(".burger");
const menu = document.getElementById("menu-principal");
if (burger && menu) {
  const abrirMenu = (abrir) => {
    menu.classList.toggle("abierto", abrir);
    burger.setAttribute("aria-expanded", String(abrir));
    burger.setAttribute("aria-label", abrir ? "Cerrar menú" : "Abrir menú");
  };
  burger.addEventListener("click", () => abrirMenu(!menu.classList.contains("abierto")));
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => abrirMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("abierto")) { abrirMenu(false); burger.focus(); }
  });
  document.addEventListener("click", (e) => {
    if (menu.classList.contains("abierto") && !e.target.closest(".nav")) abrirMenu(false);
  });
}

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

// "Consultar con mi mascota" marca la casilla del formulario
document.querySelectorAll("[data-mascota]").forEach((btn) =>
  btn.addEventListener("click", () => { if (form.mascota) form.mascota.checked = true; })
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

// ===== Guía de pesca y alojamiento: elegir qué consultar =====
const quiereAloja = form.elements.quiere_aloja; // solo existen en /pesca-y-alojamiento/
const quierePesca = form.elements.quiere_pesca;
const errQue = document.getElementById("err-que");
if (quiereAloja && quierePesca) {
  const bloques = () => {
    document.getElementById("bloque-aloja").hidden = !quiereAloja.checked;
    document.getElementById("bloque-pesca").hidden = !quierePesca.checked;
    if (quiereAloja.checked || quierePesca.checked) errQue.textContent = "";
  };
  [quiereAloja, quierePesca].forEach((c) => c.addEventListener("change", bloques));
  bloques();

  // Los pescadores arrancan igual a las personas del alojamiento (máximo 8), hasta que se cambien a mano
  let pescadoresTocado = false;
  const sincronizarPescadores = () => {
    if (!pescadoresTocado) form.pescadores.value = Math.min(Number(form.personas.value) || 1, 8);
  };
  form.pescadores.addEventListener("change", () => (pescadoresTocado = true));
  form.personas.addEventListener("change", sincronizarPescadores);
  form.capacidad.addEventListener("change", sincronizarPescadores);
  sincronizarPescadores();

  // El día de pesca, si hay estadía, dentro de las fechas elegidas
  form.dia_pesca.min = hoy;
  const rangoPesca = () => {
    form.dia_pesca.min = form.desde.value || hoy;
    form.dia_pesca.max = form.hasta.value || "";
  };
  form.desde.addEventListener("change", rangoPesca);
  form.hasta.addEventListener("change", rangoPesca);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const d = form.elements;
  estado.textContent = "";
  const conAloja = !quiereAloja || quiereAloja.checked;
  const conPesca = !!quierePesca?.checked;

  const fallar = (texto, foco) => {
    estado.textContent = texto;
    estado.classList.add("error");
    foco.focus();
  };
  if (quiereAloja && !conAloja && !conPesca) {
    errQue.textContent = "Elegí alojamiento, pesca o las dos cosas.";
    return fallar("Elegí qué querés consultar: alojamiento, pesca o las dos cosas.", quiereAloja);
  }

  // Validación accesible: marcar campos, anunciar y llevar el foco al primero con error
  const requeridos = conAloja ? [d.nombre, d.desde, d.hasta] : [d.nombre];
  if (!conAloja) [d.desde, d.hasta].forEach((el) => el.removeAttribute("aria-invalid"));
  requeridos.forEach((el) => el.setAttribute("aria-invalid", el.value.trim() ? "false" : "true"));
  const fechasOk = conAloja ? validarFechas() : true;
  const primero = requeridos.find((el) => !el.value.trim()) || (!fechasOk && d.hasta);
  if (primero) {
    return fallar(
      !fechasOk && primero === d.hasta
        ? "Revisá las fechas: la salida tiene que ser posterior a la llegada."
        : conAloja
          ? "Faltan completar campos obligatorios: nombre, llegada y salida."
          : "Falta completar tu nombre.",
      primero
    );
  }
  estado.classList.remove("error");

  const quien = `Hola! Soy ${d.nombre.value.trim()}.`;
  let msg;
  if (conAloja && conPesca) msg = `${quien} Quería consultar por alojamiento y por una excursión de pesca embarcada:\n\n🏠 Alojamiento\n`;
  else if (conPesca) msg = `${quien} Quería consultar por una excursión de pesca embarcada:\n`;
  else msg = `${quien} Quería consultar disponibilidad:\n`;

  if (conAloja) {
    msg +=
      `• Departamento para ${d.capacidad.value} personas\n` +
      `• Somos ${d.personas.value} ${d.personas.value === "1" ? "persona" : "personas"}\n` +
      `• Llegada: ${fmt(d.desde.value)}\n` +
      `• Salida: ${fmt(d.hasta.value)}`;
  }
  if (conPesca) {
    if (conAloja) msg += "\n\n🎣 Pesca embarcada\n";
    msg +=
      `• Pescadores: ${d.pescadores.value}\n` +
      `• Día preferido: ${d.dia_pesca.value ? fmt(d.dia_pesca.value) : "a coordinar"}\n` +
      `• Duración: ${d.duracion.value.toLowerCase()}`;
  }
  if (conAloja && d.mascota?.checked) msg += `\n• Viajamos con mascota 🐾`;
  if (d.telefono.value.trim()) msg += `\n\n• Teléfono: ${d.telefono.value.trim()}`;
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

// ---------- Paseo al mar: unas ojotas caminan las 10 cuadras mientras bajás ----------
(() => {
  const wa = document.getElementById("wa-float");
  // La guía de pesca y alojamiento va sin animaciones
  if (!wa || location.pathname.startsWith("/pesca-y-alojamiento")) return;
  // Huella de pie descalzo vista desde arriba, con los dedos hacia abajo (hacia el mar). El izquierdo es el derecho espejado.
  const ojota = (x, cls, espejo) =>
    `<g class="${cls}" transform="translate(${x} 0)"><g${espejo ? ' transform="translate(12 0) scale(-1 1)"' : ""}>` +
    `<path class="planta" d="M6 1C8.3 1 9 3 8.8 5.6C8.6 8.4 8.6 10.2 9.4 12.6C10.2 15.2 9.6 16.8 6.6 16.9C3.4 17 2.3 15.4 2.6 12.8C2.9 10.4 3.3 8.4 3.2 5.6C3.1 3 3.7 1 6 1Z"/>` +
    `<circle class="dedo" cx="3.9" cy="19.3" r="1.6"/><circle class="dedo" cx="6.2" cy="20" r="1.1"/>` +
    `<circle class="dedo" cx="7.9" cy="19.6" r="1"/><circle class="dedo" cx="9.2" cy="18.7" r=".9"/><circle class="dedo" cx="10.1" cy="17.5" r=".8"/></g></g>`;
  const paseo = document.createElement("div");
  paseo.className = "paseo";
  paseo.setAttribute("aria-hidden", "true");
  paseo.innerHTML =
    `<svg class="paseo-casa" viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>` +
    `<div class="paseo-camino">${"<i></i>".repeat(11)}</div>` +
    `<div class="paseo-pies"><svg viewBox="0 0 26 28">${ojota(0, "pie-i", true)}${ojota(13, "pie-d")}</svg><span class="paseo-cartel">Salís de casa</span></div>` +
    `<svg class="paseo-mar" viewBox="0 0 36 14"><path d="M0 7c3-4 6-4 9 0s6 4 9 0 6-4 9 0 6 4 9 0v7H0z"/></svg>`;
  document.body.appendChild(paseo);
  paseo.querySelectorAll(".paseo-camino i").forEach((t, i) => (t.style.top = i * 10 + "%"));

  const tip = document.createElement("span");
  tip.className = "wa-tip";
  tip.setAttribute("aria-hidden", "true");
  tip.textContent = "¡Llegaste a la playa! Consultá tu fecha";
  const gotas = document.createElement("span");
  gotas.className = "gotas";
  gotas.setAttribute("aria-hidden", "true");
  gotas.innerHTML = [-70, -40, -12, 15, 45, 75].map((a) => `<i style="--a:${a}deg"></i>`).join("");
  wa.append(tip, gotas);

  const pies = paseo.querySelector(".paseo-pies");
  const cartel = paseo.querySelector(".paseo-cartel");
  const camino = paseo.querySelector(".paseo-camino");
  let ticking = false, llego = false, ultimoPaso = 0, quieto;
  const draw = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    const largo = camino.offsetHeight - pies.offsetHeight;
    pies.style.transform = `translate(-50%, ${Math.max(0, p * largo)}px)`;
    if (Math.abs(scrollY - ultimoPaso) > 45) { pies.classList.toggle("paso"); ultimoPaso = scrollY; }
    const cuadra = Math.min(10, Math.round(p * 10));
    cartel.textContent = cuadra === 0 ? "Salís de casa" : cuadra === 10 ? "¡El mar!" : `Cuadra ${cuadra} de 10`;
    paseo.classList.add("andando");
    clearTimeout(quieto);
    quieto = setTimeout(() => paseo.classList.remove("andando"), 1200);
    const ahora = p >= 0.985;
    if (ahora !== llego) {
      llego = ahora;
      paseo.classList.toggle("llego", llego);
      wa.classList.toggle("mojado", llego);
    }
  };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(draw); } };
  addEventListener("scroll", req, { passive: true });
  addEventListener("resize", req);
  draw();
  paseo.classList.remove("andando");
})();
