// Temassız enstrüman: tek ultrasonik sensör (HC-SR04), yukarı bakıyor.
// Ses Arduino'dan değil BİLGİSAYARDAN çıkar: Arduino sadece mesafeyi USB'den gönderir,
// enstruman/calgi.html sayfası (Chrome / Edge) okur ve hoparlörden çalar.
// Hangi mesafe hangi nota, yakın tiz mi pes mi gibi her ayar sayfada; Arduino'ya tekrar
// yükleme gerekmez.
//
// Bağlantı: VCC→5V, GND→GND, TRIG→9, ECHO→10
// Gönderilen satırlar (115200 baud):  "D 13.2"  (cm)   ya da   "D -"  (el yok)
// Not: sayfa bağlıyken Arduino IDE'nin Seri Monitör'ü kapalı olmalı (port tek programa açılır).

const int TRIG = 9, ECHO = 10;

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

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

void loop() {
  float cm = yumusat(olc());
  if (cm < 0) {
    Serial.println(F("D -"));
  } else {
    Serial.print(F("D "));
    Serial.println(cm, 1);
  }
  delay(30);  // bir önceki yankı sönsün
}
