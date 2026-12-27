// Köşe renkli, düz gölgeli yüzey: mahalle, araçlar ve insanlar hep bununla çizilir.
// COLOR.rgb renk (sRGB), COLOR.a parlaklık · TEXCOORD0: x lamba ışığı ya da kemik no, y ışıma, z ışıma eşiği, w rüzgârda salınma · NORMAL.w desen no
Shader "Mahalle/Yuzey"
{
    Properties
    {
        [Toggle(_KEMIK)] _Kemik ("Kemikli", Float) = 0
    }
    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        HLSLINCLUDE
        #include "Ortak.hlsl"
        CBUFFER_START(UnityPerMaterial)
        float _Kemik;
        CBUFFER_END
        #if defined(_KEMIK)
        float4x4 _Kemikler[16];
        float4 _Nesne;          // x: üzerine düşen lamba ışığı, y: parlama (vurulunca), z: saydamlık yok, w: boş
        #endif

        struct Girdi
        {
            float4 konum : POSITION;
            float4 normal : NORMAL;
            half4 renk : COLOR;
            half4 ek : TEXCOORD0;
        };

        void Yerlestir(Girdi v, out float3 w, out half3 n)
        {
            float3 k = v.konum.xyz;
            float3 nn = v.normal.xyz;
            #if defined(_KEMIK)
            // göz kapağı: ışımasız ama eşiği olan köşeler ara sıra aşağı iner (w: iniş payı, z: kişinin kırpma zamanı)
            float kp = v.ek.z * 7.3 + 2.4, kt = frac((_Time.y + v.ek.z * 53.0) / kp) * kp;
            k.y -= (v.ek.y < 0.002 && v.ek.z > 0.4) ? v.ek.w * 0.1 * saturate(1 - abs(kt - 0.1) * 10) : 0;
            float4x4 m = _Kemikler[(int)(v.ek.x * 255.0 + 0.5)];
            k = mul(m, float4(k, 1)).xyz;
            nn = mul((float3x3)m, nn);
            #endif
            w = TransformObjectToWorld(k);
            #if !defined(_KEMIK)
            float s = v.ek.w;
            if (s > 0.004)
            {
                float f = _Time.y * 1.6 + w.x * 0.31 + w.z * 0.23;
                w.xz += s * float2(sin(f), cos(f * 0.83)) * 0.22;
            }
            #endif
            n = normalize(TransformObjectToWorldNormal(nn));
        }
        ENDHLSL

        Pass
        {
            Name "Boya"
            Tags { "LightMode" = "UniversalForward" }
            Cull Back ZWrite On
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Kose
            #pragma fragment Piksel
            #pragma shader_feature_local _KEMIK
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH

            struct Ara
            {
                float4 poz : SV_POSITION;
                float3 w : TEXCOORD0;
                half3 n : TEXCOORD1;
                half4 renk : TEXCOORD2;   // a: parlaklık
                half4 isik : TEXCOORD3;   // rgb: dolgu + lamba, a: desen no
                half3 isima : TEXCOORD4;
            };

            Ara Kose(Girdi v)
            {
                Ara o;
                half3 n;
                Yerlestir(v, o.w, n);
                o.poz = TransformWorldToHClip(o.w);
                o.n = n;
                half3 alb = Dogrusal(v.renk.rgb);
                o.renk = half4(alb, v.renk.a);
                half lamba;
                half parla = 0, desen = 0;
                #if defined(_KEMIK)
                lamba = _Nesne.x * (0.55h + 0.45h * n.y);
                parla = _Nesne.y;
                #else
                lamba = v.ek.x * 2;
                float dn = floor(v.normal.w * 127.0 + 0.5);
                desen = dn < 20.0 ? dn : 0.0;
                #endif
                o.isik = half4(Dolgu(n) + _LambaRenk.rgb * lamba, desen);
                // ışıma eşiği: 0 her zaman · <0.022 hava kararınca kendi renginde · <0.045 dükkân ışığı · üstü pencere, sırayla yanar
                half3 e = 0;
                if (v.ek.y > 0.004 && _Pencere.x >= v.ek.z)
                {
                    half t = frac(v.ek.z * 37.0h);
                    half3 pr = t < 0.72h ? half3(1.0h, 0.6h, 0.24h) : t < 0.96h ? half3(1.0h, 0.78h, 0.5h) : half3(0.45h, 0.62h, 1.0h);
                    pr = v.ek.z > 0.045h ? pr * (0.55h + 0.45h * frac(v.ek.z * 91.0h)) : v.ek.z > 0.022h ? half3(1.0h, 0.7h, 0.36h) * (0.35h + alb) : alb;
                    e = pr * v.ek.y * 3.4h;
                }
                o.isima = e + parla;
                return o;
            }

            // Doku yerine dünya konumundan çizilen ucuz desenler; piksel boyu büyüdükçe (uzakta) silinir.
            float Kr(float2 p) { p = frac(p * float2(123.34, 345.45)); p += dot(p, p + 34.345); return frac(p.x * p.y); }
            float Gr(float2 p) { float2 t = floor(p), f = frac(p); f = f * f * (3 - 2 * f); return lerp(lerp(Kr(t), Kr(t + float2(1, 0)), f.x), lerp(Kr(t + float2(0, 1)), Kr(t + float2(1, 1)), f.x), f.y); }
            half Derz(float x, float g, float k) { return saturate(1 - (abs(frac(x + 0.5) - 0.5) - k) / max(g, 0.03)) * saturate(1.5 - g * 3); }
            half3 Desenle(half3 c, half d, float3 w, half3 n, float3 g)
            {
                bool yan = abs(n.x) > abs(n.z);
                float a = yan ? w.z : w.x, ga = yan ? g.z : g.x, gx = max(g.x, g.z);
                if (d < 1.5h) // kiremit
                {
                    float r = w.y * 4.6, q = a * 3.3;
                    half s = saturate(1.7 - max(g.y * 4.6, ga * 3.3) * 2.2), o = abs(frac(q) * 2 - 1);
                    return c * (1 + s * ((Kr(floor(float2(q, r))) - 0.5) * 0.2 - 0.32 * saturate(1 - frac(r) * 5) - 0.18 * o * o));
                }
                if (d < 2.5h) // kaldırım karosu
                {
                    float2 q = w.xz * 2.2;
                    half l = max(Derz(q.x, g.x * 2.2, 0.03), Derz(q.y, g.z * 2.2, 0.03));
                    return c * (1 + (Kr(floor(q)) - 0.5) * 0.13 * saturate(1.6 - gx * 4.4) - 0.24 * l);
                }
                if (d < 3.5h) // ahşap kaplama
                {
                    float r = n.y > 0.7h ? w.z * 4 : w.y * 5, gr = n.y > 0.7h ? g.z * 4 : g.y * 5, t = floor(r);
                    return c * (1 + (Kr(float2(t, floor(a * 0.4 + t * 0.37))) - 0.5) * 0.16 * saturate(1.6 - gr * 2) - 0.34 * Derz(r, gr, 0.05));
                }
                if (d < 4.5h) // Arnavut kaldırımı
                {
                    float2 q = w.xz * 4.4; float t = floor(q.y); q.x += 0.5 * (t - 2 * floor(t * 0.5));
                    float2 f = abs(frac(q) - 0.5); half s = saturate(1.6 - gx * 7);
                    return c * (1 + s * ((Kr(floor(q)) - 0.5) * 0.36 - 0.42 * smoothstep(0.34, 0.5, max(f.x, f.y))) + (Gr(w.xz * 0.3) - 0.5) * 0.16);
                }
                if (d < 5.5h) return c * (1 + (Kr(floor(w.xz * 13)) - 0.5) * 0.17 * saturate(1.6 - gx * 18) + (Gr(w.xz * 0.42) - 0.5) * 0.22); // asfalt
                if (d < 6.5h) // çim
                {
                    half b = Gr(w.xz * 0.5) - 0.5, s = saturate(1.6 - gx * 11);
                    return c * (1 + half3(0.34, 0.24, 0.1) * b + s * (Kr(floor(w.xz * float2(9, 7))) - 0.5) * 0.26);
                }
                if (d < 7.5h) // tuğla
                {
                    float r = w.y * 7, t = floor(r), q = a * 3.2 + 0.5 * (t - 2 * floor(t * 0.5));
                    half l = max(Derz(r, g.y * 7, 0.07), Derz(q, ga * 3.2, 0.035));
                    return lerp(c * (1 + (Kr(float2(floor(q), t)) - 0.5) * 0.24 * saturate(1.6 - g.y * 14)), c * 0.6 + 0.16, l * 0.6);
                }
                if (d < 8.5h) return c * (1 - 0.24 * saturate(1.5 - ga * 10) * (sin(a * 24) * 0.5 + 0.5)); // oluklu sac
                if (d < 9.5h) return c * (1 + (Gr(float2(a, w.y) * 0.8) - 0.5) * 0.12); // sıva
                if (d < 10.5h) return c * (1 + (Gr(w.xz * 0.7) - 0.5) * 0.2 + (Kr(floor(w.xz * 11)) - 0.5) * 0.12 * saturate(1.6 - gx * 15)); // kum, toprak
                float ty = w.y * 3.1, tt = floor(ty), tq = a * 1.9 + 0.5 * (tt - 2 * floor(tt * 0.5)); // taş duvar
                return c * (1 + (Kr(float2(floor(tq), tt)) - 0.5) * 0.26 - 0.3 * max(Derz(ty, g.y * 3.1, 0.05), Derz(tq, ga * 1.9, 0.03)));
            }

            half4 Piksel(Ara i) : SV_Target
            {
                half3 n = normalize(i.n);
                Light g = GetMainLight(TransformWorldToShadowCoord(i.w));
                half3 gun = g.color * g.shadowAttenuation, alb = i.renk.rgb;
                #if defined(_KEMIK)
                half dik = saturate(dot(n, g.direction) * 0.82h + 0.18h);
                #else
                half dik = saturate(dot(n, g.direction));
                float3 gw = fwidth(i.w);
                if (i.isik.a > 0.5h) alb = Desenle(alb, i.isik.a, i.w, n, gw);
                #endif
                half p = i.renk.a;
                #if !defined(_KEMIK) // kar yukarı bakan yüzeyde birikir, yağmur rengi koyultup parlatır
                if (_Hava.x + _Hava.y > 0.01)
                {
                    half ust = saturate(n.y * 2.6h - 1.1h), isl = _Hava.y * saturate(n.y * 1.3h);
                    alb *= 1 - 0.36h * isl;
                    p = max(p, isl * 0.42h);
                    half ka = saturate(_Hava.x * 1.7h - 0.7h * Gr(i.w.xz * 0.9)) * ust;
                    alb = lerp(alb, half3(0.8h, 0.85h, 0.94h), ka);
                    p *= 1 - ka;
                }
                #endif
                half3 c = alb * (i.isik.rgb + gun * dik + Far(i.w, n));
                if (p > 0.01h)
                {
                    float3 v = normalize(_WorldSpaceCameraPos - i.w);
                    half f = 1 - saturate(dot(n, (half3)v));
                    half3 r = reflect(-(half3)v, n);
                    half k = p * (0.1h + 0.75h * f * f * f);
                    c = lerp(c, GokRengi(r) * (0.35h + 0.65h * saturate(r.y * 3 + 0.6h)), k);
                    c += gun * pow(saturate(dot(r, (half3)g.direction)), 48) * p * 0.9h;
                }
                #if defined(_KEMIK) // hafif kenar ışığı: kişiler ve araçlar arka plandan ayrışsın
                half ke = 1 - saturate(dot(n, normalize((half3)(_WorldSpaceCameraPos - i.w))));
                half kl = saturate(dot(alb, half3(0.3h, 0.59h, 0.11h)) * 2.4h); // koyu saç ve lastikte neredeyse yok
                c += (_OrtamUst.rgb * 0.7h + gun * 0.14h) * (ke * ke * ke) * 0.5h * kl;
                #endif
                c += i.isima;
                return half4(Sisle(c, i.w), 1);
            }
            ENDHLSL
        }

        Pass
        {
            Name "Golge"
            Tags { "LightMode" = "ShadowCaster" }
            Cull Back ZWrite On ZTest LEqual ColorMask 0
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Kose
            #pragma fragment Piksel
            #pragma shader_feature_local _KEMIK
            float3 _LightDirection;
            float4 Kose(Girdi v) : SV_POSITION
            {
                float3 w; half3 n;
                Yerlestir(v, w, n);
                float4 p = TransformWorldToHClip(ApplyShadowBias(w, n, _LightDirection));
                #if UNITY_REVERSED_Z
                p.z = min(p.z, UNITY_NEAR_CLIP_VALUE);
                #else
                p.z = max(p.z, UNITY_NEAR_CLIP_VALUE);
                #endif
                return p;
            }
            half4 Piksel() : SV_Target { return 0; }
            ENDHLSL
        }

        Pass
        {
            Name "Derinlik"
            Tags { "LightMode" = "DepthOnly" }
            Cull Back ZWrite On ColorMask R
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Kose
            #pragma fragment Piksel
            #pragma shader_feature_local _KEMIK
            float4 Kose(Girdi v) : SV_POSITION { float3 w; half3 n; Yerlestir(v, w, n); return TransformWorldToHClip(w); }
            half4 Piksel(float4 p : SV_POSITION) : SV_Target { return p.z; }
            ENDHLSL
        }
    }
}
