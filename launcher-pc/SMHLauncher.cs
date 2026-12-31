using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Globalization;
using System.IO;
using System.Net;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("SMH Launcher")]
[assembly: AssemblyProduct("SMH Launcher")]
[assembly: AssemblyVersion("2.0.0.0")]

// liste des serveurs de Minecraft Java (NBT non compressé) : on ajoute une entrée sans toucher aux autres
public static class ServersDat
{
    static void Texte(MemoryStream s, string v)
    {
        byte[] b = Encoding.UTF8.GetBytes(v);
        s.WriteByte((byte)(b.Length >> 8)); s.WriteByte((byte)b.Length);
        s.Write(b, 0, b.Length);
    }
    static byte[] Octets(string nom, string ip)
    {
        var s = new MemoryStream();
        s.WriteByte(8); Texte(s, "name"); Texte(s, nom);
        s.WriteByte(8); Texte(s, "ip"); Texte(s, ip);
        s.WriteByte(0);
        return s.ToArray();
    }
    static int Trouver(byte[] a, byte[] b)
    {
        for (int i = 0; i + b.Length <= a.Length; i++)
        {
            int j = 0;
            while (j < b.Length && a[i + j] == b[j]) j++;
            if (j == b.Length) return i;
        }
        return -1;
    }
    // renvoie null si rien à changer
    public static byte[] Ajouter(byte[] ancien, string nom, string ip)
    {
        var entree = Octets(nom, ip);
        if (ancien == null || ancien.Length == 0)
        {
            var n = new MemoryStream();
            n.Write(new byte[] { 10, 0, 0, 9 }, 0, 4); Texte(n, "servers");
            n.Write(new byte[] { 10, 0, 0, 0, 1 }, 0, 5);
            n.Write(entree, 0, entree.Length);
            n.WriteByte(0);
            return n.ToArray();
        }
        var cle = new MemoryStream();
        cle.WriteByte(8); Texte(cle, "ip"); Texte(cle, ip);
        if (Trouver(ancien, cle.ToArray()) >= 0) return null;
        var liste = new MemoryStream();
        liste.WriteByte(9); Texte(liste, "servers");
        int p = Trouver(ancien, liste.ToArray());
        if (p < 0) throw new InvalidDataException("servers.dat illisible");
        p += (int)liste.Length;
        byte type = ancien[p];
        int nb = (ancien[p + 1] << 24) | (ancien[p + 2] << 16) | (ancien[p + 3] << 8) | ancien[p + 4];
        if (nb > 0 && type != 10) throw new InvalidDataException("servers.dat inattendu");
        nb++;
        var r = new MemoryStream();
        r.Write(ancien, 0, p);
        r.Write(new byte[] { 10, (byte)(nb >> 24), (byte)(nb >> 16), (byte)(nb >> 8), (byte)nb }, 0, 5);
        r.Write(entree, 0, entree.Length);
        r.Write(ancien, p + 5, ancien.Length - p - 5);
        return r.ToArray();
    }
}

public class Zone
{
    public RectangleF R;
    public Func<string> Texte;
    public Func<bool> Actif = () => true;
    public Action Clic;
    public string Style; // principal, verre, coin
    public float Taille;
}

public class Video { public string Id, Titre; public Image Image; }

public class Fenetre : Form
{
    const string SITE = "https://smhsmp.github.io/";
    const string DISCORD = "https://discord.gg/JTqfZQ7jvd";
    const float L = 1600, H = 900;
    DateTime? ouverture;
    string adresse = "", port = "19132", info = "";
    readonly Image logo, fond;
    Bitmap decor;
    readonly List<Zone> zones = new List<Zone>();
    readonly List<Zone> zonesVideos = new List<Zone>();
    readonly List<Video> videos = new List<Video>();
    Zone survol;
    float echelle = 1, dx, dy;
    bool plein = true;

    static Image Ressource(string nom) { return Image.FromStream(Assembly.GetExecutingAssembly().GetManifestResourceStream(nom)); }

