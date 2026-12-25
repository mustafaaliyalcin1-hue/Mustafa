// Köşe renkli, düz gölgeli yüzey: mahalle, araçlar ve insanlar hep bununla çizilir.
// COLOR.rgb renk (sRGB), COLOR.a parlaklık · TEXCOORD0: x lamba ışığı ya da kemik no, y ışıma, z ışıma eşiği, w rüzgârda salınma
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
            float3 normal : NORMAL;
            half4 renk : COLOR;
            half4 ek : TEXCOORD0;
        };

        void Yerlestir(Girdi v, out float3 w, out half3 n)
        {
            float3 k = v.konum.xyz;
            float3 nn = v.normal;
            #if defined(_KEMIK)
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
                half4 isik : TEXCOORD3;   // rgb: dolgu + lamba, a: boş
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
                half parla = 0;
                #if defined(_KEMIK)
                lamba = _Nesne.x * (0.55h + 0.45h * n.y);
                parla = _Nesne.y;
                #else
                lamba = v.ek.x * 2;
                #endif
                o.isik = half4(Dolgu(n) + _LambaRenk.rgb * lamba, 0);
                // ışıma eşiği: 0 her zaman · <0.022 hava kararınca kendi renginde · <0.045 dükkân ışığı · üstü pencere, sırayla yanar
                half3 e = 0;
                if (v.ek.y > 0.004 && _Pencere.x >= v.ek.z)
                {
                    half t = frac(v.ek.z * 37.0h);
                    half3 pr = t < 0.68h ? half3(1.0h, 0.62h, 0.26h) : t < 0.88h ? half3(1.0h, 0.8h, 0.55h) : half3(0.35h, 0.55h, 1.0h);
                    pr = v.ek.z > 0.045h ? pr * (0.55h + 0.45h * frac(v.ek.z * 91.0h)) : v.ek.z > 0.022h ? half3(1.0h, 0.7h, 0.36h) * (0.35h + alb) : alb;
                    e = pr * v.ek.y * 3.4h;
                }
                o.isima = e + parla;
                return o;
            }

            half4 Piksel(Ara i) : SV_Target
            {
                half3 n = normalize(i.n);
                Light g = GetMainLight(TransformWorldToShadowCoord(i.w));
                half dik = saturate(dot(n, g.direction));
                half3 gun = g.color * g.shadowAttenuation;
                half3 c = i.renk.rgb * (i.isik.rgb + gun * dik + Far(i.w, n));
                half p = i.renk.a;
                if (p > 0.01h)
                {
                    float3 v = normalize(_WorldSpaceCameraPos - i.w);
                    half f = 1 - saturate(dot(n, (half3)v));
                    half3 r = reflect(-(half3)v, n);
                    half k = p * (0.1h + 0.75h * f * f * f);
                    c = lerp(c, GokRengi(r) * (0.35h + 0.65h * saturate(r.y * 3 + 0.6h)), k);
                    c += gun * pow(saturate(dot(r, (half3)g.direction)), 48) * p * 0.9h;
                }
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
