-- Consultar únicamente desde una conexión de lectura ya autorizada.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

WITH pending AS (
 SELECT p.pedido_id,e.codigo FROM pedido p JOIN estado_pedido e USING(estado_id) WHERE e.codigo IN ('PENDIENTE','CONFIRMADO')
), lines AS (
 SELECT d.* FROM pedidodetalle d JOIN pending USING(pedido_id)
), components AS (
 SELECT d.pedido_id,d.producto_id,d.cantidad::numeric qty FROM lines d JOIN producto p USING(producto_id) WHERE p.tipo='SIMPLE'
 UNION ALL SELECT d.pedido_id,c.producto_id,d.cantidad::numeric*c.cantidad FROM lines d JOIN combo_componente c ON c.combo_id=d.producto_id
), demand AS (
 SELECT c.pedido_id,rd.insumo_id,c.qty*rd.cantidad/(1-rd.merma_pct/100)/r.rendimiento qty FROM components c JOIN producto p USING(producto_id) JOIN receta r ON r.producto_id=c.producto_id AND r.activa JOIN receta_detalle rd USING(receta_id) WHERE NOT p.almacenable
 UNION ALL SELECT d.pedido_id,rd.insumo_id,d.cantidad*rd.cantidad/(1-rd.merma_pct/100)/r.rendimiento FROM lines d JOIN pedidodetalle_modificador m USING(pedidodetalle_id) JOIN receta r ON r.opcion_id=m.opcion_id AND r.activa JOIN receta_detalle rd USING(receta_id)
), lot AS (
 SELECT l.insumo_id,count(*) lotes,sum(l.cantidad_actual) total,
 sum(l.cantidad_actual) FILTER(WHERE NOT l.bloqueado AND l.fecha_ingreso<=CURRENT_DATE AND l.fecha_caducidad>=CURRENT_DATE) vigente_bruto,
 sum(l.reservado) FILTER(WHERE NOT l.bloqueado AND l.fecha_ingreso<=CURRENT_DATE AND l.fecha_caducidad>=CURRENT_DATE) reserva_vigente,
 sum(l.cantidad_actual-l.reservado) FILTER(WHERE NOT l.bloqueado AND l.fecha_ingreso<=CURRENT_DATE AND l.fecha_caducidad>=CURRENT_DATE) elegible,
 count(*) FILTER (WHERE l.fecha_caducidad<CURRENT_DATE) vencidos
 FROM lote_insumo l WHERE l.bodega_id=1 GROUP BY 1
)
SELECT i.nombre,i.activo,u.codigo unidad,s.cantidad registrado,coalesce(l.lotes,0) lotes,coalesce(l.vencidos,0) vencidos,coalesce(l.total,0) total_lotes,coalesce(l.vigente_bruto,0) vigente_bruto,coalesce(l.reserva_vigente,0) reservado,coalesce(l.elegible,0) elegible,
coalesce((SELECT sum(x.qty) FROM (SELECT round(sum(d.qty),3) qty FROM demand d WHERE d.insumo_id=i.insumo_id GROUP BY d.pedido_id) x),0) demanda_pendiente,
(SELECT count(DISTINCT pedido_id) FROM demand d WHERE d.insumo_id=i.insumo_id) pedidos,
CURRENT_DATE AS fecha
FROM insumo i JOIN unidad_medida u USING(unidad_id) LEFT JOIN lot l USING(insumo_id) LEFT JOIN stock_insumo s ON s.insumo_id=i.insumo_id AND s.bodega_id=1 WHERE i.nombre IN ('Pan de hamburguesa artesanal','Lechuga','Tomate','Papa pelada') ORDER BY i.nombre;

-- Revisar si una reserva activa refiere exactamente a un pedido pendiente.
SELECT i.nombre, count(*) AS reservas_activas,
       sum(r.cantidad) AS cantidad_reservada,
       coalesce(sum(r.cantidad) FILTER (WHERE e.codigo IN ('PENDIENTE', 'CONFIRMADO')), 0) AS reserva_con_referencia_a_pedido_pendiente
FROM reserva_lote r
JOIN lote_insumo l USING (lote_id)
JOIN insumo i USING (insumo_id)
LEFT JOIN pedido p ON p.numero_pedido = r.referencia
LEFT JOIN estado_pedido e ON e.estado_id = p.estado_id
WHERE r.estado = 'ACTIVA' AND l.bodega_id = 1
  AND i.nombre IN ('Pan de hamburguesa artesanal', 'Lechuga', 'Tomate', 'Papa pelada')
GROUP BY i.nombre ORDER BY i.nombre;

SELECT p.nombre AS producto, o.nombre AS modificador, i.nombre AS insumo,
       u.codigo AS unidad_base, r.rendimiento, rd.cantidad, rd.merma_pct,
       round(rd.cantidad / NULLIF(1-rd.merma_pct/100, 0) / NULLIF(r.rendimiento, 0), 3) AS consumo_por_porcion
FROM receta r JOIN receta_detalle rd USING (receta_id)
JOIN insumo i USING (insumo_id) JOIN unidad_medida u USING (unidad_id)
LEFT JOIN producto p ON p.producto_id = r.producto_id
LEFT JOIN opcion_modificador o ON o.opcion_id = r.opcion_id
WHERE r.activa
  AND i.nombre IN ('Pan de hamburguesa artesanal', 'Lechuga', 'Tomate', 'Papa pelada')
ORDER BY p.nombre, o.nombre, i.nombre;

COMMIT;