    Zone Ajouter(float x, float y, float l, float h, string style, float taille, Func<string> texte, Action clic)
    {
        var z = new Zone { R = new RectangleF(x, y, l, h), Style = style, Taille = taille, Texte = texte, Clic = clic };
        zones.Add(z);
        return z;
    }

    public Fenetre()
    {
        Text = "SMH Launcher";
        AutoScaleMode = AutoScaleMode.None;
        BackColor = Color.FromArgb(14, 16, 26);
        DoubleBuffered = true; KeyPreview = true;
        try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
        logo = Ressource("logo.png"); fond = Ressource("fond.jpg");

        Ajouter(90, 540, 520, 104, "principal", 34, () => "JOUER", JouerJava);
        Ajouter(90, 660, 252, 68, "verre", 17, () => "Bedrock", JouerBedrock).Actif = () => Pret;
        Ajouter(358, 660, 252, 68, "verre", 17, () => "Copier l'adresse", delegate { Clipboard.SetText(adresse); Dire("Adresse copiée."); }).Actif = () => Pret;
        Ajouter(90, 744, 252, 68, "verre", 17, () => "Discord", delegate { Ouvrir(DISCORD); });
        Ajouter(358, 744, 252, 68, "verre", 17, () => "Le site", delegate { Ouvrir(SITE); });
        Ajouter(1396, 28, 52, 44, "coin", 15, () => "—", delegate { WindowState = FormWindowState.Minimized; });
        Ajouter(1458, 28, 52, 44, "coin", 15, () => plein ? "❐" : "□", Basculer);
        Ajouter(1520, 28, 52, 44, "coin", 15, () => "✕", Close);

        MouseMove += (s, e) => { var z = Sous(e.Location); if (z != survol) { survol = z; Cursor = z == null ? Cursors.Default : Cursors.Hand; Invalidate(); } };
        MouseClick += (s, e) => { if (e.Button == MouseButtons.Left) Lancer(Sous(e.Location)); };
        KeyDown += (s, e) =>
        {
            if (e.KeyCode == Keys.F11 || (e.KeyCode == Keys.Escape && plein)) Basculer();
            else if (e.KeyCode == Keys.Enter) Lancer(zones[0]);
        };
        Resize += delegate { Recalculer(); };

        var minuteur = new System.Windows.Forms.Timer(); minuteur.Interval = 1000;
        minuteur.Tick += delegate { Invalidate(); }; minuteur.Start();
        Shown += delegate { new Thread(Charger) { IsBackground = true }.Start(); };
        Mode();
    }

    void Mode()
    {
        WindowState = FormWindowState.Normal;
        if (plein)
        {
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.Manual;
            Bounds = Screen.FromControl(this).Bounds;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            var ecran = Screen.FromControl(this).WorkingArea;
            var l = ecran.Width * 3 / 4; var h = l * 9 / 16;
            Bounds = new Rectangle(ecran.X + (ecran.Width - l) / 2, ecran.Y + (ecran.Height - h) / 2, l, h);
        }
        Recalculer();
    }

    void Basculer() { plein = !plein; Mode(); }

    void Recalculer()
    {
        int w = ClientSize.Width, h = ClientSize.Height;
        if (w < 1 || h < 1) return;
        echelle = Math.Min(w / L, h / H);
        dx = (w - L * echelle) / 2; dy = (h - H * echelle) / 2;
        if (decor != null) decor.Dispose();
        decor = new Bitmap(w, h);
        using (var g = Graphics.FromImage(decor))
        {
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            var k = Math.Max(w / (float)fond.Width, h / (float)fond.Height);
            g.DrawImage(fond, (w - fond.Width * k) / 2, (h - fond.Height * k) / 2, fond.Width * k, fond.Height * k);
            using (var b = new SolidBrush(Color.FromArgb(70, 10, 12, 24))) g.FillRectangle(b, 0, 0, w, h);
            var bande = new Rectangle(0, 0, (int)(w * .62f) + 1, h);
            using (var d = new LinearGradientBrush(bande, Color.FromArgb(245, 12, 14, 24), Color.FromArgb(0, 12, 14, 24), 0f))
                g.FillRectangle(d, bande.X, 0, bande.Width - 1, h);
        }
        Invalidate();
    }

