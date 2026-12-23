# FerroMercato nel gruppo
Database Supabase usato **solo** da FerroMercato. Struttura, regole di accesso e cancellazioni: `ferromercato.sql` (si può rilanciare senza perdere dati).

1. Progetto Supabase (piano gratuito, regione europea). In *SQL Editor* incolla `ferromercato.sql` e premi Run.
2. Sempre lì: `select fm.inizio('Nome del gruppo', 'Il tuo nome');` restituisce il codice dell'amministratore, da usare in FerroMercato › Entra nel gruppo.
3. In `index.html` (`MK_SRV`) vanno l'indirizzo del progetto e la chiave **pubblicabile** (`sb_publishable_…`). La chiave segreta e la password del database non vanno mai nel repository.

Il piano gratuito mette in pausa un progetto fermo da una settimana e non fa copie: se succede l'app lo dice, i link continuano a funzionare, e il progetto si riattiva dal pannello di Supabase.

Prova: `test/mercato/prova.mjs` (database di prova e tre telefoni finti), workflow *Prova FerroMercato*.
