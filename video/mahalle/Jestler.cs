using System.Collections; using UnityEngine;
namespace Mahalle { public static partial class Film {
    static IEnumerator Jestler()
    {
        Sahne(-23, 12, 12); var a = Al("abi", -23, 5.9f, 0); G.k.saat = 12; string[] J_ = { "", "goster", "gosterSol", "gosterYan", "bel", "kavus", "omuz", "alin", "cene", "yalvar", "bekle", "yaz", "duduk", "kulak", "telefon", "cok", "egil", "bagla", "it", "konus" };
        var o = a.Yer; K(o + new Vector3(1.0f, 1.45f, 2.7f), o + new Vector3(0, 1.05f, 0), 36); dofUz = 0; yield return B(.4f);
        foreach (var j in J_) { a.jest = j == "konus" ? "" : j; if (j == "konus") a.konus = 3; Dur(); yield return B(.7f); if (ff == null) Ac("jest"); else Devam(); yield return null; yield return null; }
        Kapat();
    }
} }