    Zone Sous(Point p)
    {
        var v = new PointF((p.X - dx) / echelle, (p.Y - dy) / echelle);
        foreach (var z in zones) if (z.R.Contains(v) && z.Actif()) return z;
        foreach (var z in zonesVideos) if (z.R.Contains(v)) return z;
        return null;
    }

    void Lancer(Zone z)
    {
        if (z == null) return;
        try { z.Clic(); } catch (Exception e) { Dire("Erreur : " + e.Message); }
    }

    void Dire(string t) { info = t; Invalidate(); }

    static GraphicsPath Arrondi(RectangleF r, float c)
    {
        var p = new GraphicsPath(); var d = c * 2;
        p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
        p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
        p.CloseFigure();
        return p;
    }

    static void Boite(Graphics g, RectangleF r, float c, Color fond, Color bord)
    {
        using (var p = Arrondi(r, c))
        {
            using (var b = new SolidBrush(fond)) g.FillPath(b, p);
            using (var s = new Pen(bord, 1.5f)) g.DrawPath(s, p);
        }
    }

    static void Ecrire(Graphics g, string t, float taille, FontStyle style, Color c, RectangleF r, StringAlignment h)
    {
        using (var f = new Font("Segoe UI", taille, style, GraphicsUnit.Pixel))
        using (var b = new SolidBrush(c))
        using (var sf = new StringFormat { Alignment = h, LineAlignment = StringAlignment.Center, Trimming = StringTrimming.EllipsisWord })
            g.DrawString(t, f, b, r, sf);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        var g = e.Graphics;
        if (decor != null) g.DrawImageUnscaled(decor, 0, 0);
        g.TranslateTransform(dx, dy); g.ScaleTransform(echelle, echelle);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;

        var k = Math.Min(420f / logo.Width, 290f / logo.Height);
        g.DrawImage(logo, 90, 36, logo.Width * k, logo.Height * k);

        var or = Color.FromArgb(255, 197, 58); var pale = Color.FromArgb(190, 196, 215);
        var reste = ouverture.HasValue ? ouverture.Value - DateTime.UtcNow : TimeSpan.Zero;
        if (reste.TotalSeconds > 0)
        {
            Ecrire(g, "OUVERTURE DANS", 19, FontStyle.Bold, pale, new RectangleF(90, 362, 520, 30), StringAlignment.Near);
            var n = new[] { reste.Days, reste.Hours, reste.Minutes, reste.Seconds };
            var noms = new[] { "JOURS", "HEURES", "MIN", "SEC" };
            for (int i = 0; i < 4; i++)
            {
                var r = new RectangleF(90 + i * 133, 400, 121, 108);
                Boite(g, r, 16, Color.FromArgb(150, 20, 22, 36), Color.FromArgb(50, 255, 255, 255));
                Ecrire(g, n[i].ToString("00"), 48, FontStyle.Bold, or, new RectangleF(r.X, r.Y + 6, r.Width, 66), StringAlignment.Center);
                Ecrire(g, noms[i], 14, FontStyle.Bold, pale, new RectangleF(r.X, r.Y + 72, r.Width, 24), StringAlignment.Center);
            }
        }
        else
        {
            var t = !ouverture.HasValue ? "Serveur survie Java et Bedrock" : adresse == "" ? "Le serveur est ouvert !\nL'adresse arrive bientôt." : "Le serveur est ouvert !";
            Ecrire(g, t, 32, FontStyle.Bold, Color.White, new RectangleF(90, 380, 640, 120), StringAlignment.Near);
        }

        foreach (var z in zones) Dessiner(g, z);
        Ecrire(g, info, 17, FontStyle.Regular, Color.White, new RectangleF(90, 820, 700, 30), StringAlignment.Near);
        Ecrire(g, "Serveur indépendant, non affilié à Mojang ni à Microsoft.  •  Échap : fenêtre  •  F11 : plein écran", 14, FontStyle.Regular, pale, new RectangleF(90, 858, 900, 26), StringAlignment.Near);

        if (videos.Count > 0)
        {
            Ecrire(g, "DERNIÈRES VIDÉOS", 19, FontStyle.Bold, Color.White, new RectangleF(968, 500, 500, 30), StringAlignment.Near);
            for (int i = 0; i < videos.Count; i++)
            {
                var v = videos[i]; var z = zonesVideos[i];
                var r = z.R;
                if (z == survol) r.Offset(0, -8);
                using (var p = Arrondi(r, 18))
                {
                    var etat = g.Save();
                    g.SetClip(p);
                    using (var b = new SolidBrush(Color.FromArgb(235, 20, 22, 36))) g.FillRectangle(b, r);
                    if (v.Image != null)
                    {
                        // vignette verticale : on garde le centre
                        float sl = Math.Min(v.Image.Width, v.Image.Height * r.Width / r.Height);
                        g.DrawImage(v.Image, r, new RectangleF((v.Image.Width - sl) / 2, 0, sl, v.Image.Height), GraphicsUnit.Pixel);
                    }
                    var bas = new RectangleF(r.X, r.Bottom - 100, r.Width, 100);
                    using (var b = new SolidBrush(Color.FromArgb(215, 12, 14, 24))) g.FillRectangle(b, bas);
                    Ecrire(g, v.Titre, 15, FontStyle.Bold, Color.White, new RectangleF(bas.X + 10, bas.Y + 8, bas.Width - 20, 84), StringAlignment.Center);
                    g.Restore(etat);
                    using (var s = new Pen(z == survol ? or : Color.FromArgb(70, 255, 255, 255), z == survol ? 3 : 1.5f)) g.DrawPath(s, p);
                }
            }
        }
    }

