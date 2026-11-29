package com.minsapps.reader;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ReaderDocumentsPlugin.class);
        registerPlugin(ReaderAdsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
