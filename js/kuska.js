/* ==========================================================
   kuska.js
   Funciones de la página que tienda.js no hace:
   1. Total del carrito en el encabezado.
   2. Compatibilidad en tienda.html (tienda.js solo la pinta en el carrito).
   3. Menú del celular.
   4. Filtros y búsqueda de la tienda.
   5. Encabezado fijo, aparición al hacer scroll y cifras animadas.
   ========================================================== */

document.documentElement.classList.add("con-js");

// Lee el carrito que guarda tienda.js
function leerCarrito() {
  return JSON.parse(localStorage.getItem("tienda_carrito") || "[]");
}

// 1. Total en el encabezado
function mostrarTotal() {
  var total = 0;
  leerCarrito().forEach(function (p) {
    total = total + p.precio * p.cantidad;
  });
  document.querySelectorAll(".total-encabezado").forEach(function (el) {
    el.textContent = "S/ " + total.toFixed(2);
  });
}

// 2. Compatibilidad fuera del carrito
function mostrarCompatibilidad() {
  var caja = document.querySelector("#compatibilidad");
  if (!caja || document.querySelector("#carrito-lista")) return;

  var carrito = leerCarrito();
  var buscar = function (cat) {
    return carrito.filter(function (p) { return p.categoria === cat; })[0];
  };
  var cpu = buscar("procesador"), placa = buscar("placa"), ram = buscar("ram");
  var html = "";

  if (cpu && placa) {
    html += cpu.socket === placa.socket
      ? '<p class="ok">Compatible: el procesador y la placa usan ' + cpu.socket + ".</p>"
      : '<p class="mal">No compatible: el procesador usa ' + cpu.socket + " y la placa usa " + placa.socket + ".</p>";
  }
  if (ram && placa) {
    html += ram.ram === placa.ram
      ? '<p class="ok">Compatible: la memoria y la placa usan ' + ram.ram + ".</p>"
      : '<p class="mal">No compatible: la memoria es ' + ram.ram + " y la placa admite " + placa.ram + ".</p>";
  }
  if (html === "") {
    html = "<p>Todavía no hay procesador, placa y memoria en tu carrito.</p>";
  }
  caja.innerHTML = html;
}

// 3. Menú del celular
function prepararMenu() {
  var boton = document.querySelector(".boton-menu");
  var menu = document.querySelector(".menu");
  if (!boton || !menu) return;
  var icono = boton.querySelector("img");

  function cambiar(abierto) {
    menu.classList.toggle("abierto", abierto);
    document.body.classList.toggle("menu-abierto", abierto);
    boton.setAttribute("aria-expanded", abierto);
    icono.src = abierto ? "img/iconos/cerrar.svg" : "img/iconos/menu.svg";
  }

  boton.addEventListener("click", function () {
    cambiar(!menu.classList.contains("abierto"));
  });
  // Al elegir un enlace se cierra el menú
  menu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () { cambiar(false); });
  });
}

// 4. Filtros y búsqueda de la tienda
function prepararFiltros() {
  var botones = document.querySelectorAll(".filtro");
  var resultado = document.querySelector("#resultado");
  if (!botones.length) return;
  var grupos = document.querySelectorAll(".grupo");

  function contar(texto) {
    var n = document.querySelectorAll(".grupo:not(.oculto) .producto:not(.oculto)").length;
    resultado.textContent = texto + n + (n === 1 ? " producto" : " productos");
  }

  botones.forEach(function (b) {
    b.addEventListener("click", function () {
      botones.forEach(function (x) { x.classList.remove("activo"); });
      b.classList.add("activo");
      document.querySelectorAll(".producto").forEach(function (p) { p.classList.remove("oculto"); });
      grupos.forEach(function (g) {
        g.classList.toggle("oculto", b.dataset.filtro !== "todos" && g.dataset.grupo !== b.dataset.filtro);
      });
      contar("Mostrando ");
    });
  });

  // Búsqueda desde el encabezado: tienda.html?q=texto
  var q = new URLSearchParams(location.search).get("q");
  if (q) {
    q = q.trim().toLowerCase();
    document.querySelectorAll("input[name='q']").forEach(function (campo) { campo.value = q; });
    document.querySelectorAll(".producto").forEach(function (p) {
      var texto = (p.dataset.nombre + " " + p.dataset.categoria + " " + p.textContent).toLowerCase();
      p.classList.toggle("oculto", texto.indexOf(q) === -1);
    });
    grupos.forEach(function (g) {
      g.classList.toggle("oculto", !g.querySelector(".producto:not(.oculto)"));
    });
    contar("Resultados para “" + q + "”: ");
  } else {
    contar("Mostrando ");
  }
}

