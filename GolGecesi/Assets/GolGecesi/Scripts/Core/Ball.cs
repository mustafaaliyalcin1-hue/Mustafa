using UnityEngine;

namespace GolGecesi
{
    /// Top: Rigidbody fiziği + sahibi varken ayak önünde sürülür.
    public class Ball : MonoBehaviour
    {
        public const float Radius = 0.11f;
        public Rigidbody rb;
        public Footballer owner;
        public Footballer lastTouch;
        Footballer noPickupFor;
        float noPickupUntil, globalNoPickupUntil;

        public static System.Action<Footballer, float> OnKick;
        Vector3 curveAcc; float curveUntil;

        /// Falso: vuruştan sonra belli süre yana ivme (dudak uçuklatan şut/pas, kesme orta).
        public void SetCurve(Vector3 acc, float seconds) { curveAcc = acc; curveUntil = Time.time + seconds; }

        public Vector3 Pos => transform.position;
        public Vector3 Vel => rb.linearVelocity;
        public bool Grounded => transform.position.y < Radius + 0.05f;

        TrailRenderer trail;
        Vector3 lastPos; float seenSpeed;

        void Awake()
        {
            rb = GetComponent<Rigidbody>();
            // sert vuruşta topun arkasında ince, kısa bir iz (yayındaki gibi)
            trail = gameObject.AddComponent<TrailRenderer>();
            trail.time = 0.22f;
            trail.minVertexDistance = 0.15f;
            trail.widthCurve = new AnimationCurve(new Keyframe(0, 0.2f), new Keyframe(1, 0f));
            trail.sharedMaterial = MaterialLib.Transparent(new Color(1f, 1f, 1f, 0.32f));
            trail.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            trail.receiveShadows = false;
            trail.emitting = false;
            lastPos = transform.position;
        }

        void LateUpdate()
        {
            // hız konum farkından (online istemcide de çalışır)
            float dt = Mathf.Max(Time.deltaTime, 0.001f);
            float sp = (transform.position - lastPos).magnitude / dt;
            lastPos = transform.position;
            if (sp > 60f) { trail.Clear(); sp = 0f; }   // ışınlanma
            seenSpeed = Mathf.Lerp(seenSpeed, sp, 1f - Mathf.Exp(-dt * 20f));
            bool on = owner == null && seenSpeed > 17f && GameData.Gfx != GfxLevel.Dusuk;
            if (trail.emitting != on) trail.emitting = on;
        }

        public void SetOwner(Footballer f)
        {
            if (owner == f) return;
            owner = f;
            if (f != null) lastTouch = f;
        }

        public bool CanPickup(Footballer f)
        {
            if (owner != null) return false;
            if (Time.time < globalNoPickupUntil) return false;
            if (f == noPickupFor && Time.time < noPickupUntil) return false;
            return true;
        }

        public void BlockPickup(float seconds) { globalNoPickupUntil = Time.time + seconds; }
        /// Çalım dokunuşu: topu süren oyuncu kısa süre sonra yeniden alabilsin.
        public void NoPickupFor(Footballer f, float seconds) { noPickupFor = f; noPickupUntil = Time.time + seconds; }

        public void Kick(Footballer by, Vector3 vel)
        {
            SetOwner(null);
            curveUntil = 0;
            lastTouch = by;
            noPickupFor = by;
            noPickupUntil = Time.time + 0.4f;
            rb.linearVelocity = vel;
            var flat = new Vector3(vel.x, 0, vel.z);
            rb.angularVelocity = Vector3.Cross(Vector3.up, flat) / Radius * 0.6f;
            OnKick?.Invoke(by, vel.magnitude);
        }

        public void PlaceAt(Vector3 p)
        {
            SetOwner(null);
            rb.linearVelocity = Vector3.zero;
            rb.angularVelocity = Vector3.zero;
            p.y = Radius;
            rb.position = p;
            transform.position = p;
        }

        void FixedUpdate()
        {
            if (rb.isKinematic) return; // online istemci: konum ev sahibinden gelir
            float dt = Time.fixedDeltaTime;
            if (owner != null && owner.state == PState.Holding)
            {
                Vector3 hp;
                var m = Match.Current;
                bool throwIn = m != null && m.state == MatchState.Restart && m.restartType == RestartType.ThrowIn && m.restartTeam == owner.team;
                if (throwIn) hp = owner.transform.position + Vector3.up * 2.25f + owner.transform.forward * 0.7f;
                else if (owner.IsKeeper && (m == null || m.state == MatchState.Playing || m.restartType != RestartType.GoalKick))
                    hp = owner.transform.position + Vector3.up * 1.15f + owner.transform.forward * 0.35f;
                else { rb.linearVelocity = Vector3.zero; rb.angularVelocity = Vector3.zero; return; }
                rb.linearVelocity = (hp - rb.position) / dt * 0.5f;
                rb.angularVelocity = Vector3.zero;
                return;
            }
            if (owner != null)
            {
                // Dripling: top oyuncunun önünde, hıza göre biraz daha ileride.
                Vector3 fwd = owner.transform.forward;
                float lead = 0.5f + Mathf.Clamp(owner.Speed, 0, 9) * 0.05f;
                Vector3 target = owner.transform.position + fwd * lead;
                target.y = Radius;
                Vector3 to = target - rb.position;
                Vector3 v = to / dt * 0.25f + owner.Velocity * 0.75f;
                v.y = (Radius - rb.position.y) / dt * 0.5f;
                rb.linearVelocity = Vector3.ClampMagnitude(v, 14f);
                var flat = new Vector3(v.x, 0, v.z);
                rb.angularVelocity = Vector3.Cross(Vector3.up, flat) / Radius;
                return;
            }

            if (Time.time < curveUntil) rb.linearVelocity += curveAcc * dt;
            // Yerde yuvarlanma direnci (çim)
            if (Grounded)
            {
                Vector3 v = rb.linearVelocity;
                Vector3 flat = new Vector3(v.x, 0, v.z);
                float sp = flat.magnitude;
                if (sp > 0.01f)
                {
                    float dec = (0.9f + sp * 0.045f) * dt;
                    float ns = Mathf.Max(0, sp - dec);
                    flat = flat / sp * ns;
                    rb.linearVelocity = new Vector3(flat.x, v.y, flat.z);
                }
            }
        }
    }
}
