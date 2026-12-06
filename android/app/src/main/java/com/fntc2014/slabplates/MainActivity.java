package com.fntc2014.slabplates;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SlabVisionPlugin.class);
        registerPlugin(EbayPlugin.class);
        registerPlugin(ShareInPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
