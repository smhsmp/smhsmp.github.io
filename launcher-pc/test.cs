using System;
class T {
    static void Main() {
        var a = ServersDat.Ajouter(null, "A", "a.example");
        var b = ServersDat.Ajouter(a, "B", "b.example");
        Console.WriteLine(BitConverter.ToString(b).Replace("-", ""));
        Console.WriteLine(ServersDat.Ajouter(b, "B", "b.example") == null);
    }
}