    void Dessiner(Graphics g, Zone z)
    {
        bool actif = z.Actif(), dessus = z == survol && actif;
        var r = z.R;
        if (z.Style == "principal")
        {
            if (dessus) r.Offset(0, -3);
            for (int i = 4; i > 0; i--)
            {
                var halo = RectangleF.Inflate(r, i * 4, i * 4);
                using (var p = Arrondi(halo, 22 + i * 4))
                using (var b = new SolidBrush(Color.FromArgb(dessus ? 26 : 15, 255, 184, 40))) g.FillPath(b, p);
            }
            using (var p = Arrondi(r, 22))
            using (var b = new LinearGradientBrush(r, dessus ? Color.FromArgb(255, 226, 110) : Color.FromArgb(255, 207, 72), Color.FromArgb(245, 148, 28), 90f))
                g.FillPath(b, p);
            Ecrire(g, "▶  " + z.Texte(), z.Taille, FontStyle.Bold, Color.FromArgb(48, 28, 8), r, StringAlignment.Center);
            return;
        }
        var fondBouton = dessus ? Color.FromArgb(z.Texte() == "✕" ? 230 : 75, z.Texte() == "✕" ? Color.FromArgb(225, 60, 70) : Color.White) : Color.FromArgb(actif ? 130 : 80, z.Style == "coin" ? Color.Black : Color.FromArgb(40, 44, 68));
        Boite(g, r, z.Style == "coin" ? 12 : 18, fondBouton, Color.FromArgb(dessus ? 140 : 45, 255, 255, 255));
        Ecrire(g, z.Texte(), z.Taille, FontStyle.Bold, actif ? Color.White : Color.FromArgb(120, 125, 145), r, StringAlignment.Center);
    }

    static string Lire(string src, string nom)
    {
        var m = Regex.Match(src, nom + @"\s*=\s*(?:new Date\()?'([^']*)'");
        return m.Success ? m.Groups[1].Value : "";
    }

    void Plus_tard(Action a) { try { BeginInvoke(a); } catch { } }

    static WebClient Web() { var w = new WebClient(); w.Encoding = Encoding.UTF8; return w; }

