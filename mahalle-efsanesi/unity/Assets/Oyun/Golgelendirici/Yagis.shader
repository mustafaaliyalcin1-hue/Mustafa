// Yağmur ve kar: kameranın çevresindeki kutuda sonsuz düşen taneler. Tek ağ, her şey köşe gölgelendiricide (Hava.cs).
// POSITION: 0..1 rastgele yer · TEXCOORD0: x yan (-1, 1), y alt/üst (0, 1), z sıra (0..1, yağış gücü kadarı görünür), w rastgele
Shader "Mahalle/Yagis"
{
    SubShader
    {
        Tags { "RenderType" = "Transparent" "Queue" = "Transparent+10" "RenderPipeline" = "UniversalPipeline" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" }
            Cull Off ZWrite Off ZTest LEqual
            Blend One OneMinusSrcAlpha
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Kose
            #pragma fragment Piksel
            #include "Ortak.hlsl"
            struct Ara { float4 poz : SV_POSITION; float3 uv : TEXCOORD0; half4 c : COLOR; };
            Ara Kose(float4 k : POSITION, float4 uv : TEXCOORD0)
            {
                Ara o;
                float kar = _Hava.w, r = uv.w;
                float3 kutu = float3(20, 13, 20);
                float hiz = lerp(17 + r * 5, 1.5 + r * 0.9, kar);
                float3 dus = float3(lerp(1.4, 0.5, kar), -hiz, lerp(0.6, 0.3, kar));
                float3 p = k.xyz * kutu + dus * _Time.y;
                p.xz += kar * float2(sin(_Time.y * (0.7 + r) + r * 40), cos(_Time.y * (0.6 + r * 0.8) + r * 23)) * 0.5;
                float3 m = _WorldSpaceCameraPos;
                p = m + (frac((p - m) / kutu) - 0.5) * kutu;
                float3 v = p - m;
                float u = length(v);
                float3 yan = normalize(cross(v, float3(0, 1, 0)) + 0.0001);
                float3 bak = v / max(u, 0.01);
                float3 ust = cross(yan, bak);
                float boy = lerp(0.2 + r * 0.14, 0.026 + r * 0.024, kar), en = lerp(0.0035 + u * 0.0005, boy, kar);
                float3 dik = kar > 0.5 ? ust : normalize(-dus);
                p += yan * (uv.x * en) + dik * ((uv.y * 2 - 1) * boy);
                float goster = step(uv.z, _Hava.z) * saturate((u - 0.9) * 1.5) * saturate((9.7 - u) * 0.5);
                o.poz = TransformWorldToHClip(p);
                if (goster < 0.004) o.poz = float4(2, 2, 2, 1);
                o.uv = float3(uv.x, uv.y * 2 - 1, kar);
                Light g = GetMainLight();
                half3 isik = _OrtamUst.rgb * 1.15h + g.color * 0.22h + _LambaRenk.rgb * 0.22h;
                o.c = half4(lerp(half3(0.72h, 0.8h, 0.9h), half3(1, 1, 1), kar) * isik, goster * lerp(0.4h, 0.92h, kar));
                return o;
            }
            half4 Piksel(Ara i) : SV_Target
            {
                half yag = (1 - i.uv.x * i.uv.x) * (1 - i.uv.y * i.uv.y), kar = saturate(1.5h - 1.5h * dot(i.uv.xy, i.uv.xy));
                half a = (i.uv.z > 0.5 ? kar : yag) * i.c.a;
                return half4(i.c.rgb * a, a);
            }
            ENDHLSL
        }
    }
}
