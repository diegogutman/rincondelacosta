// WhatsApp de contacto: código de país + 9 + área sin 0 + número sin 15.
const WHATSAPP = "5491167271080";

const waLink = (text) =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

document.getElementById("year").textContent = new Date().getFullYear();

document.getElementById("wa-float").href = waLink(
  "Hola! Quería consultar por los departamentos en Santa Clara del Mar."
);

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
  if (form.hasta.value && form.hasta.value <= form.desde.value) form.hasta.value = "";
});

const fmt = (iso) => iso.split("-").reverse().join("/");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const d = form.elements;
  let msg =
    `Hola! Soy ${d.nombre.value.trim()}. Quería consultar disponibilidad:\n` +
    `• Departamento para ${d.capacidad.value} personas\n` +
    `• Somos ${d.personas.value} ${d.personas.value === "1" ? "persona" : "personas"}\n` +
    `• Llegada: ${fmt(d.desde.value)}\n` +
    `• Salida: ${fmt(d.hasta.value)}`;
  if (d.telefono.value.trim()) msg += `\n• Teléfono: ${d.telefono.value.trim()}`;
  if (d.mensaje.value.trim()) msg += `\n\n${d.mensaje.value.trim()}`;
  window.open(waLink(msg), "_blank", "noopener");
});
