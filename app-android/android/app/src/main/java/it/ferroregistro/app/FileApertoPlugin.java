package it.ferroregistro.app;

import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import androidx.core.content.IntentCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/**
 * (22/12) File .json aperti con FerroRegistro ("Apri con") o condivisi con l'app.
 * Legge il file e lo passa alla pagina con l'evento "file" ({nome, testo} oppure {nome, errore}); l'importazione la fa la pagina.
 */
@CapacitorPlugin(name = "FileAperto")
public class FileApertoPlugin extends Plugin {

    private static final String LETTO = "it.ferroregistro.app.LETTO";
    private static final int MASSIMO = 20 * 1024 * 1024;

    @Override
    public void load() {
        ricevi(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        ricevi(intent);
    }

    private void ricevi(Intent intent) {
        if (intent == null || intent.getBooleanExtra(LETTO, false)) return;
        // riaperta dalle app recenti: Android ripresenta il vecchio file, già importato
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        final Uri uri;
        if (Intent.ACTION_VIEW.equals(intent.getAction())) uri = intent.getData();
        else if (Intent.ACTION_SEND.equals(intent.getAction())) uri = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri.class);
        else return;
        // solo content:// (i link di FerroMercato li gestisce il plugin App)
        if (uri == null || !ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) return;
        intent.putExtra(LETTO, true);
        new Thread(() -> leggi(uri)).start(); // il file può stare su un archivio online: mai sul thread principale
    }

    private void leggi(Uri uri) {
        JSObject dati = new JSObject();
        dati.put("nome", nome(uri));
        try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
            if (in == null) throw new IllegalStateException("file non disponibile");
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] pezzo = new byte[16384];
            int n;
            while ((n = in.read(pezzo)) > 0) {
                out.write(pezzo, 0, n);
                if (out.size() > MASSIMO) throw new IllegalStateException("file troppo grande");
            }
            dati.put("testo", new String(out.toByteArray(), StandardCharsets.UTF_8));
        } catch (Exception e) {
            dati.put("errore", e.getMessage() == null ? "errore" : e.getMessage());
        }
        notifyListeners("file", dati, true); // conservato finché la pagina non è pronta
    }

    private String nome(Uri uri) {
        try (Cursor c = getContext().getContentResolver().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (Exception e) {
            // nome non disponibile: ne uso uno generico
        }
        return "file.json";
    }
}
