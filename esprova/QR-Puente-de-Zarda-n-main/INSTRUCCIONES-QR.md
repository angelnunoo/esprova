# Instrucciones de la carta QR

La web estática se sirve desde la raíz de este repositorio:

- `index.html`: carta y estructura de la página.
- `style.css`: estilos.
- `script.js`: filtros de categorías y selección de la casa.

## Publicar en Vercel

Importa el repositorio en Vercel y conserva la raíz del repositorio como directorio del proyecto. La configuración por defecto para una web estática es suficiente; no hacen falta framework, dependencias, compilación ni `vercel.json`.

## Probar en local

Abre `index.html` directamente o ejecuta `python -m http.server` desde la raíz del repositorio y visita `http://localhost:8000`.

Al cambiar la carta, edita los platos en `index.html` y mantén sincronizadas las recomendaciones dinámicas de `script.js`. Los estilos se ajustan en `style.css`.