    // date, adresse et port viennent de script.js du site
    void Charger()
    {
        try
        {
            ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072; // TLS 1.2
            string src;
            using (var w = Web()) src = w.DownloadString(SITE + "script.js");
            var date = DateTimeOffset.Parse(Lire(src, "OPEN"), CultureInfo.InvariantCulture).UtcDateTime;
            var a = Lire(src, "ADRESSE"); var p = Lire(src, "PORT_BEDROCK");
            Plus_tard(delegate
            {
                ouverture = date;
                if (Regex.IsMatch(a, @"^[A-Za-z0-9.\-]+(:\d{1,5})?$")) adresse = a;
                if (Regex.IsMatch(p, @"^\d{1,5}$")) port = p;
                Invalidate();
            });
        }
        catch { Plus_tard(delegate { Dire("Impossible de joindre le site. Vérifie ta connexion."); }); }
        try
        {
            string json;
            using (var w = Web()) json = w.DownloadString(SITE + "videos.json");
            var liste = new List<Video>();
            foreach (Match m in Regex.Matches(json, "\"id\"\\s*:\\s*\"([A-Za-z0-9_-]{6,20})\"\\s*,\\s*\"titre\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\""))
            {
                if (liste.Count == 3) break;
                var v = new Video { Id = m.Groups[1].Value, Titre = Regex.Replace(Regex.Unescape(m.Groups[2].Value), @"[\uD800-\uDFFF☀-➿️]", "").Trim() };
                try { using (var w = Web()) v.Image = Image.FromStream(new MemoryStream(w.DownloadData("https://i.ytimg.com/vi/" + v.Id + "/hqdefault.jpg"))); }
                catch { }
                liste.Add(v);
            }
            Plus_tard(delegate
            {
                for (int i = 0; i < liste.Count; i++)
                {
                    var id = liste[i].Id;
                    videos.Add(liste[i]);
                    zonesVideos.Add(new Zone { R = new RectangleF(968 + i * 188, 542, 172, 300), Clic = () => Ouvrir("https://www.youtube.com/watch?v=" + id) });
                }
                Invalidate();
            });
        }
        catch { }
    }

    bool Pret { get { return adresse != "" && ouverture.HasValue && DateTime.UtcNow >= ouverture.Value; } }

    static void Ouvrir(string cible) { Process.Start(new ProcessStartInfo(cible) { UseShellExecute = true }); }

    void JouerJava()
    {
        var message = "";
        if (Pret)
        {
            var dossier = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), ".minecraft");
            var fichier = Path.Combine(dossier, "servers.dat");
            try
            {
                var ancien = File.Exists(fichier) ? File.ReadAllBytes(fichier) : null;
                var neuf = ServersDat.Ajouter(ancien, "SMH SMP", adresse);
                if (neuf != null)
                {
                    Directory.CreateDirectory(dossier);
                    if (ancien != null) File.WriteAllBytes(fichier + ".smh-backup", ancien);
                    File.WriteAllBytes(fichier, neuf);
                }
                message = "SMH SMP est dans Multijoueur. ";
            }
            catch (Exception) { message = "Ajoute l'adresse à la main : " + adresse + ". "; }
        }
        foreach (var racine in new[] { Environment.GetEnvironmentVariable("ProgramFiles(x86)"), Environment.GetEnvironmentVariable("ProgramFiles") })
        {
            if (string.IsNullOrEmpty(racine)) continue;
            var exe = Path.Combine(racine, @"Minecraft Launcher\MinecraftLauncher.exe");
            if (File.Exists(exe)) { Ouvrir(exe); Dire(message + "Lancement de Minecraft..."); return; }
        }
        // version Microsoft Store / application Xbox
        Process.Start("explorer.exe", @"shell:AppsFolder\Microsoft.4297127D64EC6_8wekyb3d8bbwe!Minecraft");
        Dire(message + "Si Minecraft ne s'ouvre pas, lance-le à la main.");
    }

    void JouerBedrock()
    {
        var hote = adresse.Split(':')[0];
        Ouvrir("minecraft://?addExternalServer=" + Uri.EscapeDataString("SMH SMP") + "|" + hote + ":" + port);
        Dire("Sinon : Serveurs, Ajouter, adresse " + hote + ", port " + port);
    }

    [System.Runtime.InteropServices.DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    [STAThread]
    static void Main()
    {
        try { SetProcessDPIAware(); } catch { } // net sur les écrans à 125 % ou 150 %
        Application.EnableVisualStyles();
        Application.Run(new Fenetre());
    }
}
