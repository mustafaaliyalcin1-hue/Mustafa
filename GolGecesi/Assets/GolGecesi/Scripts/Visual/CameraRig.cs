using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace GolGecesi
{
    /// TV (geniş) ve yakın kamera + post-processing (bloom, motion blur, renk düzeltme).
    public class CameraRig : MonoBehaviour
    {
        public Camera cam;
        public CamMode mode = CamMode.TV;
        public Volume volume;
        Vector3 vel;
        Vector3 lookPoint;
        float menuAngle;
        public bool menuOrbit = true;
        MotionBlur motionBlur;
        Bloom bloom;

        public static CameraRig Create()
        {
            var go = new GameObject("Kamera");
            go.tag = "MainCamera";
            var rig = go.AddComponent<CameraRig>();
            rig.cam = go.AddComponent<Camera>();
            rig.cam.clearFlags = CameraClearFlags.SolidColor;
            rig.cam.backgroundColor = new Color(0.03f, 0.04f, 0.08f);
            rig.cam.fieldOfView = 30f;
            rig.cam.nearClipPlane = 0.3f;
            rig.cam.farClipPlane = 600f;
            go.AddComponent<AudioListener>();
            var data = go.AddComponent<UniversalAdditionalCameraData>();
            data.renderPostProcessing = true;
            data.antialiasing = AntialiasingMode.FastApproximateAntialiasing;

            var vg = new GameObject("PostProcess");
            rig.volume = vg.AddComponent<Volume>();
            rig.volume.isGlobal = true;
            var profile = ScriptableObject.CreateInstance<VolumeProfile>();
            rig.bloom = profile.Add<Bloom>(true);
            rig.bloom.intensity.Override(0.9f);
            rig.bloom.threshold.Override(1.0f);
            rig.bloom.scatter.Override(0.65f);
            var tone = profile.Add<Tonemapping>(true);
            tone.mode.Override(TonemappingMode.ACES);
            var ca = profile.Add<ColorAdjustments>(true);
            ca.postExposure.Override(0.05f);
            ca.contrast.Override(18f);
            ca.saturation.Override(-10f);
            ca.colorFilter.Override(new Color(1f, 0.98f, 0.95f));
            var wb = profile.Add<WhiteBalance>(true);
            wb.temperature.Override(-6f);
            var vig = profile.Add<Vignette>(true);
            vig.intensity.Override(0.28f);
            vig.smoothness.Override(0.5f);
            rig.motionBlur = profile.Add<MotionBlur>(true);
            rig.motionBlur.intensity.Override(0.25f);
            rig.motionBlur.quality.Override(MotionBlurQuality.Low);
            rig.volume.sharedProfile = profile;
            rig.mode = GameData.Cam;
            return rig;
        }

        public void ApplyQuality(GfxLevel lv)
        {
            var data = cam.GetComponent<UniversalAdditionalCameraData>();
            data.renderPostProcessing = lv != GfxLevel.Dusuk;
            motionBlur.active = lv == GfxLevel.Yuksek;
            bloom.highQualityFiltering.Override(lv == GfxLevel.Yuksek);
            var urp = GraphicsSettings.currentRenderPipeline as UniversalRenderPipelineAsset;
            if (urp != null)
            {
                urp.renderScale = lv == GfxLevel.Dusuk ? 0.7f : lv == GfxLevel.Orta ? 0.85f : 1f;
                urp.shadowDistance = lv == GfxLevel.Dusuk ? 60f : lv == GfxLevel.Orta ? 110f : 160f;
                urp.msaaSampleCount = lv == GfxLevel.Yuksek ? 4 : 1;
            }
            if (StadiumBuilder.MainLight != null)
                StadiumBuilder.MainLight.shadows = lv == GfxLevel.Dusuk ? LightShadows.Hard : LightShadows.Soft;
            foreach (var l in StadiumBuilder.FloodLights) if (l != null) l.enabled = lv != GfxLevel.Dusuk;
            QualitySettings.vSyncCount = 0;
            Application.targetFrameRate = lv == GfxLevel.Dusuk ? 30 : 60;
        }

        public void Snap()
        {
            var m = Match.Current;
            if (m == null) return;
            ComputeTarget(m, out var p, out var l);
            transform.position = p; lookPoint = l;
            transform.rotation = Quaternion.LookRotation(l - p);
        }

        void ComputeTarget(Match m, out Vector3 pos, out Vector3 look)
        {
            Vector3 b = m.ball.Pos;
            if (mode == CamMode.TV)
            {
                float x = Mathf.Clamp(b.x * 0.88f, -Pitch.HalfL + 12f, Pitch.HalfL - 12f);
                float z = Mathf.Clamp(b.z, -Pitch.HalfW, Pitch.HalfW);
                pos = new Vector3(x, 17f, -40.5f + z * 0.1f);
                look = new Vector3(Mathf.Clamp(b.x, -Pitch.HalfL + 5, Pitch.HalfL - 5), 0f, z * 0.8f + 2f);
                cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, 33f - (z + Pitch.HalfW) * 0.07f, Time.deltaTime * 2f);
            }
            else
            {
                var team = m.LocalTeam;
                var f = m.LocalControlled != null ? m.LocalControlled : team.players[10];
                Vector3 focus = Vector3.Lerp(f.Pos, b, 0.4f);
                Vector3 back = -team.AttackVec;
                pos = focus + back * 14f + Vector3.up * 8.5f;
                look = focus + team.AttackVec * 6f;
                cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, 50f, Time.deltaTime * 2f);
            }
        }

        void LateUpdate()
        {
            var m = Match.Current;
            if (m == null || menuOrbit)
            {
                menuAngle += Time.deltaTime * 4f;
                float a = menuAngle * Mathf.Deg2Rad;
                Vector3 p = new Vector3(Mathf.Cos(a) * 78f, 30f, Mathf.Sin(a) * 58f);
                transform.position = p;
                transform.rotation = Quaternion.LookRotation(new Vector3(0, -2, 0) - p);
                cam.fieldOfView = 40f;
                return;
            }
            ComputeTarget(m, out var tp, out var tl);
            transform.position = Vector3.SmoothDamp(transform.position, tp, ref vel, mode == CamMode.TV ? 0.45f : 0.3f);
            lookPoint = Vector3.Lerp(lookPoint, tl, 1f - Mathf.Exp(-Time.deltaTime * 4f));
            transform.rotation = Quaternion.LookRotation(lookPoint - transform.position);
        }
    }
}
