package it.ferroregistro.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.location.LocationManager;
import android.util.AtomicFile;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * (25/12, Cesare) GPS SOLO per le previsioni di arrivo e partenza, solo con un treno in corso e con la notifica fissa.
 * La pagina accende e spegne; i punti stanno solo nella memoria del servizio e la pagina li prende con prendi(), che li svuota.
 * Mai scritti su disco, nei registri del telefono o in rete.
 */
@CapacitorPlugin(
    name = "Posizione",
    permissions = @Permission(alias = "posizione", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION })
)
public class PosizionePlugin extends Plugin {

    @Override
    public void load() {
        PosizioneService.ascolta(evento -> notifyListeners(evento, new JSObject())); // solo il nome dell'evento, mai la posizione
    }

    @PluginMethod
    public void avvia(PluginCall call) {
        if (getPermissionState("posizione") == PermissionState.GRANTED) parti(call);
        else requestPermissionForAlias("posizione", call, "rispostaPermesso");
    }

    @PermissionCallback
    private void rispostaPermesso(PluginCall call) {
        if (getPermissionState("posizione") == PermissionState.GRANTED) parti(call);
        else call.reject("Serve il permesso per la posizione precisa", "PERMESSO");
    }

    private void parti(PluginCall call) {
        Context c = getContext();
        // la notifica fissa è una promessa: senza, il GPS non si accende
        if (!NotificationManagerCompat.from(c).areNotificationsEnabled()) {
            call.reject("Permetti le notifiche: il GPS si accende solo se lo puoi vedere", "NOTIFICHE");
            return;
        }
        LocationManager lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
        if (lm == null || !LocationManagerCompat.hasProvider(lm, LocationManager.GPS_PROVIDER)) {
            call.reject("Questo telefono non ha il GPS", "ASSENTE");
            return;
        }
        PosizioneService.vuole(c, true);
        try {
            ContextCompat.startForegroundService(c, new Intent(c, PosizioneService.class));
            call.resolve();
        } catch (RuntimeException e) { // app non in primo piano: riparte appena la riapri
            call.reject("Il GPS riparte quando riapri l'app", "SFONDO");
        }
    }

    @PluginMethod
    public void ferma(PluginCall call) {
        PosizioneService.vuole(getContext(), false);
        call.resolve();
    }

    /** I punti arrivati dall'ultima volta, ognuno con la sua ora. */
    @PluginMethod
    public void prendi(PluginCall call) {
        JSObject r = new JSObject();
        r.put("punti", PosizioneService.prendi());
        r.put("attivo", PosizioneService.attivo());
        r.put("spento", !PosizioneService.gpsAcceso(getContext()));
        call.resolve(r);
    }

    /**
     * (25/12, Cesare) I tempi dei tratti registrati col GPS. no_backup è la cartella che Android lascia fuori dal backup di Google
     * e dal passaggio a un telefono nuovo: i turni si salvano, i viaggi no.
     */
    private AtomicFile tempi() {
        return new AtomicFile(new File(getContext().getNoBackupFilesDir(), "tempi.json"));
    }

    @PluginMethod
    public void leggiTempi(PluginCall call) {
        JSObject r = new JSObject();
        try {
            r.put("testo", new String(tempi().readFully(), StandardCharsets.UTF_8));
        } catch (FileNotFoundException e) {
            r.put("testo", "");
        } catch (IOException e) {
            call.reject("Tempi non letti");
            return;
        }
        call.resolve(r);
    }

    @PluginMethod
    public void scriviTempi(PluginCall call) {
        String testo = call.getString("testo");
        if (testo == null) {
            call.reject("Manca il testo");
            return;
        }
        AtomicFile f = tempi();
        FileOutputStream o = null;
        try {
            o = f.startWrite();
            o.write(testo.getBytes(StandardCharsets.UTF_8));
            f.finishWrite(o);
            call.resolve();
        } catch (IOException e) {
            if (o != null) f.failWrite(o);
            call.reject("Tempi non salvati");
        }
    }

    @Override
    protected void handleOnDestroy() {
        PosizioneService.ascolta(null);
        PosizioneService.vuole(getContext(), false); // pagina chiusa: nessuno usa la posizione
        super.handleOnDestroy();
    }
}
