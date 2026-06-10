# 📡 Monitor de Crisis — EE.UU. e Irán

Aplicación React que consume la API de **Google Gemini 2.5 Flash** con búsqueda en tiempo real para monitorear noticias del conflicto entre Estados Unidos e Irán. Incluye análisis de impacto global y explicación simplificada generados por IA.

## Características

- 🔍 **Noticias en tiempo real** vía Gemini + Google Search grounding
- 📊 **Análisis de impacto** (economía, energía, relaciones internacionales)
- 📖 **Explicación sencilla** para audiencias no especializadas
- 🔗 **Fuentes citadas** con links directos
- ⚡ Retry automático con backoff exponencial

## Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS (CDN)
- Lucide React (iconos)
- Google Gemini 2.5 Flash API

## Setup

```bash
# 1. Clonar el repo
git clone https://github.com/TU_USUARIO/monitor-de-noticias.git
cd monitor-de-noticias

# 2. Instalar dependencias
npm install

# 3. Configurar API Key
cp .env.example .env
# Edita .env y pega tu Gemini API Key

# 4. Correr en desarrollo
npm run dev
```

## Obtener API Key

1. Ve a [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Crea una nueva API Key
3. Pégala en el archivo `.env` como `VITE_GEMINI_API_KEY`

> ⚠️ Nunca subas el archivo `.env` al repositorio. Está incluido en `.gitignore`.

## Build para producción

```bash
npm run build
# Output en /dist
```
