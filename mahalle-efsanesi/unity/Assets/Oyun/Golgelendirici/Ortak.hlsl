// Bütün gölgelendiricilerin ortak ışık/sis/gök değerleri. Gok.cs her karede yazar.
#ifndef MAHALLE_ORTAK
#define MAHALLE_ORTAK
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

half4 _OrtamUst, _OrtamOrta, _OrtamAlt;   // gökten, ufuktan, yerden gelen dolgu ışığı
half4 _GokUst, _GokUfuk, _GokGunes;       // gök renkleri; _GokGunes: güneşin çevresi
half4 _SisRenk, _SisGunes;
float4 _SisVeri;                          // x: yoğunluk, y: yükseklik düşümü, z: en çok sis
float4 _GunYon;                           // güneş (gece ay) yönü, w: 1 gündüz
half4 _LambaRenk;                         // sokak lambalarının rengi × açıklığı
float4 _Pencere;                          // x: yanan pencere oranı, y: gece 0..1
float4 _FarKonum, _FarYon;                // oyuncunun farı; _FarYon.w koni kenarı
half4 _FarRenk;
float4 _Hava;                             // x: yerdeki kar, y: ıslaklık, z: yağış gücü, w: kar payı (Hava.cs)

half3 Dogrusal(half3 c) { return c * (c * (c * 0.305306011h + 0.682171111h) + 0.012522878h); }

half3 Dolgu(half3 n)
{
    half u = n.y;
    return lerp(_OrtamOrta.rgb, u > 0 ? _OrtamUst.rgb : _OrtamAlt.rgb, abs(u));
}

half3 GokRengi(float3 d)
{
    half u = saturate(d.y * 1.7);
    half3 c = lerp(_GokUfuk.rgb, _GokUst.rgb, 1 - (1 - u) * (1 - u));
    half g = saturate(dot(d, _GunYon.xyz));
    return c + _GokGunes.rgb * (pow(g, 5) * 0.35h + pow(g, 40) * 0.5h);
}

half3 Sisle(half3 c, float3 w)
{
    float3 v = w - _WorldSpaceCameraPos;
    float m = length(v);
    float f = m * _SisVeri.x;
    half s = 1 - exp(-f * f);
    s *= saturate(1.05 - w.y * _SisVeri.y) * (_SisVeri.z > 0 ? _SisVeri.z : 1);
    half g = saturate(dot(v / max(m, 0.001), _GunYon.xyz));
    return lerp(c, _SisRenk.rgb + _SisGunes.rgb * pow(g, 5), s);
}

// Motorun farı: tek spot ışık, bütün yüzeyler aynı değerleri okur.
half3 Far(float3 w, half3 n)
{
    float3 d = w - _FarKonum.xyz;
    float r2 = dot(d, d);
    float3 dn = d * rsqrt(max(r2, 0.01));
    half k = smoothstep(_FarYon.w, _FarYon.w + 0.16, dot(dn, _FarYon.xyz));
    return _FarRenk.rgb * (k * saturate(dot(n, -dn) * 0.6 + 0.4) / (1.0 + r2 * 0.016));
}
#endif
