package it.ferroregistro.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import java.util.ArrayDeque;

/**
 * (25/12, Cesare) Servizio in primo piano che legge il GPS mentre un treno è in corso, anche a schermo spento. Vedi PosizionePlugin.
 * Si ferma a fine treno (lo chiede la pagina), con "Spegni" nella notifica, chiudendo l'app e comunque dopo 16 ore.
 */
public class PosizioneService extends Service implements LocationListener {

    interface Ascolto {
        void evento(String nome);
    }

    private static final String CANALE = "previsioni", SPEGNI = "it.ferroregistro.app.SPEGNI_GPS";
    private static final int ID = 1702, MASSIMO = 3000; // circa 4 ore di punti, se la pagina non li prende
    private static final long OGNI = 5000, LIMITE = 16 * 3600000L;
    private static final ArrayDeque<JSObject> PUNTI = new ArrayDeque<>();
    private static Ascolto ascolto;
    private static boolean attivo, voluto;

    private final Handler orologio = new Handler(Looper.getMainLooper());
    private LocationManager lm;

    static synchronized void ascolta(Ascolto a) {
        ascolto = a;
    }

    /** La pagina lo vuole acceso o spento. Se è ancora in avvio si ferma da solo appena partito: Android non perdona un servizio fermato prima. */
    static void vuole(Context c, boolean si) {
        boolean ora;
        synchronized (PosizioneService.class) {
            voluto = si;
            ora = attivo;
        }
        if (!si && ora) c.stopService(new Intent(c, PosizioneService.class));
    }

    static synchronized boolean attivo() {
        return attivo;
    }

    static boolean gpsAcceso(Context c) {
        LocationManager m = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
        return m != null && m.isProviderEnabled(LocationManager.GPS_PROVIDER);
    }

    static synchronized JSArray prendi() {
        JSArray r = new JSArray();
        for (JSObject p : PUNTI) r.put(p);
        PUNTI.clear();
        return r;
    }

    private static void avvisa(String nome) {
        Ascolto a;
        synchronized (PosizioneService.class) {
            a = ascolto;
        }
        if (a != null) a.evento(nome);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && SPEGNI.equals(intent.getAction())) {
            avvisa("spegni");
            stopSelf();
            return START_NOT_STICKY;
        }
        try {
            ServiceCompat.startForeground(this, ID, notifica(), ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            if (lm == null) {
                lm = (LocationManager) getSystemService(LOCATION_SERVICE);
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, OGNI, 0, this, Looper.getMainLooper());
                orologio.postDelayed(this::stopSelf, LIMITE);
            }
            boolean resta;
            synchronized (PosizioneService.class) {
                attivo = true;
                resta = voluto;
            }
            if (!resta) stopSelf();
        } catch (RuntimeException e) { // permesso tolto nel frattempo o app in sottofondo
            stopSelf();
        }
        return START_NOT_STICKY; // se Android lo chiude non riparte da solo
    }

    private Notification notifica() {
        NotificationChannel c = new NotificationChannel(CANALE, "Previsioni col GPS", NotificationManager.IMPORTANCE_LOW);
        c.setDescription("Fissa mentre il GPS è acceso, solo con un treno in corso");
        getSystemService(NotificationManager.class).createNotificationChannel(c);
        PendingIntent apri = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE);
        PendingIntent spegni = PendingIntent.getService(this, 1, new Intent(this, PosizioneService.class).setAction(SPEGNI), PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CANALE)
            .setSmallIcon(R.drawable.ic_stat_ferroregistro)
            .setContentTitle("GPS acceso per le previsioni")
            .setContentText("Si spegne a fine treno. La posizione non si salva e non esce dal telefono.")
            .setStyle(new NotificationCompat.BigTextStyle().bigText("Si spegne a fine treno. La posizione non si salva e non esce dal telefono."))
            .setOngoing(true)
            .setSilent(true)
            .setContentIntent(apri)
            .addAction(0, "Spegni", spegni)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build();
    }

    @Override
    public void onLocationChanged(@NonNull Location l) {
        JSObject p = new JSObject();
        p.put("latitude", l.getLatitude());
        p.put("longitude", l.getLongitude());
        p.put("accuracy", l.hasAccuracy() ? l.getAccuracy() : 100);
        p.put("t", l.getTime());
        synchronized (PosizioneService.class) {
            if (PUNTI.size() >= MASSIMO) PUNTI.removeFirst();
            PUNTI.addLast(p);
        }
        avvisa("punti");
    }

    @Override
    public void onProviderDisabled(@NonNull String provider) {
        avvisa("punti"); // la pagina rilegge e trova "spento"
    }

    @Override
    public void onProviderEnabled(@NonNull String provider) {}

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        stopSelf();
    }

    @Override
    public void onDestroy() {
        orologio.removeCallbacksAndMessages(null);
        if (lm != null) lm.removeUpdates(this);
        synchronized (PosizioneService.class) {
            attivo = false;
            PUNTI.clear();
        }
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
