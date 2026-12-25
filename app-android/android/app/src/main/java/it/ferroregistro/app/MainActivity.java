package it.ferroregistro.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FileApertoPlugin.class); // prima di super: file aperti da altre app
        registerPlugin(PosizionePlugin.class); // (25/12) GPS solo per le previsioni
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
