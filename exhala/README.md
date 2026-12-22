# Exhala

App para dejar el vapeo (o reducirlo) calada a calada. Es una web app (PWA) sin dependencias. Tema claro: blanco con azul marino.

Demo, cuando esté en `main`: https://8nrhgj9r25-source.github.io/Claudecod/exhala/

## Ejecutar en local

```bash
cd exhala && python3 -m http.server 8000
# abre http://localhost:8000 (mejor en vista de móvil)
```

Para empezar de cero: Perfil (icono de arriba a la derecha) › «Borrar todos mis datos».

## Pantallas

| Pantalla | Qué hace |
| --- | --- |
| **Onboarding (13 pasos)** | Objetivo (dejarlo o reducir), motivos, tipo de vaper, caladas al día con regla deslizante y código de barras del día, precio y moneda, demo animada del plan, SOS, widgets de pantalla de bloqueo con modo discreto, «Tus números reales» (cuentas animadas, gráfica y pasos del plan), compromiso manteniendo pulsado, recordatorios (permiso real de notificaciones) y paywall de demostración. |
| **Hoy** | Anillo con contador que rueda, ritmo con cuenta atrás («Siguiente calada en 0:58»), restantes, nicotina estimada, +1, +5 y deshacer, «No he vapeado hoy», premios dentro del anillo, Hoy vs ayer, pod nuevo, semana, widget, ánimo con notas y últimas 2 semanas. |
| **Plan** | Día X de 50, progreso, límite semana a semana, pod (nivel, nicotina, sabor, duración y coste), próximo cambio y «Tu camino» con los 9 pasos, filtros y «Mostrar más». |
| **Insignias** | 8 categorías × 4 niveles (bronce, plata, oro, holo) con celebración, confeti y compartir. |
| **Hucha** | Meta de ahorro con lo que dejas de gastar. |
| **Grupo** | Nombre, color, qué compartes y enlace de invitación. |
| **SOS** | Respiración guiada (5 respiraciones), contador «aguantando», curiosidades y pedir ánimos al grupo. |

## Estructura

```
index.html                 contenedores de pantallas
css/styles.css             estilos y animaciones (colores en :root)
js/data.js                 textos, dispositivos, insignias, iconos y dibujos de respaldo
js/core.js                 estado (localStorage), cálculo del plan y del ritmo, gráficas, confeti, hojas
js/onboarding.js           los 13 pasos
js/screens.js              Hoy, Plan, Insignias, Hucha, Grupo, celebraciones y perfil
js/sos.js                  respiración guiada
img/                       ilustraciones de Higgsfield en WebP (prompts en PROMPTS-HIGGSFIELD.md)
```

## Cómo calcula el plan

- Ritmo: tu límite del día se reparte entre las 7:00 y las 23:00. Tras cada calada hay al menos un minuto de espera.
- Coste: un pod da unas 330 caladas (`X.PUFFS_PER_POD` en `js/data.js`).
- 50 días y 9 pasos: el límite baja el día 7, 14, 28 y 35; el sabor y el dispositivo cambian el día 10; la nicotina baja a la mitad el día 21 y a cero el 42; el día 49 es el día D (o la meta, si eliges reducir).

El paywall es solo de demostración: el botón entra en la app sin cobrar nada.
