using UnityEngine;

namespace GolGecesi
{
    /// Sesler kodla sentezlenir (telifsiz): tribün uğultusu, vuruş, düdük, gol coşkusu.
    /// SES SLOT: Spiker ve kayıtlı tribün sesleri sonraki adımda Resources/Ses altına eklenecek.
    public class GameAudio : MonoBehaviour
    {
        public enum Clip { Kick, Whistle, Goal, Tackle, Catch, Slide }
        AudioSource crowd, sfx;
        AudioClip kick, whistle, goal, tackle, catchC, slide, crowdLoop;
        float crowdTarget = 0.35f, crowdBoost;
        const int SR = 44100;

        public static GameAudio Create()
        {
            var go = new GameObject("Ses");
            var a = go.AddComponent<GameAudio>();
            a.crowd = go.AddComponent<AudioSource>();
            a.sfx = go.AddComponent<AudioSource>();
            a.crowd.loop = true;
            a.crowd.spatialBlend = 0;
            a.sfx.spatialBlend = 0;
            a.Generate();
            a.crowd.clip = a.crowdLoop;
            a.crowd.volume = 0.35f;
            a.crowd.Play();
            AudioListener.volume = GameData.Sound ? 1f : 0f;
            return a;
        }

        static AudioClip Make(string name, float sec, System.Func<float, int, float> f)
        {
            int n = Mathf.CeilToInt(sec * SR);
            var data = new float[n];
            for (int i = 0; i < n; i++) data[i] = Mathf.Clamp(f(i / (float)SR, i), -1f, 1f);
            var c = AudioClip.Create(name, n, 1, SR, false);
            c.SetData(data, 0);
            return c;
        }

        void Generate()
        {
            var rnd = new System.Random(7);
            float Noise() => (float)(rnd.NextDouble() * 2 - 1);

            // Tribün: kahverengi gürültü + yavaş dalgalanan "ooo" tonları (6 sn döngü)
            float brown = 0, lp = 0;
            crowdLoop = Make("Tribun", 6f, (t, i) =>
            {
                brown = Mathf.Clamp(brown + Noise() * 0.02f, -1, 1) * 0.998f;
                lp += (Noise() - lp) * 0.08f;
                float swell = 0.6f + 0.4f * Mathf.Sin(t * Mathf.PI * 2f / 6f) * Mathf.Sin(t * 1.3f + 1f);
                float voices = 0;
                for (int k = 0; k < 5; k++)
                {
                    float fr = 180f + k * 47f + Mathf.Sin(t * (0.4f + k * 0.13f)) * 12f;
                    voices += Mathf.Sin(t * fr * Mathf.PI * 2f) * (0.5f + 0.5f * Mathf.Sin(t * (0.7f + k * 0.21f) + k));
                }
                float edge = Mathf.Min(1f, t / 0.05f, (6f - t) / 0.05f);
                return (brown * 1.6f + lp * 0.5f + voices * 0.03f * lp) * swell * edge * 0.8f;
            });

            kick = Make("Vurus", 0.18f, (t, i) =>
            {
                float env = Mathf.Exp(-t * 38f);
                return (Mathf.Sin(t * Mathf.PI * 2f * (140f - t * 300f)) * 0.9f + Noise() * 0.35f * Mathf.Exp(-t * 90f)) * env;
            });

            whistle = Make("Duduk", 0.9f, (t, i) =>
            {
                float vib = Mathf.Sin(t * Mathf.PI * 2f * 32f) * 60f;
                float env = Mathf.Min(1f, t / 0.02f) * Mathf.Min(1f, (0.9f - t) / 0.08f);
                float ph = t * (2900f) + vib / (Mathf.PI * 2f * 32f) * -Mathf.Cos(t * Mathf.PI * 2f * 32f);
                return (Mathf.Sin(ph * Mathf.PI * 2f) * 0.35f + Noise() * 0.05f) * env;
            });

            float b2 = 0;
            goal = Make("GolCoskusu", 5f, (t, i) =>
            {
                b2 = Mathf.Clamp(b2 + Noise() * 0.03f, -1, 1) * 0.997f;
                float env = Mathf.Min(1f, t / 0.4f) * Mathf.Clamp01((5f - t) / 2f);
                float roar = 0;
                for (int k = 0; k < 7; k++) roar += Mathf.Sin(t * (220f + k * 63f) * Mathf.PI * 2f + k) * (0.6f + 0.4f * Mathf.Sin(t * 3f + k));
                return (b2 * 1.4f + Noise() * 0.25f + roar * 0.04f) * env;
            });

            tackle = Make("Mudahale", 0.25f, (t, i) => (Noise() * 0.6f * Mathf.Exp(-t * 18f) + Mathf.Sin(t * 90f * Mathf.PI * 2f) * 0.5f * Mathf.Exp(-t * 25f)));
            catchC = Make("Tutus", 0.15f, (t, i) => (Noise() * 0.5f + Mathf.Sin(t * 200f * Mathf.PI * 2f) * 0.5f) * Mathf.Exp(-t * 40f));
            float lp2 = 0;
            slide = Make("Kayma", 0.6f, (t, i) => { lp2 += (Noise() - lp2) * 0.2f; return lp2 * 0.8f * Mathf.Min(1f, t / 0.03f) * Mathf.Exp(-t * 4f); });
        }

        /// Online ev sahibi bu olayları istemcilere iletir.
        public System.Action<Clip, float> Played;
        public System.Action<float> Crowded;

        public void Play(Clip c, float vol)
        {
            Played?.Invoke(c, vol);
            AudioClip a = c switch
            {
                Clip.Kick => kick, Clip.Whistle => whistle, Clip.Goal => goal,
                Clip.Tackle => tackle, Clip.Catch => catchC, _ => slide
            };
            sfx.PlayOneShot(a, vol);
        }

        /// Tribün coşkusu (0..1)
        public void Crowd(float level) { Crowded?.Invoke(level); crowdBoost = Mathf.Max(crowdBoost, level); }

        void Update()
        {
            crowdBoost = Mathf.MoveTowards(crowdBoost, 0, Time.deltaTime * 0.25f);
            float target = crowdTarget + crowdBoost * 0.55f;
            var m = Match.Current;
            if (m != null)
            {
                // hücum ceza sahasına yaklaşınca uğultu artar
                float dx = Pitch.HalfL - Mathf.Abs(m.ball.Pos.x);
                target += Mathf.Clamp01(1f - dx / 25f) * 0.15f;
            }
            crowd.volume = Mathf.Lerp(crowd.volume, target, Time.deltaTime * 2f);
        }
    }
}
