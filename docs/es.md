# DAB Pumps

Bombas DAB (DAB Live, DConnect): estado, presión, caudal, potencia, alarmas

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **DAB Pumps** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo y la contraseña de su cuenta DAB DConnect o DAB Live, guarde y haga clic en **Probar la conexión**. Se recomienda una cuenta distinta invitada a su instalación: iniciar sesión en otro sitio con la misma cuenta puede desconectarla. La integración solo habla con la nube de DAB (no hay conexión local) y la contraseña solo se envía a DAB. El intervalo de actualización (de 60 s a 1 h, 5 min por defecto) fija la frecuencia de lectura de la nube.

## Uso

En **Descubrimiento**, inicie una búsqueda: cada bomba de su cuenta se ofrece como dispositivo. Si la bomba los notifica, expone: estado, presión (bar), caudal (m³/h), potencia (W), alarma (sí/no) y mensaje de alarma, y si la bomba está en línea. Todos los valores son de solo lectura. Los modelos de bomba nombran sus valores de forma distinta: la integración los encuentra por nombre y unidad, así que un valor que su modelo no notifica simplemente no se ofrece.

## Escenas y paneles

- **Disparadores**: _Alarma de bomba_ (nueva alarma o error, variables `pump` y `alarm`) y _Conexión de bomba modificada_ (en línea o sin conexión, variables `pump` y `status`). Ambos se filtran por bomba.
- **Acción**: _Actualizar las bombas_ lee la nube DAB ahora; sus salidas son `pumps` (bombas encontradas) y `alarms` (bombas en alarma).
- **Widget** _Bombas DAB_: mosaicos en vivo de presión, caudal y potencia de una bomba (se elige en los ajustes del widget), el estado de todas las bombas y un botón _Actualizar_.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-dab-pumps/issues).
