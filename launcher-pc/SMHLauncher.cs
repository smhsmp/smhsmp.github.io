using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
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
[assembly: AssemblyVersion("1.0.0.0")]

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

public class Fenetre : Form
{
    const string SITE = "https://smhsmp.github.io/";
    const string DISCORD = "https://discord.gg/JTqfZQ7jvd";
    DateTime? ouverture;
    string adresse = "", port = "19132";
    readonly Label compte = new Label(), info = new Label();
    readonly Button java = new Button(), bedrock = new Button(), copier = new Button();

    Font Police(float taille) { return new Font("Segoe UI", taille, FontStyle.Bold); }

    void Bouton(Button b, string texte, int x, int y, int l, int h, Color fond, Action clic)
    {
        b.Text = texte; b.SetBounds(x, y, l, h);
        b.FlatStyle = FlatStyle.Flat; b.FlatAppearance.BorderColor = Color.FromArgb(42, 26, 28); b.FlatAppearance.BorderSize = 3;
        b.BackColor = fond; b.ForeColor = Color.FromArgb(42, 26, 28); b.Font = Police(h > 50 ? 15 : 11);
        b.Cursor = Cursors.Hand;
        b.Click += delegate { try { clic(); } catch (Exception e) { info.Text = "Erreur : " + e.Message; } };
        Controls.Add(b);
    }

    void Texte(Label l, int y, int h, float taille, Color c)
    {
        l.SetBounds(10, y, 500, h); l.TextAlign = ContentAlignment.MiddleCenter;
        l.Font = Police(taille); l.ForeColor = c; l.BackColor = Color.Transparent;
        Controls.Add(l);
    }

    public Fenetre()
    {
        Text = "SMH Launcher";
        AutoScaleDimensions = new SizeF(96, 96); AutoScaleMode = AutoScaleMode.Dpi;
        ClientSize = new Size(520, 610);
        FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false;
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(43, 45, 60);
        try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

        var logo = new PictureBox();
        logo.SetBounds(110, 14, 300, 216); logo.SizeMode = PictureBoxSizeMode.Zoom;
        logo.Image = Image.FromStream(Assembly.GetExecutingAssembly().GetManifestResourceStream("logo.png"));
        Controls.Add(logo);

        Texte(compte, 240, 62, 15, Color.FromArgb(255, 197, 58));
        var or = Color.FromArgb(255, 197, 58); var bleu = Color.FromArgb(83, 216, 210);
        Bouton(java, "JOUER (Java)", 60, 312, 400, 64, or, JouerJava);
        Bouton(bedrock, "JOUER (Bedrock)", 60, 388, 400, 52, or, JouerBedrock);
        Bouton(copier, "Copier l'adresse", 60, 452, 400, 40, bleu, delegate { Clipboard.SetText(adresse); info.Text = "Adresse copiée."; });
        Bouton(new Button(), "Discord", 60, 504, 194, 40, bleu, delegate { Ouvrir(DISCORD); });
        Bouton(new Button(), "Le site", 266, 504, 194, 40, bleu, delegate { Ouvrir(SITE); });
        Texte(info, 550, 40, 9, Color.White);
        var note = new Label(); Texte(note, 588, 18, 7.5f, Color.FromArgb(160, 162, 180));
        note.Text = "Serveur indépendant, non affilié à Mojang ni à Microsoft.";

        var minuteur = new System.Windows.Forms.Timer(); minuteur.Interval = 1000;
        minuteur.Tick += delegate { Afficher(); }; minuteur.Start();
        Shown += delegate { new Thread(Charger) { IsBackground = true }.Start(); };
        Afficher();
    }

    static string Lire(string src, string nom)
    {
        var m = Regex.Match(src, nom + @"\s*=\s*(?:new Date\()?'([^']*)'");
        return m.Success ? m.Groups[1].Value : "";
    }

    // date, adresse et port viennent de script.js du site
    void Charger()
    {
        try
        {
            ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072; // TLS 1.2
            string src;
            using (var w = new WebClient()) { w.Encoding = Encoding.UTF8; src = w.DownloadString(SITE + "script.js"); }
            var date = DateTimeOffset.Parse(Lire(src, "OPEN"), CultureInfo.InvariantCulture).UtcDateTime;
            var a = Lire(src, "ADRESSE"); var p = Lire(src, "PORT_BEDROCK");
            BeginInvoke((Action)delegate
            {
                ouverture = date;
                if (Regex.IsMatch(a, @"^[A-Za-z0-9.\-]+(:\d{1,5})?$")) adresse = a;
                if (Regex.IsMatch(p, @"^\d{1,5}$")) port = p;
                Afficher();
            });
        }
        catch
        {
            try { BeginInvoke((Action)delegate { info.Text = "Impossible de joindre le site. Vérifie ta connexion."; }); } catch { }
        }
    }

    bool Pret { get { return adresse != "" && ouverture.HasValue && DateTime.UtcNow >= ouverture.Value; } }

    void Afficher()
    {
        if (!ouverture.HasValue) compte.Text = "SMH SMP";
        else
        {
            var r = ouverture.Value - DateTime.UtcNow;
            compte.Text = r.TotalSeconds > 0
                ? string.Format("Ouverture dans\n{0} j  {1:00} h  {2:00} min  {3:00} s", r.Days, r.Hours, r.Minutes, r.Seconds)
                : adresse == "" ? "Le serveur est ouvert !\nL'adresse arrive bientôt." : "Le serveur est ouvert !";
        }
        bedrock.Enabled = copier.Enabled = Pret;
    }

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
            if (File.Exists(exe)) { Ouvrir(exe); info.Text = message + "Lancement de Minecraft..."; return; }
        }
        // version Microsoft Store / application Xbox
        Process.Start("explorer.exe", @"shell:AppsFolder\Microsoft.4297127D64EC6_8wekyb3d8bbwe!Minecraft");
        info.Text = message + "Si Minecraft ne s'ouvre pas, lance-le à la main.";
    }

    void JouerBedrock()
    {
        var hote = adresse.Split(':')[0];
        Ouvrir("minecraft://?addExternalServer=" + Uri.EscapeDataString("SMH SMP") + "|" + hote + ":" + port);
        info.Text = "Sinon : Serveurs, Ajouter, adresse " + hote + ", port " + port;
    }

    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.Run(new Fenetre());
    }
}
