/* ==========================================================================
   tienda.js · Kit de apoyo EPT 5.° · Tienda de computadoras
   Hace funcionar: carrito, stock, registro/inicio de sesión, pago simulado,
   compatibilidad (opcional) y registro local de consultas.

   IMPORTANTE (para entender qué hace):
   - La página está en GitHub Pages, que NO tiene base de datos.
   - Los datos se guardan en el navegador de cada visitante con localStorage:
     solo existen en esa computadora. Es una DEMOSTRACIÓN, no una tienda real.
   - Nunca uses claves reales ni números de tarjeta reales.
   Cómo conectarlo: ver LEEME.txt y el documento "Especificaciones de la página".
   ========================================================================== */
(function () {
  "use strict";

  // ---------- Utilidades de almacenamiento ----------
  function leer(clave, valorPorDefecto) {
    try { var t = localStorage.getItem(clave); return t ? JSON.parse(t) : valorPorDefecto; }
    catch (e) { return valorPorDefecto; }
  }
  function guardar(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) {}
  }
  function soles(n) { return "S/ " + Number(n).toFixed(2); }
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function aviso(texto) {
    var a = $("#aviso");
    if (!a) { a = document.createElement("div"); a.id = "aviso"; a.setAttribute("role", "status");
      a.style.cssText = "position:fixed;bottom:20px;right:20px;background:#333;color:#fff;padding:12px 18px;border-radius:6px;z-index:9999";
      document.body.appendChild(a); }
    a.textContent = texto; a.style.display = "block";
    clearTimeout(aviso.t); aviso.t = setTimeout(function () { a.style.display = "none"; }, 2500);
  }

  // ---------- 1. CARRITO Y STOCK ----------
  function carrito() { return leer("tienda_carrito", []); }
  function vendidos() { return leer("tienda_vendidos", {}); }   // {id: unidades ya vendidas}
  function stockDisponible(id, stockInicial) { return Math.max(0, stockInicial - (vendidos()[id] || 0)); }

  function actualizarContador() {
    var total = carrito().reduce(function (s, p) { return s + p.cantidad; }, 0);
    $$(".carrito-contador").forEach(function (el) { el.textContent = total; });
  }

  function pintarStock() {   // muestra el stock restante en cada tarjeta (.stock)
    $$(".producto").forEach(function (art) {
      var id = art.dataset.id, ini = parseInt(art.dataset.stock, 10) || 0;
      var disp = stockDisponible(id, ini), el = art.querySelector(".stock");
      if (el) el.textContent = disp > 0 ? "Stock: " + disp + " unid." : "Agotado";
      var b = art.querySelector(".btn-agregar"); if (b) b.disabled = disp === 0;
    });
  }

  function agregar(art) {
    var id = art.dataset.id, ini = parseInt(art.dataset.stock, 10) || 0;
    var c = carrito(), item = c.filter(function (p) { return p.id === id; })[0];
    var enCarrito = item ? item.cantidad : 0;
    if (enCarrito + 1 > stockDisponible(id, ini)) { aviso("No hay más stock de este producto"); return; }
    if (item) { item.cantidad++; }
    else {
      var img = art.querySelector("img");
      c.push({ id: id, nombre: art.dataset.nombre, precio: parseFloat(art.dataset.precio), cantidad: 1,
               categoria: art.dataset.categoria || "", socket: art.dataset.socket || "", ram: art.dataset.ram || "",
               stock: ini, img: img ? img.getAttribute("src") : "" });
    }
    guardar("tienda_carrito", c); actualizarContador(); aviso("Agregado: " + art.dataset.nombre);
  }

  function pintarCarrito() {   // página carrito.html: #carrito-lista (tbody) y #carrito-total
    var cuerpo = $("#carrito-lista"); if (!cuerpo) return;
    var c = carrito(), total = 0; cuerpo.innerHTML = "";
    if (c.length === 0) { cuerpo.innerHTML = '<tr><td colspan="5">Tu carrito está vacío.</td></tr>'; }
    c.forEach(function (p, i) {
      var sub = p.precio * p.cantidad; total += sub;
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>" + p.nombre + "</td><td>" + soles(p.precio) + "</td>" +
        '<td><button data-accion="menos" data-i="' + i + '">−</button> ' + p.cantidad +
        ' <button data-accion="mas" data-i="' + i + '">+</button></td><td>' + soles(sub) + "</td>" +
        '<td><button data-accion="quitar" data-i="' + i + '">Quitar</button></td>';
      cuerpo.appendChild(tr);
    });
    var t = $("#carrito-total"); if (t) t.textContent = soles(total);
    pintarCompatibilidad();
  }

  function cambiarCantidad(i, accion) {
    var c = carrito(), p = c[i]; if (!p) return;
    if (accion === "mas") { if (p.cantidad + 1 > stockDisponible(p.id, p.stock)) { aviso("No hay más stock"); return; } p.cantidad++; }
    if (accion === "menos") { p.cantidad--; if (p.cantidad <= 0) c.splice(i, 1); }
    if (accion === "quitar") { c.splice(i, 1); }
    guardar("tienda_carrito", c); actualizarContador(); pintarCarrito();
  }

  // ---------- 2. COMPATIBILIDAD (OPCIONAL / BONIFICACIÓN) ----------
  // Usa data-categoria = procesador | placa | ram, data-socket (ej. AM4) y data-ram (ej. DDR4).
  function pintarCompatibilidad() {
    var caja = $("#compatibilidad"); if (!caja) return;
    var c = carrito(), msgs = [];
    function una(cat) { return c.filter(function (p) { return p.categoria === cat; })[0]; }
    var cpu = una("procesador"), placa = una("placa"), ram = una("ram");
    if (cpu && placa) msgs.push(cpu.socket === placa.socket
      ? ["ok", "✔ El procesador (" + cpu.socket + ") es compatible con la placa (" + placa.socket + ")."]
      : ["mal", "✖ Incompatible: el procesador usa " + cpu.socket + " y la placa usa " + placa.socket + "."]);
    if (ram && placa) msgs.push(ram.ram === placa.ram
      ? ["ok", "✔ La memoria (" + ram.ram + ") es compatible con la placa (" + placa.ram + ")."]
      : ["mal", "✖ Incompatible: la memoria es " + ram.ram + " y la placa admite " + placa.ram + "."]);
    if (msgs.length === 0) msgs.push(["", "Agrega procesador, placa madre y memoria para verificar la compatibilidad."]);
    caja.innerHTML = msgs.map(function (m) { return '<p class="' + m[0] + '">' + m[1] + "</p>"; }).join("");
  }

  // ---------- 3. SESIÓN (registro e inicio de sesión simulados) ----------
  function usuarios() { return leer("tienda_usuarios", []); }
  function sesion() { return leer("tienda_sesion", null); }
  function mostrarSesion() {
    var s = sesion();
    $$(".estado-sesion").forEach(function (el) { el.textContent = s ? "Hola, " + s.nombre : "Invitado"; });
    $$(".solo-con-sesion").forEach(function (el) { el.style.display = s ? "" : "none"; });
    $$(".solo-sin-sesion").forEach(function (el) { el.style.display = s ? "none" : ""; });
    if (document.body.hasAttribute("data-requiere-sesion") && !s) {
      sessionStorage.setItem("tienda_volver", location.pathname.split("/").pop());
      location.href = "login.html";
    }
  }
  function mensaje(sel, texto, ok) { var m = $(sel); if (m) { m.textContent = texto; m.className = ok ? "ok" : "mal"; } }

  function registrar(e) {
    e.preventDefault();
    var f = e.target, nombre = f.nombre.value.trim(), correo = f.correo.value.trim().toLowerCase(), clave = f.clave.value;
    if (clave.length < 6) { mensaje("#msg-registro", "La clave debe tener al menos 6 caracteres.", false); return; }
    var u = usuarios();
    if (u.some(function (x) { return x.correo === correo; })) { mensaje("#msg-registro", "Ese correo ya está registrado.", false); return; }
    u.push({ nombre: nombre, correo: correo, clave: clave, creado: new Date().toISOString() });
    guardar("tienda_usuarios", u); mensaje("#msg-registro", "Cuenta creada. Ya puedes iniciar sesión.", true); f.reset();
  }
  function ingresar(e) {
    e.preventDefault();
    var f = e.target, correo = f.correo.value.trim().toLowerCase(), clave = f.clave.value;
    var u = usuarios().filter(function (x) { return x.correo === correo && x.clave === clave; })[0];
    if (!u) { mensaje("#msg-login", "Correo o clave incorrectos.", false); return; }
    guardar("tienda_sesion", { nombre: u.nombre, correo: u.correo });
    var volver = sessionStorage.getItem("tienda_volver") || "index.html"; sessionStorage.removeItem("tienda_volver");
    location.href = volver;
  }
  function salir() { localStorage.removeItem("tienda_sesion"); location.href = "index.html"; }

  // ---------- 4. PAGO SIMULADO (Yape, Plin, Visa) ----------
  function luhn(num) {   // validación matemática de tarjeta (no consulta ningún banco)
    var s = 0, alt = false;
    for (var i = num.length - 1; i >= 0; i--) { var d = parseInt(num.charAt(i), 10); if (alt) { d *= 2; if (d > 9) d -= 9; } s += d; alt = !alt; }
    return num.length >= 13 && s % 10 === 0;
  }
  function paneles() {
    var m = ($("input[name='metodo']:checked") || {}).value;
    ["yape", "plin", "visa"].forEach(function (k) { var p = $("#panel-" + k); if (p) p.style.display = (m === k) ? "" : "none"; });
  }
  function pagar(e) {
    e.preventDefault();
    var c = carrito(); if (c.length === 0) { aviso("Tu carrito está vacío"); return; }
    var m = ($("input[name='metodo']:checked") || {}).value;
    if (!m) { mensaje("#msg-pago", "Elige un método de pago.", false); return; }
    var f = e.target;
    if (m === "visa") {
      var num = (f.tarjeta && f.tarjeta.value || "").replace(/\s+/g, "");
      if (!luhn(num)) { mensaje("#msg-pago", "Número de tarjeta inválido. Usa un número de PRUEBA, nunca uno real.", false); return; }
    } else {
      var cod = f.operacion && f.operacion.value.trim();
      if (!cod || cod.length < 6) { mensaje("#msg-pago", "Escribe el código de operación (mínimo 6 dígitos).", false); return; }
    }
    var total = c.reduce(function (s, p) { return s + p.precio * p.cantidad; }, 0);
    var pedidos = leer("tienda_pedidos", []), numero = "P-" + String(pedidos.length + 1).padStart(4, "0");
    var v = vendidos();
    c.forEach(function (p) { v[p.id] = (v[p.id] || 0) + p.cantidad; });
    pedidos.push({ numero: numero, cliente: (sesion() || {}).correo || "invitado", metodo: m, total: total,
                   items: c.map(function (p) { return { id: p.id, nombre: p.nombre, cantidad: p.cantidad, precio: p.precio }; }),
                   fecha: new Date().toLocaleString("es-PE") });   // NO se guarda ningún dato de tarjeta
    guardar("tienda_pedidos", pedidos); guardar("tienda_vendidos", v); guardar("tienda_carrito", []);
    actualizarContador();
    var conf = $("#confirmacion");
    if (conf) { conf.innerHTML = "<h2>¡Pedido confirmado!</h2><p>N.° de pedido: <strong>" + numero + "</strong></p><p>Método: " + m.toUpperCase() +
      " · Total: " + soles(total) + '</p><p><a href="index.html">Volver a la tienda</a></p>'; conf.style.display = "block"; }
    f.style.display = "none"; var t = $("#total-pago"); if (t) t.style.display = "none";
  }
  function pintarTotalPago() {
    var t = $("#total-pago"); if (!t) return;
    t.textContent = "Total a pagar: " + soles(carrito().reduce(function (s, p) { return s + p.precio * p.cantidad; }, 0));
  }

  // ---------- 5. CONSULTAS (formulario de contacto) ----------
  function consulta(e) {
    var f = e.target, lista = leer("tienda_consultas", []);
    lista.push({ nombre: f.nombre ? f.nombre.value : "", correo: f.correo ? f.correo.value : "",
                 mensaje: f.mensaje ? f.mensaje.value : "", fecha: new Date().toLocaleString("es-PE") });
    guardar("tienda_consultas", lista);
    var accion = f.getAttribute("action") || "";
    if (accion.indexOf("http") === 0) return;      // con Formspree: se envía también al correo
    e.preventDefault(); mensaje("#msg-consulta", "¡Gracias! Registramos tu consulta.", true); f.reset();
  }

  // ---------- Arranque ----------
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".btn-agregar"); if (b) { agregar(b.closest(".producto")); pintarStock(); return; }
    var a = e.target.closest("[data-accion]"); if (a) { cambiarCantidad(parseInt(a.dataset.i, 10), a.dataset.accion); return; }
    if (e.target.closest(".btn-salir")) { e.preventDefault(); salir(); }
  });
  document.addEventListener("DOMContentLoaded", function () {
    actualizarContador(); pintarStock(); pintarCarrito(); mostrarSesion(); pintarTotalPago(); paneles();
    var fr = $("#form-registro"); if (fr) fr.addEventListener("submit", registrar);
    var fl = $("#form-login"); if (fl) fl.addEventListener("submit", ingresar);
    var fp = $("#form-pago"); if (fp) fp.addEventListener("submit", pagar);
    var fc = $("#form-consulta"); if (fc) fc.addEventListener("submit", consulta);
    $$("input[name='metodo']").forEach(function (r) { r.addEventListener("change", paneles); });
  });
})();
