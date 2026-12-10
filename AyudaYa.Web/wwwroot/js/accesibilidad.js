// Panel de accesibilidad: colores, tamaño y tipo de letra, espaciados y ayudas de lectura.
// Se carga en el <head> sin defer: aplica lo guardado antes de pintar (sin parpadeo).
// Las preferencias quedan en este navegador (localStorage); no se envían al servidor.
(function () {
    "use strict";

    const CLAVE = "ayudaya.accesibilidad";
    const raiz = document.documentElement;

    const PREDETERMINADO = Object.freeze({
        tema: "predeterminado",
        fondo: null,
        texto: null,
        tamano: 100,
        letra: "predeterminada",
        letras: 0,
        palabras: 0,
        interlineado: 1.6,
        enlaces: false,
        ancho: false,
        izquierda: false,
        sinMovimiento: false
    });

    const TEMAS = ["predeterminado", "oscuro", "alto-contraste", "crema"];
    const LETRAS = ["predeterminada", "serif", "sans", "lectura"];
    const HEX = /^#[0-9a-f]{6}$/i;

    const acotar = (valor, min, max, base) => {
        const n = Number(valor);
        return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : base;
    };

    // Lo guardado se valida siempre: localStorage lo puede editar cualquiera.
    function normalizar(p) {
        p = p && typeof p === "object" ? p : {};
        return {
            tema: TEMAS.includes(p.tema) ? p.tema : PREDETERMINADO.tema,
            fondo: HEX.test(p.fondo) ? p.fondo : null,
            texto: HEX.test(p.texto) ? p.texto : null,
            tamano: Math.round(acotar(p.tamano, 90, 200, 100) / 10) * 10,
            letra: LETRAS.includes(p.letra) ? p.letra : PREDETERMINADO.letra,
            letras: acotar(p.letras, 0, 0.2, 0),
            palabras: acotar(p.palabras, 0, 0.4, 0),
            interlineado: acotar(p.interlineado, 1.6, 2.6, 1.6),
            enlaces: p.enlaces === true,
            ancho: p.ancho === true,
            izquierda: p.izquierda === true,
            sinMovimiento: p.sinMovimiento === true
        };
    }

    function leer() {
        try { return normalizar(JSON.parse(localStorage.getItem(CLAVE))); }
        catch (_) { return normalizar(null); }
    }

    function guardar(p) {
        try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (_) { /* modo privado: se aplica igual */ }
    }

    function marcar(nombre, activo) {
        if (activo) raiz.setAttribute(nombre, "");
        else raiz.removeAttribute(nombre);
    }

    function variable(nombre, valor) {
        if (valor === null) raiz.style.removeProperty(nombre);
        else raiz.style.setProperty(nombre, valor);
    }

    function aplicar(p) {
        if (p.tema === "predeterminado") raiz.removeAttribute("data-tema");
        else raiz.setAttribute("data-tema", p.tema);

        // Los colores propios tienen prioridad sobre el tema.
        variable("--fondo", p.fondo);
        variable("--superficie", p.fondo);
        variable("--texto", p.texto);
        variable("--texto-suave", p.texto);
        marcar("data-a11y-colores", p.fondo !== null || p.texto !== null);

        raiz.style.fontSize = p.tamano === 100 ? "" : p.tamano + "%";
        marcar("data-a11y-letra-grande", p.tamano >= 150);

        if (p.letra === "predeterminada") raiz.removeAttribute("data-a11y-letra");
        else raiz.setAttribute("data-a11y-letra", p.letra);

        variable("--a11y-letras", p.letras > 0 ? p.letras + "em" : null);
        variable("--a11y-palabras", p.palabras > 0 ? p.palabras + "em" : null);
        marcar("data-a11y-espaciado", p.letras > 0 || p.palabras > 0);

        variable("--a11y-interlineado", p.interlineado > 1.6 ? String(p.interlineado) : null);
        marcar("data-a11y-interlineado", p.interlineado > 1.6);

        marcar("data-a11y-enlaces", p.enlaces);
        marcar("data-a11y-ancho", p.ancho);
        marcar("data-a11y-izquierda", p.izquierda);
        marcar("data-a11y-sin-movimiento", p.sinMovimiento);
    }

    let prefs = leer();
    aplicar(prefs);

    // --- Contraste (WCAG): para avisar si los colores propios cuestan de leer ---

    function luminancia(hex) {
        const c = [1, 3, 5].map((i) => parseInt(hex.substr(i, 2), 16) / 255)
            .map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }

    function contraste(a, b) {
        const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
        return (claro + 0.05) / (oscuro + 0.05);
    }

    function colorActual(nombre) {
        const v = getComputedStyle(raiz).getPropertyValue(nombre).trim();
        if (HEX.test(v)) return v.toLowerCase();
        if (/^#[0-9a-f]{3}$/i.test(v)) return ("#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]).toLowerCase();
        return null;
    }

    // --- Panel ---

    document.addEventListener("DOMContentLoaded", () => {
        const boton = document.getElementById("abrir-accesibilidad");
        const panel = document.getElementById("panel-accesibilidad");
        if (!boton || !panel || typeof panel.showModal !== "function") return;

        const $ = (id) => document.getElementById(id);
        const campos = {
            fondo: $("a11y-fondo"), texto: $("a11y-texto"), tamano: $("a11y-tamano"),
            letras: $("a11y-letras"), palabras: $("a11y-palabras"), interlineado: $("a11y-interlineado"),
            enlaces: $("a11y-enlaces"), ancho: $("a11y-ancho"), izquierda: $("a11y-izquierda"),
            sinMovimiento: $("a11y-sin-movimiento")
        };
        const anuncio = $("a11y-anuncio");
        const numero = (n, decimales) => n.toLocaleString("es-AR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

        function anunciar(texto) {
            anuncio.textContent = "";
            window.setTimeout(() => { anuncio.textContent = texto; }, 50);
        }

        // Refleja las preferencias en los controles del panel.
        function mostrar() {
            panel.querySelectorAll('input[name="a11y-tema"]').forEach((r) => { r.checked = r.value === prefs.tema; });
            panel.querySelectorAll('input[name="a11y-letra"]').forEach((r) => { r.checked = r.value === prefs.letra; });

            const fondo = colorActual("--fondo") || "#ffffff";
            const texto = colorActual("--texto") || "#000000";
            campos.fondo.value = fondo;
            campos.texto.value = texto;
            const ratio = contraste(fondo, texto);
            $("a11y-contraste").textContent = "Contraste: " + numero(ratio, 1) + " a 1. " +
                (ratio >= 4.5 ? "Se lee bien." : "Puede costar leerlo: se recomienda al menos 4,5 a 1.");

            campos.tamano.value = prefs.tamano;
            $("a11y-tamano-valor").textContent = prefs.tamano + " %";
            campos.letras.value = prefs.letras;
            $("a11y-letras-valor").textContent = prefs.letras > 0 ? "+" + numero(prefs.letras, 2) : "Normal";
            campos.palabras.value = prefs.palabras;
            $("a11y-palabras-valor").textContent = prefs.palabras > 0 ? "+" + numero(prefs.palabras, 2) : "Normal";
            campos.interlineado.value = prefs.interlineado;
            $("a11y-interlineado-valor").textContent = numero(prefs.interlineado, 1);

            campos.enlaces.checked = prefs.enlaces;
            campos.ancho.checked = prefs.ancho;
            campos.izquierda.checked = prefs.izquierda;
            campos.sinMovimiento.checked = prefs.sinMovimiento;
        }

        // Fundido corto al cambiar colores (el CSS lo ignora si se pidió menos movimiento).
        let finTransicion = 0;
        function fundirColores() {
            if (prefs.sinMovimiento) return;
            raiz.classList.add("a11y-transicion");
            window.clearTimeout(finTransicion);
            finTransicion = window.setTimeout(() => raiz.classList.remove("a11y-transicion"), 350);
        }

        function cambiar(parcial) {
            if ("tema" in parcial || "fondo" in parcial || "texto" in parcial) fundirColores();
            prefs = normalizar(Object.assign({}, prefs, parcial));
            aplicar(prefs);
            guardar(prefs);
            mostrar();
        }

        panel.addEventListener("change", (e) => {
            const t = e.target;
            if (t.name === "a11y-tema") cambiar({ tema: t.value });
            else if (t.name === "a11y-letra") cambiar({ letra: t.value });
            else if (t === campos.enlaces || t === campos.ancho || t === campos.izquierda || t === campos.sinMovimiento) {
                const clave = Object.keys(campos).find((k) => campos[k] === t);
                cambiar({ [clave]: t.checked });
            }
        });

        // Los rangos y los colores se aplican mientras se mueven.
        panel.addEventListener("input", (e) => {
            const t = e.target;
            if (t === campos.fondo) cambiar({ fondo: t.value });
            else if (t === campos.texto) cambiar({ texto: t.value });
            else if (t === campos.tamano) cambiar({ tamano: t.value });
            else if (t === campos.letras) cambiar({ letras: t.value });
            else if (t === campos.palabras) cambiar({ palabras: t.value });
            else if (t === campos.interlineado) cambiar({ interlineado: t.value });
        });

        panel.addEventListener("click", (e) => {
            // Clic en el fondo oscuro (fuera del panel): cerrar.
            if (e.target === panel) { panel.close(); return; }

            const paso = e.target.closest("[data-a11y-paso]");
            if (paso) {
                cambiar({ tamano: prefs.tamano + Number(paso.dataset.delta) });
                return;
            }

            const reiniciar = e.target.closest("[data-a11y-reiniciar]");
            if (reiniciar) {
                if (reiniciar.dataset.a11yReiniciar === "colores") {
                    cambiar({ fondo: null, texto: null });
                    anunciar("Se quitaron los colores propios.");
                } else {
                    cambiar(PREDETERMINADO);
                    anunciar("Se restablecieron todos los ajustes.");
                }
                return;
            }

            if (e.target.closest("[data-cerrar-accesibilidad]")) panel.close();
        });

        boton.hidden = false;
        boton.addEventListener("click", () => {
            mostrar();
            panel.showModal();
        });

        // Al cerrar, el foco vuelve al botón que abrió el panel.
        panel.addEventListener("close", () => boton.focus());
    });
})();
