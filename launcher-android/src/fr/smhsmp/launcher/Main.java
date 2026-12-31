package fr.smhsmp.launcher;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;

/** La page de l'appli est dans assets/ ; cette classe lui donne accès au téléphone. */
public class Main extends Activity {
    private WebView vue;
    private volatile Connexion connexion;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        vue = new WebView(this);
        vue.setBackgroundColor(0xff0c0e18);
        WebSettings s = vue.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(100);
        vue.setWebViewClient(new WebViewClient() {
            // la page ne quitte jamais les fichiers de l'appli
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                ouvrir(r.getUrl().toString());
                return true;
            }
        });
        vue.addJavascriptInterface(new Pont(), "Android");
        setContentView(vue);
        vue.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onWindowFocusChanged(boolean actif) {
        super.onWindowFocusChanged(actif);
        if (actif) {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override
    public void onBackPressed() {
        vue.evaluateJavascript("window.retour && window.retour()", r -> {
            if (!"true".equals(r)) finish();
        });
    }

    private boolean ouvrir(String adresse) {
        if (!adresse.startsWith("https://") && !adresse.startsWith("minecraft://")) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(adresse)));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private void versLaPage(JSONObject message) {
        runOnUiThread(() -> vue.evaluateJavascript("window.microsoft(" + message + ")", null));
    }

    private class Pont {
        @JavascriptInterface
        public boolean ouvrir(String adresse) {
            return Main.this.ouvrir(adresse);
        }

        @JavascriptInterface
        public boolean minecraft() {
            Intent i = getPackageManager().getLaunchIntentForPackage("com.mojang.minecraftpe");
            if (i == null) return false;
            startActivity(i);
            return true;
        }

        @JavascriptInterface
        public void copier(String texte) {
            ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE))
                    .setPrimaryClip(ClipData.newPlainText("SMH SMP", texte));
        }

        @JavascriptInterface
        public void connecter(String clientId) {
            annuler();
            connexion = new Connexion(clientId, Main.this::versLaPage);
            new Thread(connexion).start();
        }

        @JavascriptInterface
        public void annuler() {
            if (connexion != null) connexion.annuler();
        }
    }
}
