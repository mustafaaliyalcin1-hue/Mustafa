// Tabelalardaki yazılar: yazı tipi dokusundan alfa. COLOR.a: gece ışıma gücü.
Shader "Mahalle/Yazi"
{
    Properties { _MainTex ("Yazi", 2D) = "white" {} }
    SubShader
    {
        Tags { "RenderType" = "Transparent" "Queue" = "Transparent-100" "RenderPipeline" = "UniversalPipeline" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" }
            Cull Back ZWrite Off ZTest LEqual Offset -1, -1
            Blend SrcAlpha OneMinusSrcAlpha
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Kose
            #pragma fragment Piksel
            #include "Ortak.hlsl"
            TEXTURE2D(_MainTex); SAMPLER(sampler_MainTex);
            struct Ara { float4 poz : SV_POSITION; float2 uv : TEXCOORD0; float3 w : TEXCOORD1; half3 c : TEXCOORD2; };
            Ara Kose(float4 k : POSITION, float3 n : NORMAL, half4 renk : COLOR, float2 uv : TEXCOORD0)
            {
                Ara o;
                o.w = TransformObjectToWorld(k.xyz);
                o.poz = TransformWorldToHClip(o.w);
                o.uv = uv;
                half3 a = Dogrusal(renk.rgb);
                Light g = GetMainLight();
                o.c = a * (Dolgu(n) + g.color * saturate(dot(n, g.direction)) * 0.85h + _Pencere.y * renk.a * 1.9h);
                return o;
            }
            half4 Piksel(Ara i) : SV_Target
            {
                half a = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, i.uv).a;
                clip(a - 0.02);
                return half4(Sisle(i.c, i.w), a);
            }
            ENDHLSL
        }
    }
}
