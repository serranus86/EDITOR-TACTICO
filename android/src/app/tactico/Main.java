package app.tactico;
import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.*;
import java.io.*;
import java.util.*;

/** Abre el editor (incluido en la app) y le da acceso a archivos, cámara y guardado. */
public class Main extends Activity {
  static final String HOST = "appassets.androidplatform.net";
  WebView web; ValueCallback<Uri[]> picker; PermissionRequest asking;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    open();
  }
  void open() {
    web = new WebView(this); web.setBackgroundColor(0xff12291f); setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false); s.setAllowContentAccess(true); s.setTextZoom(100);
    web.addJavascriptInterface(new Host(), "AndroidHost");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl(); if (!HOST.equals(u.getHost())) return null;
        String p = u.getPath(); if (p == null || p.equals("/")) p = "/index.html";
        try { return new WebResourceResponse(mime(p), p.endsWith(".mp4") || p.endsWith(".png") || p.endsWith(".woff2") ? null : "utf-8", getAssets().open("www" + p)); }
        catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0])); }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { v.destroy(); open(); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picker != null) picker.onReceiveValue(null); picker = cb;
        String type = "*/*"; for (String a : p.getAcceptTypes()) if (a.startsWith("video/") || a.startsWith("image/")) { type = a; break; }
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type)
          .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
        try { startActivityForResult(i, 1); } catch (ActivityNotFoundException e) { picker = null; return false; }
        return true;
      }
      @Override public void onPermissionRequest(PermissionRequest r) {
        if (!HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
        List<String> need = new ArrayList<>();
        for (String x : r.getResources()) { String q = perm(x); if (q != null && checkSelfPermission(q) != PackageManager.PERMISSION_GRANTED) need.add(q); }
        asking = r; if (need.isEmpty()) answer(); else requestPermissions(need.toArray(new String[0]), 2);
      }
    });
    web.loadUrl("https://" + HOST + "/index.html");
  }
  static String perm(String r) { return r.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE) ? Manifest.permission.CAMERA : r.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE) ? Manifest.permission.RECORD_AUDIO : null; }
  void answer() {
    if (asking == null) return; List<String> ok = new ArrayList<>();
    for (String x : asking.getResources()) { String q = perm(x); if (q != null && checkSelfPermission(q) == PackageManager.PERMISSION_GRANTED) ok.add(x); }
    if (ok.isEmpty()) asking.deny(); else asking.grant(ok.toArray(new String[0])); asking = null;
  }
  @Override public void onRequestPermissionsResult(int c, String[] p, int[] g) { answer(); }
  @Override protected void onActivityResult(int c, int res, Intent d) {
    if (c != 1 || picker == null) return; Uri[] out = null;
    if (res == RESULT_OK && d != null) {
      ClipData k = d.getClipData();
      if (k != null) { out = new Uri[k.getItemCount()]; for (int i = 0; i < out.length; i++) out[i] = k.getItemAt(i).getUri(); }
      else if (d.getData() != null) out = new Uri[]{d.getData()};
    }
    picker.onReceiveValue(out); picker = null;
  }
  @Override public void onBackPressed() { moveTaskToBack(true); }
  static String mime(String p) {
    String e = p.substring(p.lastIndexOf('.') + 1);
    switch (e) { case "html": return "text/html"; case "js": return "text/javascript"; case "css": return "text/css"; case "png": return "image/png"; case "mp4": return "video/mp4"; case "woff2": return "font/woff2"; case "webmanifest": return "application/manifest+json"; default: return "application/octet-stream"; }
  }

  /** Guarda en Descargas lo que exporta el editor, por trozos. */
  class Host {
    class F { Uri uri; OutputStream out; String mime, err; }
    final Map<Integer, F> open = new HashMap<>(); int n = 0;
    @JavascriptInterface public synchronized int begin(String name, String mime) {
      F f = new F(); f.mime = mime == null || mime.isEmpty() ? "application/octet-stream" : mime;
      try {
        ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, f.mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Editor tactico"); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        f.uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v); f.out = getContentResolver().openOutputStream(f.uri);
      } catch (Exception e) { f.err = String.valueOf(e.getMessage()); }
      open.put(++n, f); return n;
    }
    @JavascriptInterface public synchronized void chunk(int id, String b64) {
      F f = open.get(id); if (f == null || f.err != null) return;
      try { f.out.write(Base64.decode(b64, Base64.DEFAULT)); } catch (Exception e) { f.err = String.valueOf(e.getMessage()); }
    }
    @JavascriptInterface public synchronized String end(int id, boolean share) {
      F f = open.remove(id); if (f == null) return "No se pudo guardar el archivo.";
      try { if (f.out != null) f.out.close(); } catch (Exception e) { f.err = String.valueOf(e.getMessage()); }
      if (f.err != null || f.uri == null) { if (f.uri != null) getContentResolver().delete(f.uri, null, null); return "No se pudo guardar. Comprueba que queda espacio libre en el móvil."; }
      ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); getContentResolver().update(f.uri, v, null, null);
      if (!share) return "Guardado en Descargas, carpeta Editor tactico";
      Intent i = new Intent(Intent.ACTION_SEND).setType(f.mime).putExtra(Intent.EXTRA_STREAM, f.uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
      i.setClipData(ClipData.newRawUri("", f.uri));
      runOnUiThread(() -> startActivity(Intent.createChooser(i, "Compartir"))); return "";
    }
  }
}
