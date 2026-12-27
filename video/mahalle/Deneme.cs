using System.Collections; using UnityEngine;
namespace Mahalle { public static partial class Film {
    static IEnumerator Deneme()
    {
        Sahne(-23, 9, 9.2f); var abi = Al("abi", -23, 6.1f, Mathf.PI); var nuri = Al("nuri", -23, 4.4f, 0); Bakis(abi, nuri); yield return B(1.5f); Ikili(abi, nuri, 1); yield return null; Ac("deneme"); yield return B(1);
        yield return Soz(nuri, "Kadir seni soruyordu."); Omuz(nuri, abi, 1); yield return Soz(abi, "Ne diye?", .2f, "omuz"); Yuz(nuri, 18); yield return Soz(nuri, "Adınla.", .5f, "kavus"); Yuz(abi, -20); yield return Soz(abi, "Eyvah.", .6f, "alin"); Kapat();
    }
} }
