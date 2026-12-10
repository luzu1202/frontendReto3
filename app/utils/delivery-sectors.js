export function deliverySectors(zones) {
  return (zones ?? [])
    .filter((zone) => zone.activa === true)
    .flatMap((zone) =>
      String(zone.sectores ?? '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean)
        .map((name) => ({
          name,
          zoneId: zone.zona_id,
          zoneName: zone.nombre,
          cost: zone.costo_envio,
          key: zone.zona_id + ':' + name,
        })),
    );
}
