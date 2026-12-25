using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Yapay zekâlı motorlu (yarışçı, zabıta, Defne'nin motoru…).
    public class Bot
    {
        public static readonly List<Bot> hepsi = new List<Bot>();
        public float x, y, z, yon, v, vx, vz; public Nesne motor, surucu; public Iskelet s; public Rk harita = 0x8a2fd0;   // harita: haritadaki nokta rengi
        public Vector3 Yer => new Vector3(x, y, z);
        public static Bot Yap(Rk renk, Gorunus g, float x, float z, float yon, MotorMod mod = default)
        {
            var b = new Bot { x = x, z = z, y = Harita.Zemin(x, z), yon = yon, s = new Iskelet() }; b.motor = new Nesne("BotMotor", Arac.MotorAg(renk, mod)); b.surucu = new Nesne("BotSurucu", Insan.Ag(g), b.s.m); hepsi.Add(b); b.Ciz(0, 0); return b;
        }
        public void Sil() { hepsi.Remove(this); motor.Sil(); surucu.Sil(); }
        /// Hedefe doğru v hızıyla sürer (engellere çarpar, viraja göre yavaşlar).
        public void Sur(float hx, float hz, float hizi, float dt)
        {
            float f = Harita.AciFark(yon, Mathf.Atan2(hx - x, hz - z)), s_ = Mathf.Clamp(f * 2.4f, -1, 1); yon += s_ * dt * 2.6f; float h = hizi * (Mathf.Abs(f) > .9f ? .35f : Mathf.Abs(f) > .4f ? .65f : 1); v += Mathf.Clamp(h - v, -14 * dt, 6.5f * dt); vx = Mathf.Sin(yon) * v; vz = Mathf.Cos(yon) * v; x += vx * dt; z += vz * dt; if (Harita.Carp(ref x, ref z, .5f) != default) v *= 1 - dt * 3; Ciz(s_, dt);
        }
        /// Yolları izleyerek hedefe gider.
        public void RotaSur(float hx, float hz, float hizi, float dt) => Sur(hx, hz, hizi, dt);
        public void Ciz(float don, float dt) { y = Harita.Zemin(x, z); motor.Koy(x, y, z, yon); Arac.MotorKemik(motor.m, Quaternion.identity, don * .25f, 0); motor.Yaz(dt); s.Uygula(Poz.Sur, dt, new PozAyar { don = don }); surucu.t.SetPositionAndRotation(motor.t.TransformPoint(new Vector3(0, .06f, -.2f)), motor.t.rotation); surucu.Yaz(dt); }
    }
}
