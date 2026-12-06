package com.fntc2014.slabplates;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Photos shared into Slab Plates (from Nummaria or any gallery app).
 *   getPending  - the photos and text of the latest share, once; then nothing until the next share
 *   readFile    - one copied photo as base64
 *   openNummaria - opens a nummaria:// link in the Nummaria app only, optionally with the plate (base64 JPEG `image`)
 * Shared photos are copied into the app's cache (sharein/), so nothing depends on the sender's permission.
 */
@CapacitorPlugin(name = "ShareIn")
public class ShareInPlugin extends Plugin {

    private static final String NUMMARIA = "com.fntc2014.nummaria";
    private static final int MAX_FILES = 60;
    private static final long MAX_BYTES = 30L * 1024 * 1024;

    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final Object lock = new Object();
    private JSObject pending;

    @Override
    public void load() {
        if (getActivity() != null) handleIntent(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        handleIntent(intent);
    }

    private void handleIntent(final Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_SEND.equals(action) && !Intent.ACTION_SEND_MULTIPLE.equals(action)) return;
        final List<Uri> uris = streamsOf(intent);
        final String text = intent.getStringExtra(Intent.EXTRA_TEXT);
        final String type = intent.getType();
        // consume the intent so a rotation or restart doesn't import the same photos again
        if (getActivity() != null) {
            getActivity().setIntent(new Intent(Intent.ACTION_MAIN));
        }
        worker.execute(new Runnable() {
            @Override
            public void run() {
                JSObject data = copyAll(uris, text, type);
                synchronized (lock) {
                    pending = data;
                }
                notifyListeners("shareReceived", data, true);
            }
        });
    }

    @SuppressWarnings("deprecation")
    private static List<Uri> streamsOf(Intent intent) {
        List<Uri> out = new ArrayList<>();
        try {
            if (Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction())) {
                ArrayList<Uri> list = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri.class)
                    : intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (list != null) out.addAll(list);
            } else {
                Uri one = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class)
                    : (Uri) intent.getParcelableExtra(Intent.EXTRA_STREAM);
                if (one != null) out.add(one);
            }
        } catch (Exception e) {
            // unreadable extras: treat as no photos
        }
        return out;
    }

    private static String extOf(String mime) {
        if (mime == null) return "jpg";
        String m = mime.toLowerCase();
        if (m.contains("png")) return "png";
        if (m.contains("webp")) return "webp";
        if (m.contains("heic") || m.contains("heif")) return "heic";
        return "jpg";
    }

    private JSObject copyAll(List<Uri> uris, String text, String fallbackType) {
        JSObject data = new JSObject();
        JSArray files = new JSArray();
        File dir = new File(getContext().getCacheDir(), "sharein");
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) f.delete();
        dir.mkdirs();
        ContentResolver cr = getContext().getContentResolver();
        int n = 0;
        for (Uri uri : uris) {
            if (n >= MAX_FILES) break;
            try {
                String mime = cr.getType(uri);
                if (mime == null || !mime.startsWith("image/")) mime = (fallbackType != null && fallbackType.startsWith("image/") && !fallbackType.endsWith("/*")) ? fallbackType : "image/jpeg";
                File out = new File(dir, n + "." + extOf(mime));
                long total = 0;
                try (InputStream in = cr.openInputStream(uri); OutputStream os = new FileOutputStream(out)) {
                    if (in == null) continue;
                    byte[] buf = new byte[65536];
                    int r;
                    while ((r = in.read(buf)) > 0) {
                        total += r;
                        if (total > MAX_BYTES) throw new java.io.IOException("too large");
                        os.write(buf, 0, r);
                    }
                } catch (Exception e) {
                    out.delete();
                    continue;
                }
                JSObject f = new JSObject();
                f.put("path", out.getAbsolutePath());
                f.put("name", out.getName());
                f.put("mime", mime);
                files.put(f);
                n++;
            } catch (Exception e) {
                // skip this one
            }
        }
        data.put("files", files);
        if (text != null) data.put("text", text);
        return data;
    }

    @PluginMethod
    public void getPending(PluginCall call) {
        JSObject out;
        synchronized (lock) {
            out = pending;
            pending = null;
        }
        call.resolve(out == null ? new JSObject() : out);
    }

    @PluginMethod
    public void readFile(PluginCall call) {
        String path = call.getString("path", "");
        File dir = new File(getContext().getCacheDir(), "sharein");
        try {
            File f = new File(path).getCanonicalFile();
            if (!f.getPath().startsWith(dir.getCanonicalPath() + File.separator) || !f.isFile()) {
                call.reject("That photo isn't available.", "BAD_PATH");
                return;
            }
            ByteArrayOutputStream bos = new ByteArrayOutputStream((int) Math.min(f.length(), MAX_BYTES));
            try (InputStream in = new FileInputStream(f)) {
                byte[] buf = new byte[65536];
                int r;
                while ((r = in.read(buf)) > 0) bos.write(buf, 0, r);
            }
            JSObject res = new JSObject();
            res.put("data", Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP));
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Couldn't read that photo.", "READ_FAILED");
        }
    }

    // Decodes the base64 JPEG into cache/shareout/plate.jpg (overwritten); null if it can't be written.
    private Uri writePlate(String b64) {
        try {
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            if (bytes.length == 0) return null;
            File dir = new File(getContext().getCacheDir(), "shareout");
            dir.mkdirs();
            File f = new File(dir, "plate.jpg");
            try (OutputStream os = new FileOutputStream(f)) {
                os.write(bytes);
            }
            return FileProvider.getUriForFile(getContext(), "com.fntc2014.slabplates.fileprovider", f);
        } catch (Exception e) {
            return null;
        }
    }

    @PluginMethod
    public void openNummaria(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith("nummaria://")) {
            call.reject("Not a Nummaria link.", "BAD_URL");
            return;
        }
        try {
            getContext().getPackageManager().getPackageInfo(NUMMARIA, 0);
        } catch (Exception e) {
            call.reject("Nummaria isn't installed.", "NOT_INSTALLED");
            return;
        }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.setPackage(NUMMARIA);
            String image = call.getString("image");
            if (image != null && !image.isEmpty()) {
                Uri plate = writePlate(image);
                if (plate != null) {
                    // setData only (no type) so the VIEW filter still matches
                    i.putExtra(Intent.EXTRA_STREAM, plate);
                    i.setClipData(ClipData.newRawUri("plate", plate));
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Nummaria isn't installed.", "NOT_INSTALLED");
        }
    }
}
