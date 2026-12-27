#!/bin/bash
# hazirla.sh <hedef Kod klasörü> : film kodunu oyunun kodu üstüne ekler (oyunun kendisi değişmez, yalnızca çekim derlemesi).
K=$(cd $(dirname $0) && pwd); O=$K/../../mahalle-efsanesi/unity/Assets/Oyun/Kod; mkdir -p $1; cp $K/*.cs $1/
sed -e 's/if (!Test.kamera \&\& !Acilis.acik) Kamera.Adim(dt);/if (!Test.kamera \&\& !Acilis.acik) Kamera.Adim(dt); else Film.Adim(G.dt);/' -e 's/Acilis.Kur();/Acilis.Kur(); Film.Kur();/' -e 's/Time.realtimeSinceStartup > 45/Time.realtimeSinceStartup > 900/' $O/Oyun.cs > $1/Oyun.cs
sed -e 's/float u = dt > 0 ? 1 - Mathf.Exp(-hiz \* dt) : 1; for (int i = 0; i < T.Length; i++) a\[i\]/son?.Invoke(T); &/' -e 's/public readonly Matrix4x4\[\] m = new Matrix4x4\[16\];/& public System.Action<Vector3[]> son;/' $O/Insan.cs > $1/Insan.cs
grep -c "Film.Adim" $1/Oyun.cs; grep -c "son?.Invoke" $1/Insan.cs
sed -e 's/if (dk\[i\] == null) return; var s = ds\[i\]; dv\[i\]/if (i == DENIZ || i == RUZGAR || i == CARSI || i == CIRIK || i == ARABA || i == YAGMUR) h *= Film.ortam; &/' -e 's/s.volume = q.duzey \* sesK \* (vurgu/s.volume = q.duzey * Film.mir * sesK * (vurgu/' $O/Ses.cs > $1/Ses.cs
grep -c "Film.ortam" $1/Ses.cs; grep -c "Film.mir" $1/Ses.cs
grep -c "Startup > 900" $1/Oyun.cs
