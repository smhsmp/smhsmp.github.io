package fr.smhsmp.launcher;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.function.Consumer;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Connexion Microsoft par code (le mot de passe est tapé chez Microsoft, jamais dans l'appli),
 * puis lecture du gamertag Xbox. Aucun jeton n'est enregistré.
 */
public class Connexion implements Runnable {
    static String LOGIN = "https://login.microsoftonline.com/consumers/oauth2/v2.0";
    static String XBL = "https://user.auth.xboxlive.com/user/authenticate";
    static String XSTS = "https://xsts.auth.xboxlive.com/xsts/authorize";

    private final String clientId;
    private final Consumer<JSONObject> page;
    private volatile boolean annule;

    Connexion(String clientId, Consumer<JSONObject> page) {
        this.clientId = clientId;
        this.page = page;
    }

    void annuler() {
        annule = true;
    }

    private static final class Reponse {
        int code;
        JSONObject json;
    }

    private static Reponse envoyer(String url, String type, String corps) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(15000);
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", type);
        c.setRequestProperty("Accept", "application/json");
        try (OutputStream o = c.getOutputStream()) {
            o.write(corps.getBytes("UTF-8"));
        }
        Reponse r = new Reponse();
        r.code = c.getResponseCode();
        ByteArrayOutputStream s = new ByteArrayOutputStream();
        try (InputStream i = r.code < 400 ? c.getInputStream() : c.getErrorStream()) {
            byte[] t = new byte[4096];
            for (int n; i != null && (n = i.read(t)) > 0; ) s.write(t, 0, n);
        }
        String texte = s.toString("UTF-8").trim();
        r.json = texte.startsWith("{") ? new JSONObject(texte) : new JSONObject();
        return r;
    }

    private static String formulaire(String... paires) throws Exception {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < paires.length; i += 2) {
            if (i > 0) b.append('&');
            b.append(paires[i]).append('=').append(URLEncoder.encode(paires[i + 1], "UTF-8"));
        }
        return b.toString();
    }

    private void dire(String etape, String... paires) {
        if (annule) return;
        try {
            JSONObject m = new JSONObject().put("etape", etape);
            for (int i = 0; i < paires.length; i += 2) m.put(paires[i], paires[i + 1]);
            page.accept(m);
        } catch (Exception ignore) {
        }
    }

    @Override
    public void run() {
        try {
            String type = "application/x-www-form-urlencoded";
            Reponse code = envoyer(LOGIN + "/devicecode", type,
                    formulaire("client_id", clientId, "scope", "XboxLive.signin"));
            if (code.code != 200) {
                dire("erreur", "message", "Microsoft a refusé l'identifiant de l'application.");
                return;
            }
            dire("code", "code", code.json.getString("user_code"), "lien", code.json.getString("verification_uri"));
            long attente = code.json.optInt("interval", 5) * 1000L;
            long fin = System.currentTimeMillis() + code.json.optInt("expires_in", 900) * 1000L;
            String jeton = null;
            while (jeton == null) {
                Thread.sleep(attente);
                if (annule) return;
                if (System.currentTimeMillis() > fin) {
                    dire("erreur", "message", "Le code a expiré, recommence.");
                    return;
                }
                Reponse r;
                try {
                    r = envoyer(LOGIN + "/token", type, formulaire(
                            "grant_type", "urn:ietf:params:oauth:grant-type:device_code",
                            "client_id", clientId, "device_code", code.json.getString("device_code")));
                } catch (java.io.IOException coupure) {
                    continue; // l'appli est passée en arrière-plan : on réessaie
                }
                if (r.code == 200) jeton = r.json.getString("access_token");
                else if ("slow_down".equals(r.json.optString("error"))) attente += 5000;
                else if (!"authorization_pending".equals(r.json.optString("error"))) {
                    dire("erreur", "message", "Connexion refusée ou annulée.");
                    return;
                }
            }
            Reponse xbl = envoyer(XBL, "application/json", new JSONObject()
                    .put("Properties", new JSONObject().put("AuthMethod", "RPS")
                            .put("SiteName", "user.auth.xboxlive.com").put("RpsTicket", "d=" + jeton))
                    .put("RelyingParty", "http://auth.xboxlive.com").put("TokenType", "JWT").toString());
            Reponse xsts = envoyer(XSTS, "application/json", new JSONObject()
                    .put("Properties", new JSONObject().put("SandboxId", "RETAIL")
                            .put("UserTokens", new JSONArray().put(xbl.json.getString("Token"))))
                    .put("RelyingParty", "http://xboxlive.com").put("TokenType", "JWT").toString());
            if (xsts.code != 200) {
                dire("erreur", "message", "Ce compte Microsoft n'a pas de profil Xbox utilisable.");
                return;
            }
            dire("connecte", "gamertag", xsts.json.getJSONObject("DisplayClaims")
                    .getJSONArray("xui").getJSONObject(0).getString("gtg"));
        } catch (Exception e) {
            dire("erreur", "message", "Connexion impossible, vérifie internet.");
        }
    }
}