// 5a. Encabezado con borde al bajar
function prepararEncabezado() {
  var enc = document.querySelector(".encabezado");
  if (!enc) return;
  var revisar = function () { enc.classList.toggle("fijo", window.scrollY > 120); };
  window.addEventListener("scroll", revisar, { passive: true });
  revisar();
}

// 5b. Aparecer al hacer scroll (por grupos, uno tras otro)
function prepararAparecer() {
  var elementos = document.querySelectorAll(".titulo-seccion, .perfil, .categorias li, .producto, .preguntas, .cita, .caja, .cifras li, .contactos li, .grupo-titulo, .texto-largo, .historia > div:first-child, .llamada .contenedor > div, .mapa");
  if (!("IntersectionObserver" in window)) return;

  elementos.forEach(function (el) { el.classList.add("aparecer"); });
  var observador = new IntersectionObserver(function (entradas) {
    var demora = 0;
    entradas.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.style.transitionDelay = demora + "s";
      demora = Math.min(demora + 0.08, 0.4);
      e.target.classList.add("visible");
      observador.unobserve(e.target);
      // quitar la demora para que el hover responda rápido
      setTimeout(function () { e.target.style.transitionDelay = ""; }, 1200);
    });
  }, { threshold: 0.12 });
  elementos.forEach(function (el) { observador.observe(el); });
}

// 5c. Cifras que cuentan desde cero (nosotros.html)
function prepararCifras() {
  var cifras = document.querySelectorAll(".cifras strong");
  if (!cifras.length || !("IntersectionObserver" in window)) return;

  var observador = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (!e.isIntersecting) return;
      observador.unobserve(e.target);
      var el = e.target;
      var texto = el.textContent;
      var numero = parseInt(texto, 10);
      var resto = texto.replace(String(numero), "");
      var desde = numero > 1000 ? numero - 40 : 0;
      var inicio = null;
      function paso(t) {
        if (!inicio) inicio = t;
        var avance = Math.min((t - inicio) / 1200, 1);
        var suave = 1 - Math.pow(1 - avance, 3);
        el.textContent = Math.round(desde + (numero - desde) * suave) + resto;
        if (avance < 1) requestAnimationFrame(paso);
      }
      requestAnimationFrame(paso);
    });
  }, { threshold: 0.6 });
  cifras.forEach(function (c) { observador.observe(c); });
}

// Al cargar la página
document.addEventListener("DOMContentLoaded", function () {
  mostrarTotal();
  mostrarCompatibilidad();
  prepararMenu();
  prepararFiltros();
  prepararEncabezado();
  prepararAparecer();
  prepararCifras();
});

// Después de cada clic o envío (se espera a que tienda.js guarde)
document.addEventListener("click", function () {
  setTimeout(function () { mostrarTotal(); mostrarCompatibilidad(); }, 0);
});
document.addEventListener("submit", function () {
  setTimeout(mostrarTotal, 0);
});
// Si el carrito cambia en otra pestaña
window.addEventListener("storage", function () {
  mostrarTotal();
  mostrarCompatibilidad();
});
