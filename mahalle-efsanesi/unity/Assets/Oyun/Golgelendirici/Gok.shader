// Gök: saate göre renk, güneş, ay, yıldızlar ve düz kenarlı bulutlar.
Shader "Mahalle/Gok"
{
    SubShader
    {
        Tags { "Queue" = "Background" "RenderType" = "Background" "PreviewType" = "Skybox" "RenderPipeline" = "UniversalPipeline" }
        Cull Off ZWrite Off
        Pass
        {
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Kose
            #pragma fragment Piksel
            #include "Ortak.hlsl"
            float4 _AyYon;          // w: ay görünürlüğü
            half4 _GunesDaire;      // güneş dairesinin rengi
            float4 _BulutVeri;      // x: örtü, y: zaman, z: yıldız gücü
            half4 _BulutRenk, _BulutAlt;

            struct Ara { float4 poz : SV_POSITION; float3 d : TEXCOORD0; };
            Ara Kose(float4 k : POSITION) { Ara o; o.poz = TransformObjectToHClip(k.xyz); o.d = k.xyz; return o; }

            float H(float2 p) { p = frac(p * float2(123.34, 345.45)); p += dot(p, p + 34.345); return frac(p.x * p.y); }
            float G(float2 p)
            {
                float2 i = floor(p), f = frac(p);
                f = f * f * (3 - 2 * f);
                return lerp(lerp(H(i), H(i + float2(1, 0)), f.x), lerp(H(i + float2(0, 1)), H(i + float2(1, 1)), f.x), f.y);
            }

            half4 Piksel(Ara i) : SV_Target
            {
                float3 d = normalize(i.d);
                half3 c = GokRengi(d);
                // yıldızlar
                if (_BulutVeri.z > 0.01 && d.y > 0.0)
                {
                    float2 u = d.xz / (d.y + 0.35) * 46;
                    float2 h = floor(u);
                    float r = H(h);
                    float2 m = float2(H(h + 7.1), H(h + 3.7)) * 0.7 + 0.15;
                    float a = length(frac(u) - m);
                    c += step(0.78, r) * (1 - smoothstep(0.0, 0.09 * (0.4 + r), a)) * _BulutVeri.z * saturate(d.y * 4) * (0.6 + 0.4 * sin(_Time.y * (1 + r * 3) + r * 40));
                }
                // güneş ve ay
                float g = dot(d, _GunYon.xyz);
                c += _GunesDaire.rgb * smoothstep(0.99925, 0.9996, g) * _GunYon.w;
                float3 ay = _AyYon.xyz;
                float a2 = dot(d, ay);
                if (a2 > 0.99 && _AyYon.w > 0.01)
                {
                    float3 sag = normalize(cross(float3(0, 1, 0), ay));
                    float3 ust = cross(ay, sag);
                    float2 q = float2(dot(d, sag), dot(d, ust)) / 0.034;
                    float l = length(q);
                    float hilal = saturate((length(q - float2(0.45, 0.18)) - 0.86) * 16) * saturate((1 - l) * 22);
                    c += half3(1.0, 0.95, 0.82) * (hilal * 1.5 + saturate((1 - l) * 22) * 0.05 + exp(-l * 1.3) * 0.12) * _AyYon.w;
                }
                // bulutlar
                if (d.y > 0.015)
                {
                    float2 u = d.xz / (d.y + 0.16) * 1.15 + _BulutVeri.y * float2(0.012, 0.005);
                    float n = G(u * 1.6) * 0.58 + G(u * 3.7 + 9.2) * 0.28 + G(u * 8.9 + 3.1) * 0.14;
                    float o = 1 - _BulutVeri.x;
                    float y = smoothstep(o, o + 0.13, n) * saturate(d.y * 9 - 0.1);
                    float n2 = G((u + _GunYon.xz * 0.09) * 1.6) * 0.58 + G((u + _GunYon.xz * 0.09) * 3.7 + 9.2) * 0.28;
                    float isik = saturate((n - n2) * 2.4 + 0.72);
                    c = lerp(c, lerp(_BulutAlt.rgb, _BulutRenk.rgb, isik), y * (0.94 - 0.5 * _BulutVeri.z));
                }
                // ufkun altı: deniz/sis rengine düşer
                c = lerp(c, _SisRenk.rgb, saturate(-d.y * 14 + 0.12) * step(d.y, 0.01));
                return half4(c, 1);
            }
            ENDHLSL
        }
    }
}
