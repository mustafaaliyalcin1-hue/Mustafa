// Temassız enstrüman: tek ultrasonik sensör (HC-SR04), yukarı bakıyor.
// Elini sensörün üstünde aşağı-yukarı oynat:
//   el aşağıda (yakın) = pes nota, el yukarıda (uzak) = tiz nota, el yok = sessiz.
//
// Şimdilik buzzer yok: notalar Seri Monitör'e yazılır (115200 baud).
// Buzzer'ı bulunca BUZZER_VAR'ı 1 yap ve buzzer'ı 8. pine bağla (pasif buzzer).
//
// Bağlantı:
//   Sensör: VCC→5V, GND→GND, TRIG→9, ECHO→10
//   Buzzer (sonra): + → 8, - → GND

#define BUZZER_VAR 0
const int BUZZER_PIN = 8;
const int TRIG = 9, ECHO = 10;

// Çalınabilir alan: 5–41 cm, her nota 4 cm
const float MIN_CM = 5.0;
const float BANT_CM = 4.0;

// Do majör pentatonik (yanlış nota çıkmaz): C4 D4 E4 G4 A4 C5 D5 E5 G5
const byte NOTALAR[] = {60, 62, 64, 67, 69, 72, 74, 76, 79};
const int NOTA_SAYISI = sizeof(NOTALAR);
const char* ISIMLER[] = {"Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"};

// --- Ölçüm ---------------------------------------------------------------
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

// --- Nota seçimi (histerezisli) -----------------------------------------
int notaIndeksi(float cm, int simdiki) {
  if (cm < 0) return -1;
  int yeni = (int)((cm - MIN_CM) / BANT_CM);
  if (yeni < 0 || yeni >= NOTA_SAYISI) return -1;
  if (simdiki >= 0 && yeni != simdiki) {
    // Sınırın 1 cm içine girmeden notayı değiştirme (iki nota arasında zıplamasın)
    float bantBas = MIN_CM + yeni * BANT_CM;
    if (cm < bantBas + 1.0 || cm > bantBas + BANT_CM - 1.0) return simdiki;
  }
  return yeni;
}

float frekans(byte midi) { return 440.0 * pow(2.0, (midi - 69) / 12.0); }

void notaYaz(byte midi) {
  Serial.print(ISIMLER[midi % 12]);
  Serial.print(midi / 12 - 1);  // oktav
}

// --- Ana döngü -----------------------------------------------------------
int caliyor = -1;  // NOTALAR içindeki indeks, -1 = sessiz

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.println(F("Temassiz enstruman hazir. Elini sensorun ustunde asagi-yukari oynat."));
}

void loop() {
  float cm = yumusat(olc());
  int yeni = notaIndeksi(cm, caliyor);

  if (yeni != caliyor) {
    if (yeni >= 0) {
      byte m = NOTALAR[yeni];
      Serial.print(F("CAL: "));
      notaYaz(m);
      Serial.print(F("  (MIDI "));
      Serial.print(m);
      Serial.print(F(", "));
      Serial.print(frekans(m), 1);
      Serial.print(F(" Hz, "));
      Serial.print(cm, 1);
      Serial.println(F(" cm)"));
#if BUZZER_VAR
      tone(BUZZER_PIN, (unsigned int)frekans(m));
#endif
    } else {
      Serial.println(F("-- sessiz --"));
#if BUZZER_VAR
      noTone(BUZZER_PIN);
#endif
    }
    caliyor = yeni;
  }
  delay(30);  // bir önceki yankı sönsün
}
