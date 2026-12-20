// Temassız enstrüman + BUZZER
// Tek ultrasonik sensör (HC-SR04) yukarı bakıyor. Elini üstünde aşağı-yukarı oynat:
//   el aşağıda (yakın) = pes nota, el yukarıda (uzak) = tiz nota, el yok = sessiz.
//
// Ses Arduino'ya takılı AKTİF buzzer'dan çıkar: el yaklaştıkça bip-bip hızlanır.
// Pasif buzzer takarsan AKTIF_BUZZER 0, KAYAN_SES 1 yap: theremin gibi kayan ses çalar.
// Arduino yine de mesafeyi USB'den gönderir, yani calgi.html sayfası da eskisi gibi çalışır.
//
// Bağlantı:
//   Sensör: VCC→5V, GND→GND, TRIG→9, ECHO→10
//   Buzzer: + → 8,  - → GND   (3 bacaklı modülse: S/I/O → 8, + / VCC → 5V, - → GND)
//
// ---------------- AYARLAR (sadece burayı değiştir) ----------------
#define AKTIF_BUZZER 1   // 0 = pasif buzzer (nota çalar)   1 = aktif buzzer (tek ses, bip-bip)
#define KAYAN_SES    0   // 1 = theremin gibi kayarak çalar (sadece pasif)   0 = nota nota
#define BILGISAYAR   1   // 1 = mesafeyi calgi.html sayfasına da gönder   0 = gönderme

const int BUZZER_PIN = 8;
const int TRIG = 9, ECHO = 10;

const float MIN_CM = 5.0;    // bundan yakını sessiz
const float BANT_CM = 4.0;   // her nota kaç cm
const float MAX_CM = 41.0;   // bundan uzağı sessiz

// Do majör pentatonik (yanlış nota çıkmaz): Do4 Re4 Mi4 Sol4 La4 Do5 Re5 Mi5 Sol5
const byte NOTALAR[] = {60, 62, 64, 67, 69, 72, 74, 76, 79};
const int NOTA_SAYISI = sizeof(NOTALAR);
// -------------------------------------------------------------------

float olc() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long sure = pulseIn(ECHO, HIGH, 6000UL);  // ~1 m'den uzağı bekleme
  if (sure == 0) return -1;                          // yankı yok = el yok
  return sure * 0.0343 / 2.0;
}

// Son 5 ölçümün ortalaması (titremeyi azaltır)
float son[5] = {-1, -1, -1, -1, -1};
int sira = 0;
float yumusat(float x) {
  son[sira] = x;
  sira = (sira + 1) % 5;
  float top = 0;
  int n = 0;
  for (int k = 0; k < 5; k++)
    if (son[k] > 0) { top += son[k]; n++; }
  return n >= 3 ? top / n : -1;  // 5 ölçümün en az 3'ü geçerliyse el var say
}

// Mesafe → nota sırası (iki nota arasında zıplamasın diye 1 cm pay)
int notaIndeksi(float cm, int simdiki) {
  if (cm < MIN_CM || cm >= MAX_CM) return -1;
  int yeni = (int)((cm - MIN_CM) / BANT_CM);
  if (yeni < 0 || yeni >= NOTA_SAYISI) return -1;
  if (simdiki >= 0 && yeni != simdiki) {
    float bantBas = MIN_CM + yeni * BANT_CM;
    if (cm < bantBas + 1.0 || cm > bantBas + BANT_CM - 1.0) return simdiki;
  }
  return yeni;
}

unsigned int frekans(byte midi) { return (unsigned int)(440.0 * pow(2.0, (midi - 69) / 12.0)); }

int caliyor = -1;            // çalan notanın sırası, -1 = sessiz
unsigned long bipZamani = 0; // aktif buzzer için
bool bipAcik = false;

void sus() {
#if AKTIF_BUZZER
  digitalWrite(BUZZER_PIN, LOW);
  bipAcik = false;
#else
  noTone(BUZZER_PIN);
#endif
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  sus();
  // Açılışta kısa bir "hazırım" sesi
#if AKTIF_BUZZER
  digitalWrite(BUZZER_PIN, HIGH); delay(80); digitalWrite(BUZZER_PIN, LOW);
#else
  tone(BUZZER_PIN, frekans(72), 80); delay(100);
  tone(BUZZER_PIN, frekans(79), 80); delay(100);
#endif
}

void loop() {
  float cm = yumusat(olc());

#if BILGISAYAR
  if (cm < 0) {
    Serial.println(F("D -"));
  } else {
    Serial.print(F("D "));
    Serial.println(cm, 1);
  }
#endif

  int yeni = notaIndeksi(cm, caliyor);

#if AKTIF_BUZZER
  // Aktif buzzer tek ses çıkarır: el yaklaştıkça bip-bip hızlanır (park sensörü gibi)
  caliyor = yeni;
  if (caliyor < 0) {
    sus();
  } else {
    unsigned long aralik = 40 + (unsigned long)caliyor * 45;  // yakın = hızlı
    if (millis() - bipZamani >= aralik) {
      bipZamani = millis();
      bipAcik = !bipAcik;
      digitalWrite(BUZZER_PIN, bipAcik ? HIGH : LOW);
    }
  }
#elif KAYAN_SES
  // Theremin gibi: nota atlamadan kayarak değişir
  (void)yeni;
  if (cm < MIN_CM || cm >= MAX_CM) {
    if (caliyor >= 0) { sus(); caliyor = -1; }
  } else {
    float oran = (cm - MIN_CM) / (MAX_CM - MIN_CM);           // 0..1
    float hz = frekans(NOTALAR[0]) * pow(2.0, oran * 19.0 / 12.0);  // Do4 → Sol5
    tone(BUZZER_PIN, (unsigned int)hz);
    caliyor = 0;
  }
#else
  // Nota nota çalar
  if (yeni != caliyor) {
    if (yeni >= 0) tone(BUZZER_PIN, frekans(NOTALAR[yeni]));
    else sus();
    caliyor = yeni;
  }
#endif

  delay(30);  // bir önceki yankı sönsün
}
