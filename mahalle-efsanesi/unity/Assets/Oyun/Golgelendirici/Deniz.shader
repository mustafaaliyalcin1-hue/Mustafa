// Deniz: yumuşak dalga, gökyüzü yansıması, güneş parıltısı, kıyıda köpük.
Shader "Mahalle/Deniz"
{
    SubShader
    {
        Tags { "RenderType" = "Opaque" "Queue" = "Geometry+10" "RenderPipeline" = "UniversalPipeline" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" }
            Cull Back ZWrite On
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Kose
            #pragma fragment Piksel
            #include "Ortak.hlsl"
            half4 _DenizSig, _DenizDerin;
            float4 _Kiyi;   // x: kıyı çizgisinin z'si

            struct Ara { float4 poz : SV_POSITION; float3 w : TEXCOORD0; };
            float Dalga(float2 p, float t) { return sin(p.x * 0.16 + t * 0.9) * 0.09 + sin(p.y * 0.23 - t * 1.1 + p.x * 0.05) * 0.1 + sin((p.x + p.y) * 0.41 + t * 1.7) * 0.035; }
            Ara Kose(float4 k : POSITION)
            {
                Ara o;
                o.w = TransformObjectToWorld(k.xyz);
                o.w.y += Dalga(o.w.xz, _Time.y);
                o.poz = TransformWorldToHClip(o.w);
                return o;
            }
            float H(float2 p) { p = frac(p * float2(123.34, 345.45)); p += dot(p, p + 34.345); return frac(p.x * p.y); }
            float G(float2 p) { float2 i = floor(p), f = frac(p); f = f * f * (3 - 2 * f); return lerp(lerp(H(i), H(i + float2(1, 0)), f.x), lerp(H(i + float2(0, 1)), H(i + float2(1, 1)), f.x), f.y); }

            // Kıyıya uzaklık: mahallenin düz kıyısı ile Martı Adası'nın kıyısından yakın olanı (sayılar Harita.AdaUzak ile aynı).
            float Kiyida(float2 p)
            {
                float2 a = abs(p - float2(211, 330)) - float2(86, 60);
                float ada = length(max(a, 0)) + min(max(a.x, a.y), 0) - 37.8 + 4 * sin(p.x * 0.047 + 0.6) * cos(p.y * 0.052) + 2 * sin((p.x + p.y) * 0.11);
                return min(p.y - _Kiyi.x, max(ada, 0));
            }

            half4 Piksel(Ara i) : SV_Target
            {
                float t = _Time.y;
                float2 p = i.w.xz;
                float3 v = _WorldSpaceCameraPos - i.w;
                float m = length(v);
                v /= m;
                float e = 0.35, y = 1.0 / (1.0 + m * 0.012);
                float a = Dalga(p, t), bx = Dalga(p + float2(e, 0), t), bz = Dalga(p + float2(0, e), t);
                float ince = G(p * 1.3 + t * 0.5) - G(p * 1.3 + float2(0.4, 0.1) + t * 0.5);
                float ince2 = G(p * 1.7 - t * 0.4) - G(p * 1.7 + float2(0.1, 0.4) - t * 0.4);
                float3 n = normalize(float3(-(bx - a) / e * 1.6 + ince * 0.34 * y, 1, -(bz - a) / e * 1.6 + ince2 * 0.34 * y));
                half f = pow(1 - saturate(dot(n, v)), 4);
                float ky = Kiyida(p), uzak = saturate(ky / 42);
                half3 su = lerp(_DenizSig.rgb, _DenizDerin.rgb, uzak);
                Light g = GetMainLight();
                half3 c = su * (Dolgu(half3(n)) + g.color * saturate(dot(n, g.direction)) * 0.55);
                float3 r = reflect(-v, n);
                r.y = abs(r.y);
                c = lerp(c, GokRengi(r), 0.12 + 0.72 * f);
                c += g.color * pow(saturate(dot(r, g.direction)), 160) * 2.2;
                c += _LambaRenk.rgb * 0.05 * saturate(1 - uzak * 1.4);
                float kopuk = sin(ky * 1.15 - t * 0.9 + G(p * 0.35) * 5);
                c += half3(0.5, 0.52, 0.5) * smoothstep(0.86, 1.0, kopuk) * saturate(1 - ky / 13) * G(p * 2.3) * (Dolgu(half3(0, 1, 0)) + g.color * 0.6);
                c += Far(i.w, half3(n)) * su;
                return half4(Sisle(c, i.w), 1);
            }
            ENDHLSL
        }
    }
}
