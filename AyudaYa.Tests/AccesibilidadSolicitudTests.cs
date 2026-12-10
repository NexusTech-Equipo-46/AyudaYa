using AyudaYa.Negocio;
using AyudaYa.Negocio.Servicios;

namespace AyudaYa.Tests;

/// <summary>
/// Accesibilidad al pedir ayuda: se puede crear una solicitud sin marcar el
/// mapa (solo con la dirección) y elegir que no te llamen.
/// </summary>
public class AccesibilidadSolicitudTests
{
    private static async Task<CrearSolicitudRequest> PedidoAsync(
        Escenario e, double? latitud, double? longitud, string preferencia)
    {
        var tipos = await e.TiposRecursoAsync();
        return new CrearSolicitudRequest(
            e.CiudadId, e.ZonaId, "normal", 2, null,
            "Calle Falsa 123", "011 5555-0123", latitud, longitud,
            [new RecursoSolicitadoRequest(tipos["agua"], 2)],
            preferencia);
    }

    [FactBaseDeDatos]
    public async Task Sin_punto_en_el_mapa_la_solicitud_se_crea_y_quien_atiende_ve_direccion_y_preferencia()
    {
        await using var e = new Escenario();
        await e.PrepararAsync();

        var solicitante = await e.CrearUsuarioAsync("Sofia");
        var voluntario = await e.CrearVoluntarioAsync("Pablo", e.ZonaId);
        var solicitudes = e.Servicio<SolicitudAppService>();

        var creada = await solicitudes.CrearAsync(
            solicitante, await PedidoAsync(e, null, null, ReglasNegocio.ContactoMensaje));
        Assert.True(creada.Exito, string.Join(" ", creada.Errores.Select(x => x.Mensaje)));

        var detalle = await e.DetalleAsync(solicitante, creada.SolicitudId!.Value);
        Assert.Null(detalle.Contacto!.Latitud);
        Assert.Equal(ReglasNegocio.ContactoMensaje, detalle.Contacto.PreferenciaContacto);

        var recurso = detalle.Recursos.Single();
        Assert.True((await solicitudes.AsignarAsync(voluntario, recurso.Id, voluntario, null)).Exito);

        // Sin coordenadas, quien atiende igual recibe la dirección (antes fallaba).
        var ubicacion = await solicitudes.ObtenerUbicacionExactaAsync(voluntario, detalle.Id);
        Assert.True(ubicacion.Exito);
        Assert.Equal("Calle Falsa 123", ubicacion.Ubicacion!.Direccion);
        Assert.Null(ubicacion.Ubicacion.Latitud);

        var asignaciones = e.Servicio<AsignacionAppService>();
        var asignacionId = (await asignaciones.ListarDeVoluntarioAsync(voluntario)).Single().Id;
        var asignacion = await asignaciones.ObtenerAsync(voluntario, asignacionId);
        Assert.Equal(ReglasNegocio.ContactoMensaje, asignacion.Dato!.Contacto!.PreferenciaContacto);
    }

    [FactBaseDeDatos]
    public async Task Coordenadas_a_medias_o_preferencia_desconocida_se_rechazan()
    {
        await using var e = new Escenario();
        await e.PrepararAsync();

        var solicitante = await e.CrearUsuarioAsync("Sofia");
        var solicitudes = e.Servicio<SolicitudAppService>();

        var aMedias = await solicitudes.CrearAsync(
            solicitante, await PedidoAsync(e, -34.45, null, ReglasNegocio.ContactoLlamada));
        Assert.Contains(aMedias.Errores, x => x.Codigo == "CoordenadasIncompletas");

        var preferencia = await solicitudes.CrearAsync(
            solicitante, await PedidoAsync(e, -34.45, -58.63, "paloma"));
        Assert.Contains(preferencia.Errores, x => x.Codigo == "PreferenciaContactoInvalida");
    }

    [Fact]
    public void La_preferencia_se_describe_en_texto()
    {
        Assert.Equal("Llamada", ReglasNegocio.DescribirPreferenciaContacto(ReglasNegocio.ContactoLlamada));
        Assert.Equal("Mensaje de texto (SMS)", ReglasNegocio.DescribirPreferenciaContacto(ReglasNegocio.ContactoMensaje));
        Assert.Equal("WhatsApp (mensaje)", ReglasNegocio.DescribirPreferenciaContacto(ReglasNegocio.ContactoWhatsapp));
    }
}
