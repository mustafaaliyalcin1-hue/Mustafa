// Duman, toz, lamba halesi, fren izi, yol tarifi: yumuşak kenarlı renkli dörtgenler.
// TEXCOORD0.xy: -1..1 arası (kenar yumuşaklığı), z: 0 karışım, 1 eklemeli ışık, 2 lamba (gece yanar), w: >0 ise kameraya dönük boy (m)
Shader "Mahalle/Parca"
{
    SubShader
    {
        Tags { "RenderType" = "Transparent" "Queue" = "Transparent" "RenderPipeline" = "UniversalPipeline" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" }
            Cull Off ZWrite Off ZTest LEqual Offset -1, -1
            Blend One OneMinusSrcAlpha
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Kose
            #pragma fragment Piksel
            #include "Ortak.hlsl"
            struct Ara { float4 poz : SV_POSITION; float4 uv : TEXCOORD0; half4 c : COLOR; float3 w : TEXCOORD1; };
            Ara Kose(float4 k : POSITION, half4 renk : COLOR, float4 uv : TEXCOORD0)
            {
                Ara o;
                o.w = TransformObjectToWorld(k.xyz);
                if (uv.w > 0.0)
                {
                    float3 b = UNITY_MATRIX_V[0].xyz, u = UNITY_MATRIX_V[1].xyz, f = normalize(_WorldSpaceCameraPos - o.w);
                    o.w += (b * uv.x + u * uv.y) * uv.w + f * 0.35;
                }
                o.poz = TransformWorldToHClip(o.w);
                o.uv = uv;
                half3 a = Dogrusal(renk.rgb);
                if (uv.z < 0.5) { Light g = GetMainLight(); a *= Dolgu(half3(0, 1, 0)) + g.color * 0.6h + _LambaRenk.rgb * 0.12h; }
                else if (uv.z > 1.5) a *= _LambaRenk.rgb;
                o.c = half4(a, renk.a);
                return o;
            }
            half4 Piksel(Ara i) : SV_Target
            {
                half a = saturate(1 - dot(i.uv.xy, i.uv.xy));
                a = i.uv.z > 1.5 ? a * a * a * (0.3h + 0.7h * a * a * a) * i.c.a * 1.6h : a * a * i.c.a;
                half3 c = i.uv.z < 0.5 ? Sisle(i.c.rgb, i.w) : i.c.rgb * 2.0h;
                return half4(c * a, i.uv.z < 0.5 ? a : 0);
            }
            ENDHLSL
        }
    }
}
