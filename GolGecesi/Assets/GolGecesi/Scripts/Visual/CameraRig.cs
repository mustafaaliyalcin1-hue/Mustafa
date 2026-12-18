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
        bool wasReplay;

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
            // gece maçı yayını: biraz daha aydınlık, canlı çim ve formalar, sıcak projektör ışığı
            ca.postExposure.Override(0.14f);
            ca.contrast.Override(20f);
            ca.saturation.Override(8f);
            ca.colorFilter.Override(new Color(1f, 0.985f, 0.955f));
            var smh = profile.Add<ShadowsMidtonesHighlights>(true);
            smh.shadows.Override(new Vector4(0.96f, 0.99f, 1.06f, -0.02f));   // gölgeler hafif soğuk
            smh.highlights.Override(new Vector4(1.04f, 1.01f, 0.96f, 0.02f)); // parlaklar hafif sıcak
            var wb = profile.Add<WhiteBalance>(true);
            wb.temperature.Override(-2f);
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
                urp.renderScale = lv == GfxLevel.Dusuk ? 0.75f : lv == GfxLevel.Orta ? 0.9f : 1f;
                // kamera sahanın ~70 m'sini görür: kısa gölge mesafesi = daha keskin gölge
                urp.shadowDistance = lv == GfxLevel.Dusuk ? 55f : lv == GfxLevel.Orta ? 80f : 100f;
                urp.msaaSampleCount = lv == GfxLevel.Yuksek ? 4 : lv == GfxLevel.Orta ? 2 : 1;
                foreach (var rd in urp.rendererDataList)
                    if (rd != null)
                        foreach (var f in rd.rendererFeatures)
                            if (f is ScreenSpaceAmbientOcclusion) f.SetActive(lv == GfxLevel.Yuksek || (lv == GfxLevel.Orta && !Application.isMobilePlatform));
            }
            data.antialiasing = lv == GfxLevel.Dusuk ? AntialiasingMode.FastApproximateAntialiasing : AntialiasingMode.None;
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
            if (m.replaying)
            {
                // tekrar: kale arkasından, hafif yandan alçak çekim
                float gx = m.replayGoalX * (Pitch.HalfL + 7f);
                pos = new Vector3(gx, 3.6f, Mathf.Clamp(b.z * 0.4f, -8f, 8f) + 6f);
                look = b + Vector3.up * 0.6f;
                cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, 42f, Time.deltaTime * 3f);
                return;
            }
            bool pen = m.state == MatchState.Restart && m.restartType == RestartType.Penalty && m.restartTeam != null;
            if ((pen || Time.time < m.penaltyCamUntil) && m.restartTeam != null)
            {
                // penaltı: vuranın arkasından kaleye
                Vector3 g = m.restartTeam.OppGoal;
                Vector3 spot = g - m.restartTeam.AttackVec * 11f;
                pos = spot - m.restartTeam.AttackVec * 7.5f + Vector3.up * 3.0f;
                look = g + Vector3.up * 0.9f;
                cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, 38f, Time.deltaTime * 3f);
                return;
            }
            if (mode == CamMode.TV)
            {
                float x = Mathf.Clamp(b.x * 0.88f, -Pitch.HalfL + 12f, Pitch.HalfL - 12f);
                float z = Mathf.Clamp(b.z, -Pitch.HalfW, Pitch.HalfW);
                // eFootball "dinamik geniş" benzeri: yan tribünden, daha alçak ve yakın
                look = new Vector3(Mathf.Clamp(b.x, -Pitch.HalfL + 5, Pitch.HalfL - 5), 0f, z * 0.72f + 1.5f);
                // top yakın kenardayken kamera çok dikleşmesin: yatayda en az 22 m geride dur
                pos = new Vector3(x, 13.5f, Mathf.Min(-34f + z * 0.22f, look.z - 22f));
                cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, 31f - (z + Pitch.HalfW) * 0.06f, Time.deltaTime * 2f);
            }
            else
            {
                var team = m.LocalTeam;
                var f = m.LocalControlled != null ? m.LocalControlled : team.players[10];
                Vector3 focus = Vector3.Lerp(f.Pos, b, 0.4f);
                Vector3 back = -team.AttackVec;
                pos = focus + back * 11f + Vector3.up * 6.2f;
                look = focus + team.AttackVec * 6f;
                cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, 46f, Time.deltaTime * 2f);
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
            if (GameData.Showcase)
            {
                // tanıtım: topa en yakın oyuncunun çevresinde yavaş dönen yakın çekim
                var fo = m.ball.owner != null ? m.ball.owner : m.teams[0].players[9];
                menuAngle += Time.deltaTime * 14f;
                float sa = menuAngle * Mathf.Deg2Rad;
                Vector3 sp = fo.Pos + new Vector3(Mathf.Cos(sa) * 4.2f, 1.7f, Mathf.Sin(sa) * 4.2f);
                transform.position = Vector3.SmoothDamp(transform.position, sp, ref vel, 0.25f);
                lookPoint = Vector3.Lerp(lookPoint, fo.Pos + Vector3.up * 1.05f, 1f - Mathf.Exp(-Time.deltaTime * 8f));
                transform.rotation = Quaternion.LookRotation(lookPoint - transform.position);
                cam.fieldOfView = 40f;
                return;
            }
            if (m.replaying != wasReplay) { wasReplay = m.replaying; Snap(); return; }
            ComputeTarget(m, out var tp, out var tl);
            transform.position = Vector3.SmoothDamp(transform.position, tp, ref vel, mode == CamMode.TV ? 0.45f : 0.3f);
            lookPoint = Vector3.Lerp(lookPoint, tl, 1f - Mathf.Exp(-Time.deltaTime * 4f));
            transform.rotation = Quaternion.LookRotation(lookPoint - transform.position);
        }
    }
}
