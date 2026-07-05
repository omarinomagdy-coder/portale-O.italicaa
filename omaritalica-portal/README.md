# Omaritalica · Portale Progressi (v2 — Sales CRM come fonte unica)

Portale a 3 ruoli (Admin · Insegnante · Studente) costruito con **Next.js 14 (App Router) + TypeScript + Tailwind**, con Notion come database.

## Architettura v2

```
Sales CRM (🎓 Omaritalica — طلاب الأكاديمية)   ← UNICA fonte degli studenti
        │  Title · WhatsApp · حالة الاشتراك · نوع الكورس · Insegnante (relation) · Codice Accesso
        ▼
Portale Insegnanti  →  Piani Mensili · Valutazioni · Routine · Progressi
```

- **Non esiste più** un database "Studenti del portale": ogni studente mostrato nel portale viene dal Sales CRM (`NOTION_DB_CRM`).
- Gli studenti sono gestiti SOLO da Sales/Admin. Gli insegnanti non possono crearli, cancellarli o modificarne i dati commerciali: possono solo vederli, valutare, pianificare e segnare la routine.
- **Codice Accesso automatico**: quando uno studente è attivo (stato che contiene نشط / مجدد / attivo / active) e il campo è vuoto, il portale genera un codice unico (es. `omar-4821`) al primo caricamento della dashboard admin o insegnante. È l'unica scrittura del portale verso il CRM.
- **Nomi proprietà centralizzati**: tutti in `lib/config.ts` (oggetto `PROP`). Rinominare una colonna in Notion = aggiornare una riga lì.
- **Niente crash su schema errato**: `lib/schema.ts` valida i 5 database all'apertura delle dashboard e mostra messaggi tipo «Manca la proprietà "Insegnante" nel database Sales CRM» invece di andare in errore.

## Come funziona in breve

| Ruolo | Accesso | Cosa vede / fa |
|---|---|---|
| **Admin** | `/admin/login` con `ADMIN_USERNAME` / `ADMIN_PASSWORD` (env) | Tutto in sola lettura: insegnanti, studenti, piani, valutazioni. Non vede mai le password degli insegnanti. |
| **Insegnante** | `/login` con Username/Password dal DB Teachers (verifica solo server-side) | Solo i propri studenti: routine giornaliera, valutazioni (giorno/settimana/mese), piani mensili singoli o di gruppo. |
| **Studente/Lead** | Link magico `/progresso/[codiceAccesso]` — nessuna password | Sola lettura: piano del mese con %, streak, card di gating (lezione bloccata finché la routine di oggi non è completata). |

**Gating + streak:** quando l'insegnante segna `Completata=true` per oggi, l'app imposta `Contenuto Sbloccato=true` e calcola `Streak Attuale = streak di ieri + 1` (se ieri era completata; altrimenti riparte da 1). Se la segna come non completata: sbloccato=false e streak=0. Il fuso orario usato per "oggi" è **Europe/Rome**.

## 1. Prepara Notion (5 minuti)

