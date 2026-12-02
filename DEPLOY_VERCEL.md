# Desplegament a Vercel (Pla Hobby gratuït) · Guia per al centre

Aquesta guia explica pas a pas com publicar **Laboratori de Problemes · Primària** a **Vercel** perquè tot el professorat hi pugui accedir des d’una URL pública amb la quota d’IA protegida.

---

## Requisits previs

1. Un compte gratuït a [GitHub](https://github.com) amb el codi del projecte pujat a un repositori.
2. Un compte gratuït (pla **Hobby**) a [Vercel](https://vercel.com).
3. Una clau de l’API de Google Gemini (`GEMINI_API_KEY`) creada a [Google AI Studio](https://aistudio.google.com/apikey).

---

## Pas 1 · Importar el projecte a Vercel

1. Entra a [vercel.com/new](https://vercel.com/new) i connecta el teu repositori de GitHub.
2. Vercel detectarà automàticament la configuració definida a `vercel.json`:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Funció Serverless d’API**: `api/index.ts` (amb temps màxim de 60 segons per a lots i versions DUA)

---

## Pas 2 · Afegir les variables d’entorn

Abans de clicar **Deploy** (o després a **Project Settings → Environment Variables**), afegeix:

| Variable | Obligatòria | Valor recomanat | Descripció |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Opcional | *(la teva clau de Gemini)* | Clau secreta d’IA per a generació oberta amb Gemini (`gemini-3.5-flash-lite` + reserva `gemini-4-hydrogen`). Sense aquesta clau, el **Motor Instantani** integrat continua generant problemes per a les 12 estratègies, lots i versions DUA al 100%. |
| `AI_RATE_LIMIT_MAX_PER_WINDOW` | Opcional | `20` | Crèdits d’IA per docent (IP) dins de cada finestra de temps (1 problema = 1 crèdit; lot o DUA triple = 3 crèdits). |
| `AI_RATE_LIMIT_WINDOW_MINUTES` | Opcional | `10` | Durada en minuts de cada finestra del limitador d’ús. |
| `AI_RATE_LIMIT_DAILY_MAX` | Opcional | `120` | Màxim de crèdits d’IA per IP en 24 hores. |
| `GEMINI_MODEL_PRIMARY` | Opcional | `gemini-3.5-flash-lite` | Permet canviar el model primari sense modificar el codi. |
| `GEMINI_MODEL_FALLBACK` | Opcional | `gemini-4-hydrogen` | Permet canviar el model de reserva sense modificar el codi. |

> **Consell**: Marca els entorns **Production** i **Preview** si deses `GEMINI_API_KEY`. Si afegeixes o canvies variables després del primer desplegament, fes un **Redeploy** des de la pestanya *Deployments*.

---

## Pas 3 · Comprovar que tot funciona

Un cop finalitzat el desplegament, obre:

1. `https://<el-teu-domini>.vercel.app/api/health`
   - Hauries de veure un JSON amb `"status": "ok"` (i `"aiConfigured": true` si has afegit `GEMINI_API_KEY`).
2. `https://<el-teu-domini>.vercel.app`
   - Comprova que pots navegar entre **Taller**, **Banc i Dossiers**, **Pissarra** i **Recursos**, generar un problema de prova per a qualsevol de les 12 estratègies i descarregar una fitxa PDF A4.

---

## Com treballa el professorat a l’escola

- **Sense registre ni contrasenyes**: cada mestre entra directament a l’enllaç del centre.
- **Dades locals privades**: els reptes i dossiers creats es guarden automàticament al navegador de cada docent (`localStorage`).
- **Compartir entre docents o ordinadors**: des de **Banc i Dossiers → Eines**, qualsevol mestre pot fer **Exportar JSON** per desar una còpia o passar un recull de reptes a un company de cicle, que els carregarà amb **Importar JSON**.
- **Ús sense IA sempre garantit**: encara que no hi hagi `GEMINI_API_KEY` configurada o s’assoleixi el límit de quota, el **Motor Instantani (12 estratègies)**, el Banc de Reptes oficial, l’editor manual, les 3 versions DUA, la maquetació A4/PDF i el Mode Pissarra funcionen al 100% sense cap consum d’API.
