// Selector de ubicación con mapa. Mantiene sincronizados un marcador y los
// campos Latitud/Longitud, que siguen siendo editables a mano (accesibilidad
// y respaldo si el mapa no carga).
//   #selector-mapa   contenedor del mapa
//   #Latitud #Longitud   campos numéricos
//   #ZonaId          (opcional) select con data-lat / data-lon: centra el mapa en la zona
//   #usar-mi-ubicacion   (opcional) botón que usa la geolocalización del navegador
(function () {
    "use strict";

    const contenedor = document.getElementById("selector-mapa");
    const latitud = document.getElementById("Latitud");
    const longitud = document.getElementById("Longitud");
    if (!contenedor || !latitud || !longitud || !window.L) {
        if (contenedor) contenedor.hidden = true;
        return;
    }

    const zona = document.getElementById("ZonaId");
    const botonUbicacion = document.getElementById("usar-mi-ubicacion");
    // (opcional) #estado-ubicacion: región role="status" que el lector de pantalla
    // lee en voz alta. Así quien no ve el mapa se entera de lo que pasó.
    const estado = document.getElementById("estado-ubicacion");

    function anunciar(texto) {
        if (!estado) return;
        // Vaciar y escribir en otro ciclo para que se vuelva a leer un texto repetido.
        estado.textContent = "";
        window.setTimeout(() => { estado.textContent = texto; }, 50);
    }

    // Centro por defecto: el de la zona elegida; si todavía no hay zona, el de la primera
    // zona de la lista con coordenadas (así el mapa abre en la ciudad y no en todo el país).
    function centroDeZona() {
        if (!zona) return null;
        const opciones = [...zona.selectedOptions, ...zona.options];
        for (const o of opciones) {
            const lat = parseFloat(o.dataset.lat), lon = parseFloat(o.dataset.lon);
            if (Number.isFinite(lat) && Number.isFinite(lon)) return [lat, lon];
        }
        return null;
    }

    function valorActual() {
        const lat = parseFloat(latitud.value), lon = parseFloat(longitud.value);
        return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? [lat, lon] : null;
    }

    const inicial = valorActual() || centroDeZona();
    const mapa = L.map(contenedor, { scrollWheelZoom: false }).setView(inicial || [-38.4, -63.6], inicial ? 15 : 4);
    MapaAyudaYa.capaBase().addTo(mapa);

    let marcador = null;

    function colocar(lat, lon, centrar) {
        const punto = [lat, lon];
        if (!marcador) {
            marcador = L.marker(punto, { draggable: true, keyboard: true, title: "Tu ubicación", alt: "Tu ubicación" }).addTo(mapa);
            marcador.on("dragend", () => {
                const p = marcador.getLatLng();
                escribir(p.lat, p.lng);
                anunciar("Moviste el marcador. Ubicación marcada.");
            });
        } else {
            marcador.setLatLng(punto);
        }
        escribir(lat, lon);
        if (centrar) mapa.setView(punto, Math.max(mapa.getZoom(), 16));
    }

    function escribir(lat, lon) {
        latitud.value = lat.toFixed(6);
        longitud.value = lon.toFixed(6);
    }

    if (valorActual()) colocar(valorActual()[0], valorActual()[1], false);

    mapa.on("click", (e) => {
        colocar(e.latlng.lat, e.latlng.lng, false);
        anunciar("Ubicación marcada en el mapa.");
    });

    // Si se escriben las coordenadas a mano, el marcador las sigue.
    [latitud, longitud].forEach((campo) => campo.addEventListener("change", () => {
        const v = valorActual();
        if (v) { colocar(v[0], v[1], true); }
    }));

    // Al cambiar de zona y sin marcador puesto, el mapa se centra en la zona.
    if (zona) {
        zona.addEventListener("change", () => {
            const c = centroDeZona();
            if (c && !marcador) mapa.setView(c, 15);
        });
    }

    if (botonUbicacion && "geolocation" in navigator) {
        botonUbicacion.hidden = false;
        botonUbicacion.addEventListener("click", () => {
            botonUbicacion.disabled = true;
            anunciar("Buscando tu ubicación…");
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    botonUbicacion.disabled = false;
                    colocar(pos.coords.latitude, pos.coords.longitude, true);
                    anunciar("Listo, marcamos tu ubicación actual en el mapa.");
                },
                () => {
                    botonUbicacion.disabled = false;
                    // Sin alert(): el mensaje queda en la página y el lector de pantalla lo lee.
                    anunciar("No pudimos obtener tu ubicación. Podés marcarla en el mapa o seguir solo con la dirección.");
                },
                { enableHighAccuracy: true, timeout: 15000 }
            );
        });
    }
})();
