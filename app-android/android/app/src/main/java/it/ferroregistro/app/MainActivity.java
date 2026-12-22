package it.ferroregistro.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FileApertoPlugin.class); // prima di super: file aperti da altre app
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
