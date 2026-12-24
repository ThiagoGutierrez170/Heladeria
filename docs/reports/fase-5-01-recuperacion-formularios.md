# B07 · Fase 5 · Recuperación de formularios

**24/12/2026 · Rama `refactor/frontend-architecture`, punto de recuperación `000507f` · Pendiente de revisión y commit.** Sin escrituras Git, cambios de dependencias o de ambientes, MongoDB ni producción. El servidor no cambió.

## Objetivo

Que crear, editar, recargar y finalizar una nota no pierdan lo escrito al cambiar de aplicación, actualizar, cerrar la pestaña o perder la conexión (RF-07, D12). El contrato vigente está en la [arquitectura](../architecture/arquitectura-objetivo.md#contrato-de-recuperación-vigente-b07).

## Cambios por incremento

| Incremento | Cambio |
|---|---|
| 0 · Lecturas | [`api/notas.js`](../../cliente/src/api/notas.js) sobre la instancia Axios existente, con las mismas URL. |
| 1 · Crear (piloto) | `CrearNota` guarda y recupera. Muestra el `error` del servidor en lugar del aviso genérico. |
| 2 · Editar | `EditarNota`, incluidas las correcciones de recargas. |
| 3 · Recarga | `RecargarCatalogo`. |
| 4 · Finalización | `FinalizarNota`. |
| Común | [`hooks/useBorrador.jsx`](../../cliente/src/hooks/useBorrador.jsx), [`utils/borradores.js`](../../cliente/src/utils/borradores.js) y [`utils/useOperacionNota.js`](../../cliente/src/utils/useOperacionNota.js). |

- **Envíos pendientes:** la clave pasó de `sessionStorage` a `localStorage`, con el cuerpo enviado. Afecta también a las demás operaciones confirmadas, como la corrección de finalizadas: reabrir ya no pierde la clave, y si la confirmada coincide con lo enviado se informa como éxito.
- **Lecturas de sesión:** no se reorganizaron; `useSesion` ya estaba separado y no necesitó cambios.
- **Lint:** se quitaron tres importaciones sin uso en los formularios intervenidos.
- **Fixture:** la prueba de rechazo al crear esperaba el aviso genérico; ahora espera el motivo del servidor.

## Verificaciones

| Control | Resultado |
|---|---|
| Cliente | 81/81 (56 previas y 25 nuevas) |
| Servidor | 204/204 |
| Diagnósticos (servidor 22, cliente 4) | 26/26. Los cuatro formularios conservan lo escrito tras remontar |
| Compilación | Correcta, con el aviso previo de paquete mayor de 500 kB |
| ESLint | 71 errores y 0 advertencias (línea base 74). Ninguno nuevo |
| `git diff --check`, incluidos archivos nuevos | Sin errores |

[`borradores-dom.test.js`](../../cliente/tests/characterization/borradores-dom.test.js) cubre T25–T32 en jsdom: recuperación, descarte, dos notas, envío incierto, cierre confirmado, dos cuentas, nota modificada o ausente, cuota, datos ilegibles, caducidad, pestañas y productos retirados.

### Navegador real

Edge sin interfaz, con la compilación y una API sintética en `127.0.0.1`. El guion fue temporal y no forma parte del repositorio.

- **Siete anchos (320 a 1280 px), cuatro formularios:** sin desplazamiento horizontal de la página y con los avisos dentro de la pantalla, igual que la versión `000507f`.
- **Actualizar, y cerrar y reabrir la pestaña:** los cuatro recuperan lo escrito.
- **Corte de conexión al enviar una recarga:** se conserva el valor, se avisa del envío incierto y no hay reenvío.
- **Escrituras durante el guardado:** cero.

## Criterios

| Criterio | Estado |
|---|---|
| C13 · T25–T32 | Cumplido en jsdom y Edge de escritorio; pendiente en teléfono |
| C02, C06, C07, C14 | Cubiertos por las regresiones existentes, sin cambios de contrato ni del servidor |
| C11 | Anchos y recorridos afectados comprobados; teclado, tacto y lector de pantalla pendientes |

## Limitaciones y riesgos

- **Sin teléfono real:** no se probó el regreso desde WhatsApp, el descarte de la pestaña por el sistema ni Safari.
- **Sin conexión al abrir:** la aplicación no puede verificar la sesión ni cargar la nota. El borrador se conserva y aparece al recuperar la conexión.
- **Mismo dispositivo:** otra cuenta no ve los borradores en la aplicación, pero quien acceda a las herramientas del navegador puede leer `localStorage`. No hay sincronización entre equipos y borrar los datos del navegador los elimina.
- **Pestañas:** la detección no es atómica; dos escrituras en el mismo instante podrían pisarse.
- **Caducidad:** lo vencido se borra al abrir cualquier formulario, no por reloj.
- **Envío sin confirmar:** el aviso permanece hasta que se confirme o el servidor rechace un reintento. Descartar el borrador no borra la clave.
- **Aviso al empezar a escribir:** aparece sobre el formulario y desplaza el contenido una vez.
- **Tablas angostas (previo):** en recarga a 320–360 px la columna de cantidad queda fuera de la vista y requiere desplazar la tabla. Corresponde a B11.
- **Reversión:** volver a `000507f`. La versión anterior ignora los borradores; un envío pendiente guardado por B07 no sería consultado.

## Deuda técnica

- Baja de usuario en `DetalleUsuario` apunta a una ruta inexistente (registrada en el [backlog](../roadmap/backlog-tecnico.md)).
- Estrategia de propiedades documentada en [estándares](../development/estandares.md#validación-de-propiedades-en-react); la decisión para React 19 sigue pendiente.
- El servidor no comprueba que el vendedor exista al crear una nota (heredado, informe 4.2). El cliente descarta un vendedor de borrador que ya no esté en la lista.

## Próximos pasos

- Revisión y commit.
- Prueba en teléfonos (B11) y arranque real del backend, ambos pendientes.
- B08 no se inició; B11 no se adelantó.