1. Vai su [notion.so/my-integrations](https://www.notion.so/my-integrations) → **New integration** → dai un nome (es. "Portale Omaritalica") → copia l'**Internal Integration Secret** (sarà il tuo `NOTION_TOKEN`).
2. **Condividi ogni database con l'integrazione**: apri ciascuno dei 5 database (Studenti, Teachers, Piani Mensili, Routine Giornaliera, Valutazioni Progresso) → menu `···` in alto a destra → **Connections** → aggiungi la tua integrazione. Senza questo passaggio l'API risponde 404.
3. Verifica i nomi delle colonne: devono corrispondere **esattamente** a quelli in `lib/config.ts` (oggetto `PROP`). Se una colonna si chiama diversamente, correggi il nome in quel file — è l'unico punto da toccare.

> ✅ La relation **`Insegnante`** (Sales CRM → Teachers) è già stata creata nel tuo workspace. Sul lato Teachers è comparso il campo speculare **"Studenti Assegnati"**. Per assegnare uno studente a un insegnante basta compilare quella colonna nel CRM.

Tipi di proprietà attesi: `Codice Accesso`, `Username`, `Password`, `Livello`, `Argomenti del Mese`, `Obiettivo Finale`, `Note` ecc. come **testo (rich text)**; `Mese`, `Tipo Destinatario`, `Stato`, `Tipo` come **select**; `Anno`, `Percentuale Completata`, `Punteggio`, `Tempo Impiegato (min)`, `Streak Attuale` come **number**; `Completata`, `Contenuto Sbloccato` come **checkbox**; `Data` come **date**. Se in Notion hai usato un tipo diverso (es. `Stato` come status invece di select), i parser in lettura sono tolleranti, ma la **scrittura** usa i tipi indicati: allineali per evitare errori 400 dall'API.

## 2. Avvio in locale

```bash
npm install
cp .env.example .env.local   # poi compila i valori
npm run dev                   # http://localhost:3000
```

Genera una `SESSION_SECRET` robusta:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 3. Deploy su Vercel — passo passo

1. Carica il progetto su GitHub (repo privato).
2. Su [vercel.com](https://vercel.com) → **Add New → Project** → importa il repo. Vercel riconosce Next.js da solo: non toccare build command né output.
3. Prima di premere Deploy, apri **Environment Variables** e aggiungi (ambiente *Production* — e anche *Preview* se vuoi testare i branch):
   - `NOTION_TOKEN` → il secret dell'integrazione
   - `ADMIN_USERNAME` e `ADMIN_PASSWORD` → le tue credenziali master
   - `SESSION_SECRET` → la stringa casuale generata sopra
   - (facoltative, hanno già i default nel codice) `NOTION_DB_CRM`, `NOTION_DB_TEACHERS`, `NOTION_DB_PIANI`, `NOTION_DB_ROUTINE`, `NOTION_DB_VALUTAZIONI`
   - `TEACHER_PASSWORDS_HASHED` → `false` per ora (vedi sotto)
4. **Deploy**. A fine build hai l'URL `https://tuo-progetto.vercel.app`.
5. Test rapido: `/admin/login` con le credenziali env → dashboard; `/login` con un insegnante di prova; `/progresso/<un codice accesso reale>`.
6. (Facoltativo) **Settings → Domains** per collegare un dominio tipo `portale.omaritalica.com`.

Per cambiare una env var in seguito: **Settings → Environment Variables** → modifica → **Redeploy** (le env si applicano solo al build successivo).

## 4. Passare a password con hash bcrypt (consigliato appena testato)

Ora il campo `Password` nel DB Teachers è testo in chiaro: funziona, ma chiunque abbia accesso al workspace Notion le legge. La migrazione richiede 5 minuti:

1. Per ogni insegnante, genera l'hash della sua password:
   ```bash
   node scripts/hash-password.mjs "password-di-sondos"
   # → $2a$10$Xy...   (stringa che inizia con $2a$ o $2b$)
   ```
2. Incolla l'hash nel campo `Password` della riga di quell'insegnante su Notion (al posto del testo in chiaro). Fallo per **tutti** gli insegnanti.
3. Su Vercel imposta `TEACHER_PASSWORDS_HASHED=true` e fai **Redeploy**.

Da quel momento il login usa `bcrypt.compare()`: l'insegnante continua a digitare la password normale, ma su Notion esiste solo l'hash (non reversibile). Se un insegnante dimentica la password, generi un nuovo hash e lo incolli — non c'è modo di "recuperare" quella vecchia, ed è un bene.

> Nota: non mescolare — o tutte in chiaro (`false`) o tutte hash (`true`).

## 5. Note di sicurezza già incluse

- Sessioni in **cookie httpOnly firmato HMAC** (niente localStorage, niente token leggibili da JS).
- Confronto password admin e verifica firma cookie con `timingSafeEqual`.
- Le password degli insegnanti **non arrivano mai al client**: la query e il confronto avvengono solo nelle API route server-side.
- Ogni API route riverifica ruolo **e proprietà**: un insegnante non può toccare routine/valutazioni/piani di studenti non suoi (controllo sulla relation, non solo sull'interfaccia).
- Il link magico dello studente è in sola lettura: dalla pagina `/progresso/...` non parte nessuna scrittura verso Notion.

## Struttura del progetto

```
app/
  page.tsx                      → home con i 3 ingressi
  login/                        → login insegnante
  admin/login/ · admin/dashboard/
  teacher/dashboard/            → studenti + nuovo piano
  teacher/studente/[id]/        → routine, valutazioni, piani dello studente
  progresso/[codice]/           → vista studente (link magico)
  api/auth/{teacher,admin,logout}/
  api/{routine,valutazioni,piani}/
lib/
  config.ts                     → ⚙️ configurazione centrale: ID database + nomi proprietà (PROP)
  notion.ts                     → client e query verso Notion
  schema.ts                     → validazione schema con errori leggibili
  accessCode.ts                 → generazione automatica Codice Accesso
  session.ts                    → cookie di sessione firmati
  streak.ts                     → logica gating + streak (Europe/Rome)
components/                     → Header, form, badge, progress bar
scripts/hash-password.mjs       → genera hash bcrypt
```
