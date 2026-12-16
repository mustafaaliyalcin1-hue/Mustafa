using UnityEngine;
using UnityEngine.UI;

namespace GolGecesi
{
    /// Geniş telefon ekranında (20:9) arayüz dikeyde taşmasın: 16:9'dan genişse yüksekliğe, darsa genişliğe göre ölçekle.
    [RequireComponent(typeof(CanvasScaler))]
    public class ScalerFit : MonoBehaviour
    {
        CanvasScaler s;
        void Awake() { s = GetComponent<CanvasScaler>(); Update(); }
        void Update()
        {
            if (Screen.height <= 0) return;
            float a = (float)Screen.width / Screen.height;
            s.matchWidthOrHeight = a >= 16f / 9f ? 1f : 0f;
        }
    }
}
