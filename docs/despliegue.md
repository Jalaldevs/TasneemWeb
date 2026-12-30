# Cómo conectar tasneem.store

**[Tasneem.store](https://tasneem.store/) está publicado y verificado.** El 29 de diciembre de 2026 se conectó Namecheap BasicDNS con [TasneemWeb en Render](https://tasneemweb.onrender.com/). Render emitió los dos certificados. Las compras siguen en la app. El cambio conservó los servidores de nombres y los cinco MX del correo.

Abre la [guía paso a paso](./conectar-dominio.html) en un navegador o consulta las comprobaciones de abajo. Si todo funciona, los registros deben quedarse como están.

**Tutorial para clientes** · [Español](./Namecheap-Render-ES.mp4) · [English](./Namecheap-Render-EN.mp4). Los vídeos muestran las pantallas de Tasneem como ejemplo. Cada cliente debe usar el dominio y los destinos que le indique su propio servicio. La edición de www se muestra con el cambio ya guardado.

## 1. Comprueba los dominios de TasneemWeb

1. Abre el [panel de Render](https://dashboard.render.com/) y selecciona el servicio cuya URL es **tasneemweb.onrender.com**. Deja TasneemSpring como está.
2. En **Settings → Custom Domains** ya están configurados los dos nombres. El dominio principal es `www.tasneem.store`. Render redirige `tasneem.store` al principal.
3. Si ambos figuran como **Verified** y las pruebas del paso 3 funcionan, has terminado. Si se tuviera que reconstruir la configuración desde cero, [añadir primero el dominio con www](https://render.com/docs/custom-domains) mantiene la dirección de la redirección actual.

## 2. Comprueba los dos destinos web en Namecheap

Abre [Namecheap](https://ap.www.namecheap.com/) → **Domain List → Manage** junto a `tasneem.store` **→ Advanced DNS → Host Records**. Guarda una captura de los valores originales, incluidos los redireccionamientos. Si los servidores DNS ya cambiaron o no puedes editar los registros, comprueba quién gestiona ahora los DNS antes de seguir.

| Type | Host | Value | TTL |
|---|---|---|---|
| A Record | `@` | `216.24.57.1` | Automatic |
| CNAME Record | `www` | `tasneemweb.onrender.com` | 30 min |

- **www** representa `www.tasneem.store`. Se sustituyó el destino de aparcamiento por el nombre del servicio, sin protocolo ni barra final.
- **@** representa `tasneem.store`. Al recargar tras guardar el CNAME, el reenvío de aparcamiento ya no figuraba en la tabla. Se usó **Add New Record → A Record** para añadir la raíz y se guardó con la marca de verificación.
- Evita duplicar entradas. Revisa conflictos A, AAAA, ALIAS, CNAME o URL Redirect solo en esos dos nombres. Si algo identifica otro servicio que quieres conservar, para y revisa la captura. Deja intactos **Nameservers**, **Mail Settings**, **Redirect Email**, MX, TXT y los demás subdominios.

Los valores corresponden a la [configuración específica de Render para Namecheap](https://render.com/docs/configure-namecheap-dns). Si Render muestra instrucciones distintas para este servicio, sigue las actuales del panel.

## 3. Verifica el dominio y comprueba la página

Vuelve a **Render → Settings → Custom Domains** y pulsa **Verify** donde esté pendiente. Espera a que el dominio y el certificado HTTPS figuren como válidos. Si el DNS antiguo sigue en caché, vuelve a comprobarlo más tarde. Render gestiona los certificados.

- [x] [tasneem.store](https://tasneem.store/) devuelve HTTP 301 hacia [www.tasneem.store](https://www.tasneem.store/), que devuelve HTTP 200. Ambas conexiones HTTPS funcionan.
- [x] En el navegador a 390 px de ancho aparecen el logo, **2,99 USD al mes**, **21,99 USD al año** y ambos enlaces de descarga sin desplazamiento horizontal.
- [x] [Privacidad](https://www.tasneem.store/privacy/) y [Términos](https://www.tasneem.store/terms/) devuelven HTTP 200.
- [x] La [configuración pública](https://www.tasneem.store/api/config) contiene `"billing":null`. Durante esta etapa la compra se hace en la app.

**Aquí puedes dar por terminada la publicación de precios.** El resto es una referencia para cuando lo necesites.

## Si algo falla

| Qué ves | Qué comprobar |
|---|---|
| Sigue saliendo la página de Namecheap | Comprueba los resultados públicos de [A](https://dns.google/resolve?name=tasneem.store&type=A) y [CNAME](https://dns.google/resolve?name=www.tasneem.store&type=CNAME). En `Answer`, el campo `data` debería coincidir con la tabla mientras uses Namecheap. El punto final en el CNAME es normal. |
| Los valores son correctos pero falla HTTPS | Vuelve al paso 3. Comprueba los dos nombres, la emisión de certificados y posibles entradas AAAA en conflicto. No ignores alertas de certificado. |
| Funciona en Render pero el dominio redirige sin parar | Comprueba si hay una regla que envía www a la raíz. Render ya envía la raíz a www. |
| La primera carga tarda mucho | El servicio está en [Render Free](https://render.com/docs/free). Puede suspenderse tras 15 minutos sin tráfico y tardar alrededor de un minuto en reactivarse. |
| Falla también la URL de Render | Consulta **Logs** y **Deploys** del servicio web antes de tocar DNS. Si un despliegue nuevo rompió la web, [Rollback](https://render.com/docs/rollbacks) permite volver a una versión válida. Revisa luego los despliegues automáticos. |

Para deshacer un cambio de DNS, restablece únicamente las entradas web de la captura en el proveedor activo. Volver al aparcamiento también hará que el dominio deje de mostrar Tasneem. La URL de Render seguirá disponible.

## Estado anterior al cambio de DNS del 29 de diciembre de 2026

Las pruebas públicas de [la web de Render](https://tasneemweb.onrender.com/) devolvieron HTTP 200 para la portada, logo, CSS, JS, privacidad y términos. [La configuración](https://tasneemweb.onrender.com/api/config) devolvió `billing: null`. La raíz HTTPS agotó el tiempo de espera. En Namecheap BasicDNS, `@` tenía un URL Redirect sin enmascarar hacia `http://www.tasneem.store/` y `www` un CNAME hacia `parkingpage.namecheap.com.` con TTL de 30 minutos.

Los [servidores DNS](https://dns.google/resolve?name=tasneem.store&type=NS) eran `dns1.registrar-servers.com` y `dns2.registrar-servers.com`. El registro A devolvía `162.255.119.158` y el CNAME de www apuntaba a `parkingpage.namecheap.com`. Los [cinco MX de reenvío](https://dns.google/resolve?name=tasneem.store&type=MX) no demuestran que haya buzones en uso. Sí justifican revisar el correo antes de cambiar de proveedor.

## Más adelante, si quieres usar Cloudflare con Render

**Render** puede seguir alojando la web y su API. **Namecheap** puede seguir siendo el registrador donde renuevas el dominio. **Cloudflare** puede gestionar DNS y, opcionalmente, actuar como intermediario para el tráfico. Este cambio es independiente de Cloudflare Pages.

1. Comprueba primero **Redirect Email** en Namecheap y prueba cualquier dirección en uso. Su [reenvío gratuito](https://www.namecheap.com/support/knowledgebase/article.aspx/308/2214/how-to-set-up-free-email-forwarding/) depende de sus servidores DNS. Si lo necesitas, mantén Namecheap hasta haber preparado un servicio de correo compatible. Copiar solo los MX no garantiza el reenvío.
2. Añade `tasneem.store` en [Cloudflare](https://dash.cloudflare.com/) siguiendo el [alta de zona](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/). Antes del cambio, guarda los DNS originales, revisa todos los registros importados y comprueba DNSSEC en el registrador. Si hay una firma activa, sigue la transición indicada por Cloudflare antes de cambiar los servidores de nombres.
3. En **la zona de Cloudflare**, configura un CNAME para `@` y otro para `www`, ambos a `tasneemweb.onrender.com`, con **DNS only** (nube gris). Sustituye el A importado de la raíz aquí. Mantén los dominios en Render. [Instrucciones de Render para Cloudflare](https://render.com/docs/configure-cloudflare-dns).
4. Solo cuando la zona y el correo estén preparados, en **Namecheap → Domain List → Manage → Nameservers → Custom DNS** introduce los dos nombres asignados a esa zona por Cloudflare. Espera a que aparezca **Active**. Repite el paso 3 de la publicación y prueba el correo. A partir de entonces se editan los DNS en Cloudflare.
5. Puedes quedarte en DNS only. Si activas el proxy, espera hasta tener certificados válidos en Render y Cloudflare, usa [Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/) y deja `/api/*` fuera de cualquier regla que fuerce caché. Si falla el proxy, vuelve a DNS only y comprueba HTTPS de nuevo.

**Cloudflare Pages** sería otro proyecto. Solo merece reconsiderarlo si quieres servir los archivos estáticos por separado. La variante local usa `functions/api/[[path]].js` y `public/_routes.json`. Esos ficheros deben estar en la rama desplegada si eliges esa variante. Una vista previa en `pages.dev` no permite validar los POST de producción porque el servidor comprueba el origen exacto.

## Referencia técnica para futuras versiones

El servicio actual ya responde. Usa estos valores para revisar un despliegue futuro si es necesario. No hace falta recrearlo para conectar el dominio.

| Campo en Render | Configuración prevista |
|---|---|
| Tipo y código | [Web Service de Node](https://render.com/docs/web-services), `Jalaldevs/TasneemWeb`, `main`, raíz del repositorio |
| Build Command | `npm ci --include=dev && npm run build` para incluir Vite |
| Start Command | `npm run preview` ejecuta `server/index.mjs`, que sirve `dist` y `/api/*` en el puerto de Render |
| Node | [NODE_VERSION](https://render.com/docs/node-version) en la rama 24.x, por ejemplo `24.11.0` para reproducir el entorno local |
| Entorno | `NODE_ENV=production`, `SITE_ORIGIN=https://www.tasneem.store` sin barra final, `TASNEEM_API_BASE_URL=https://tasneemspring.onrender.com/api/v1` |
| Solo precios | `ENABLE_LIVE_BILLING=false` y `RC_WEB_PUBLIC_KEY` sin configurar. Una clave de sandbox con productos configurados puede habilitar el checkout de prueba incluso con ese indicador en false. |

### Antes de cobrar por la web

- Verifica que `SITE_ORIGIN` coincida exactamente con la URL final tras la redirección. Con la configuración actual debe incluir `www`. El servidor rechaza los POST de otro origen aunque la consulta pública de precios funcione.

- Usa un entorno aislado para [RevenueCat Billing y Stripe de prueba](https://www.revenuecat.com/docs/web/web-billing/configuring-overview), junto con Spring, su base de datos y [webhooks de pruebas](https://www.revenuecat.com/docs/integrations/webhooks) separados de producción. Configura los orígenes de Google y el retorno de Apple por entorno. Guarda los secretos fuera del repositorio.
- Confirma productos mensuales y anuales, precios de renovación y [prueba de 7 días para clientes elegibles](https://www.revenuecat.com/docs/web/web-billing/product-setup). Verifica con dos usuarios que el Premium llega al ID de Tasneem confirmado en web y móvil, aunque el correo de facturación sea distinto. Comprueba cancelación, renovación, reembolso y acceso al portal.
- Revisa la sesión única de renovación en Spring y los eventos duplicados o fuera de orden. El servidor web guarda sesiones y reservas de pago en memoria. Prueba reinicios y evita compras duplicadas entre instancias antes de activar cobros. El [README](../README.md) contiene la lista de pruebas de checkout.

### Tercer plan previsto, Family Pack

**Un comprador y hasta seis familiares equivalen a siete cuentas Tasneem.** Cada persona usa su propia cuenta. Se comparte Premium, nunca los datos personales, las notas o los marcadores. Por ahora la web conserva solo Monthly y Yearly. El precio, la periodicidad definitiva y la prueba de Family siguen por confirmar.

- **TasneemSpring.** La migración V19, `FamilyGroupModel` y `FamilyService` parten de seis plazas totales. El dueño ocupa una. Preparar una migración nueva para el valor por defecto y revisar los grupos existentes, ajustar `PREMIUM_FAMILY_SEAT_LIMIT` a 7 y sustituir los mensajes que fijan el límite en 6. Validar el ID del producto familiar.
- **TasneemApp.** Mantener `FAMILY_PACK_ENABLED=false` hasta probar el flujo. Revisar `annual_family` y los textos que indican cinco invitados. Comprobar invitación, aceptación, salida y retirada del acceso en iOS y Android.
- **TasneemWeb.** Añadir el producto como tercera opción explícita en configuración, ofertas y checkout solo al estar listo. Probar seis incorporaciones, el rechazo de una séptima invitación aceptada, dos solicitudes simultáneas para la última plaza, la liberación de plazas y el vencimiento del plan. Confirmar que cada cuenta conserva sus propios datos y cualquier Premium individual vigente.
