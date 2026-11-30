# Rugby Kicks Pro

App para que los pateadores de los clubes de la Unión de Rugby de Tucumán registren sus patadas a los palos y sigan su evolución. Se instala en el celular como PWA y se usa en la cancha durante el entrenamiento.

Online: https://rugbykickspro.web.app

## Funcionalidades

- Cancha de rugby interactiva con las líneas reglamentarias: se toca el lugar desde donde se pateó y se marca si entró o no.
- Estadísticas por jugador: porcentaje de efectividad, evolución por sesión y resumen por zonas de la cancha (mejor zona y zona a mejorar).
- Mapa de calor con la posición real de cada patada.
- Ranking interno de cada club que se actualiza en tiempo real cuando alguien guarda una sesión.
- Liga entre clubes de la URT.
- Panel para entrenadores con todos los jugadores del club y el detalle de cada uno.
- Login con email o con Google.
- Modo demo con datos de prueba si no hay Firebase configurado.

## Stack

React 18, Vite, Tailwind CSS, Firebase (Auth, Firestore y Hosting), vite-plugin-pwa.

## Estructura

```
src/
  components/   cancha, tracker, dashboard, heatmap, liga, panel de entrenador
  firebase/     configuración y servicios de auth, usuarios y sesiones
  data/         constantes (clubes, zonas) y datos de demo
```

## Correrlo en local

```bash
npm install
cp .env.example .env   # opcional: sin .env arranca en modo demo
npm run dev
```

Para publicar: `npm run build` y `firebase deploy`.
