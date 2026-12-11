# Gold Miner Idle: Dərinliyə Yolculuq

2D idle clicker. HTML5 Canvas + vanilla JavaScript. Xarici şəkil, səs, kitabxana və framework yoxdur. Bütün qrafika kodla çəkilir.

## Mərhələ 1 — tamamlandı

- Fayl quruluşu: `index.html`, `style.css`, `js/bignum.js`, `js/config.js`, `js/economy.js`, `js/game.js`, `js/ui.js`, `js/save.js`, `js/sim.js`
- BigNumber (mantissa + eksponent, 1e308-dən böyük dəyərlər)
- Qazma mexanikası: toxunuş, kritik, qiymətli daş, hissəcik, titrəyiş, uçan rəqəm
- Qaya HP zolağı, boss vaxt zolağı, dinamit (soyuma ilə)
- UI: üst panel (Qızıl, DPS, Almaz, dünya/səviyyə, oyun vaxtı, tamamlanma %), 5 tab, x1/x10/x100/MAX
- Dünya 1 və 2: 6 işçi, 6 alət xətti (dərəcə + səviyyə), bina, relik, kosmetika slotları
- Boss: Daş Qolem (qalxan), Mis Qurd (dalış + HP bərpası), boss təkrarı
- Dünya qapısı: boss + `100 * U(w+1)` qızıl
- Yaddaş: localStorage (5 saniyə), versiya, ehtiyat nüsxə, Base64 ixrac/idxal
- Offline qazanc (Arabacıq limiti ilə), "Vaxt Qumu" 2x seçimi
- Ayarlar: qrafika Aşağı/Orta/Yüksək, titrəyiş, yaddaşı sıfırlama (iki təsdiq)
- Simulyator: `js/sim.js` (brauzer konsolunda `SIM.run({startWorld:1, endWorld:2})`)

## Mərhələ 2 — tamamlandı

- Dünya 3–6 tam oynanılır: Dəmir Dağı, Kömür Mağaraları, Qızıl Vadisi, Gümüş Göllər
- Boss mexanikaları (`js/game.js`, rəqəmlər `CONFIG.BOSS.mechanics`-də):
  - Dəmir Cəngavər — zireh: zərər 70% düşür, kritik vuruş zirehi deşir
  - Kömür Ruhu — qaz: zərər 40% düşür, dinami və ya «Qazı təmizlə» düyməsi qazı silir
  - Qızıl Kral — qızıla çevrilmə: 4 saniyə zərər 90% düşür
  - Buz Cadugəri — donma: toxunuş və DPS dayanır, «Atəş Daşı» düyməsi buzu əridir
- Prestij 1 «Dərinliyə Eniş» (`CONFIG.PRESTIGE`): Dünya 5 bossundan sonra açılır. Qızıl, işçi, alət, bina və dünya irəliləyişi sıfırlanır; almaz, relik, dost, skin və uğurlar qalır. Hər dərinlik xalı bütün gəlirə +10% verir.
- İlk 60 uğur (`CONFIG.ACHIEVEMENTS`): hər uğur almaz verir (1–10), Menyu tabında irəliləyiş zolağı ilə görünür.
- Təsadüfi hadisələr (`js/events.js`, `CONFIG.EVENTS`): 8 hadisə — Qızıl Yağışı, Zəngin Damar, Zəlzələ, Bəxt Günü, Qazma Həyəcanı, Xəzinə Sandığı, Kristal Geod, Qaranlıq. Hadisə lövhəsi qaya ekranının üstündə göstərilir.
- Yaddaş versiyası 2: `prestige`, `maxWorld`, yeni statistika sahələri (qırılan qaya, yüksəltmə, hadisə, qazanılan almaz) və boss mexanika vaxtı saxlanılır.
- Brauzer yoxlaması: 60 uğur siyahısı çəkilir, hadisə lövhəsi və «Qazı təmizlə» / «Atəş Daşı» düymələri işləyir, prestij modalı irəliləyişi sıfırlayır. `node --check` bütün fayllarda keçir.

## Mərhələ 3 — tamamlandı

- Dünya 7–12 tam oynanılır: Kristal Mağaralar, Lava Dərinlikləri, Dəniz Dibi Mədəni, Göy Adaları, Ay Mədəni, Kainat Nüvəsi
- Yeni boss mexanikaları (`CONFIG.BOSS.mechanics`):
  - Kristal Hörümçək — 4 ayaq. Ayaqlar diri ikən gövdə zərəri 80% azalır. Hamısı qırılanda 8 saniyə tam zərər, sonra ayaqlar təzələnir
  - Lava Titan — hər 20 saniyədə lava dalğası boss vaxtından 5 saniyə aparır
  - Nəhəng Kraken — 8 qol. Qolların sayı azaldıqca gövdəyə zərər artır; hamısı qırılanda 10 saniyə sonra təzələnir
  - Ulduz Quşu — ekranda yellənir, şimşək anında zərəri 2x edir
  - Ay Robotu — toxunuşların yarısı boşa gedir; «Qravitasiyanı söndür» düyməsi 5 saniyə normal rejim verir
  - Nüvə Keşikçisi — 3 mərhələ: qalxan, kopyalar (zərər yarı), zaman ləngiməsi (boss vaxtı 1.5x sürətli)
- Prestij 2 «Nüvəyə Qovuşma» (`CONFIG.PRESTIGE2`): Dünya 10 bossundan sonra açılır. Dərinlik və dünya irəliləyişi sıfırlanır; hər nüvə bütün gəlirə +25% və avto-toxunuşa +0.5/san verir. Almaz, relik, dost, skin, uğurlar qalır.
- Kolleksiya kitabı: yeni «Kitab» tabı. Hər dünya üçün 18 element (6 işçi, 6 alət, bina, relik, boss, 3 skin) — cəmi 216. Hər dünyanın hekayəsi buradan oxunur.
- Günlük tapşırıqlar (`CONFIG.DAILY`): gündə 3 tapşırıq, 12 tapşırıq hovuzundan seçilir, hər biri 3 almaz verir. Gün dəyişəndə avtomatik yenilənir.
- Almaz mağazası (`CONFIG.SHOP`): cari dünyanın 3 skini, Vaxt Qumu (gündə 5 ədəd), fraqment və dinamit soyuması. Skin seçiləndə qayanın rəngi dəyişir.
- Hekayə pəncərələri: yeni dünya açılanda, Kitab tabında hər dünya üçün «Hekayə» düyməsi ilə.
- Yaddaş versiyası 3: `prestige.core`, `daily`, `skins`/`skinUse`, mağaza ehtiyatı, boss hissələri (ayaq/qol HP) saxlanılır.
- Yoxlama: `node --check` bütün fayllarda keçir; 45 Node yoxlaması (günlük, mağaza, skin, 6 yeni boss mexanikası, Prestij 2, yaddaş) keçir; brauzerde Kitab tabı 12 dünya / 216 element göstərir, hekayə modalı, skin alışı, günlük mükafat, qravitasiya düyməsi və ayaq qırılması işləyir.

## Mərhələ 4 — tamamlandı

- Tam balans kalibrasiyası: 12 dünya birlikdə 358.6 saat aktiv oyun verir (hədəf 360 saat, tolerantlıq ±10%). Hər dünya hədəfdən ən çox 1.7% kənara çıxır.
- Yeni balans modeli (`CONFIG.BALANCE`):
  - `goldRate` — 1 zərər vahidinə düşən qızıl. Hər dünyanın tempi bu rəqəmlə təyin olunur. Əvvəl qızıl = zərər idi; qaya HP-sini dəyişmək tempi dəyişmirdi, çünki qızıl da eyni nisbətdə artırdı.
  - `bossHpMult` — boss HP-si son qayanın HP-sinə nisbətdə. Boss hər dünyada ~40 saniyəlik döyüşdür və ilk cəhiddə məğlub edilir. Əvvəl boss 60 saniyədə 100 dəfə çox HP tələb edirdi: oyunçu bir dünyada 300–3500 dəfə uğursuz cəhd edirdi.
- Boss döyüşü artıq divar deyil. Oyunçu boss səviyyəsinə çatanda qızıl qazanmağa davam edir, çünki zərər bossa gedir.
- Hadisənin ani qızılı da `goldRate` ilə hesablanır — mükafat digər gəlirlə eyni miqyasda qalır.
- Yaddaş versiyası 4.
- Performans: simulyator 360 saatı Node-da ~19 saniyədə hesablayır; oyun 60 FPS, hissəcik limiti 120, qrafika Aşağı/Orta/Yüksək.
- Yoxlama: `node --check` bütün fayllarda keçir; `SIM.run({dt:2})` nəticəsi:

```
Dünya | Hədəf saat | Simulyator saatı | Sapma %
1 | 10.0 | 9.83 | -1.7%
2 | 15.0 | 15.09 | +0.6%
3 | 20.0 | 19.88 | -0.6%
4 | 25.0 | 24.80 | -0.8%
5 | 30.0 | 29.65 | -1.2%
6 | 30.0 | 29.89 | -0.4%
7 | 30.0 | 29.79 | -0.7%
8 | 35.0 | 34.74 | -0.7%
9 | 35.0 | 35.29 | +0.8%
10 | 40.0 | 40.16 | +0.4%
11 | 45.0 | 44.78 | -0.5%
12 | 45.0 | 44.73 | -0.6%
CƏMİ | 360.0 | 358.63 | -0.4%
```

## Mərhələ 5 — tamamlandı

- İkon: `icons/icon.svg` — kodla yazılmış SVG (qaya, qızıl damarlar, parıltı). Xarici şəkil yoxdur. `tools/make-icons.js` bu ikonu Node-da piksellə çəlib PNG edir; PNG faylları `build/icons/`-a yazılır və repoya salınmır.
- `manifest.json`: ad, qısa ad, tema rəngi `#1b1512`, portret oriyentasiya, `standalone` rejim, SVG ikon (any maskable).
- `sw.js`: bütün oyun fayllarını keşləyir. Səhifə açılışı əvvəl şəbəkədən, sonra keşdən gəlir; qalan fayllar keşdən gəlir. Yeni buraxılışda `CACHE_VERSION` dəyişir.
- `js/pwa.js`: service worker-i qeydiyyatdan keçirir. Android tətbiqində (`window.AndroidApp` varsa) işləmir, çünki fayllar artıq paketin içindədir.
- Android tətbiqi (`android/`): bir `WebView` ekranı. Fayllar `assets/www`-dən `https://app.local/...` ünvanı ilə verilir — `localStorage` və canvas adi brauzerdəki kimi işləyir.
  - Paket: `az.goldminer.idle`, versiya 1.0 (versionCode 1), minSdk 21, targetSdk 34, yalnız portret.
  - Ekran sönmür, tam ekran, geri düyməsi səhifə tarixçəsi ilə işləyir.
- APK qurulması: `tools/build-apk.sh` (Gradle lazım deyil).
  - Lazımdır: JDK 17, Android build-tools 34, platform android-34. Yol `ANDROID_SDK` və `JAVA_HOME` dəyişənləri ilə verilir.
  - Addımlar: ikonlar → resurslar (`aapt2`) → java (`javac`) → `d8` → `zipalign` → `apksigner`.
  - Nəticə: `build/GoldMinerIdle-1.0.apk`.
  - İmza açarı `build/keys/release.jks` faylında yaranır (repoya düşmür, `.gitignore`-dadır). Açarı itirmə: yeni versiyanı köhnənin üstünə quraşdırmaq üçün eyni açar lazımdır.
  - Parol `KEYSTORE_PASS`, ləqəb `KEYSTORE_ALIAS` dəyişənləri ilə verilir.
- Yoxlama: `aapt2 dump badging` paketi, işə salınan fəaliyyəti və 5 sıxlıqda ikonu göstərir; `apksigner verify` imzanı təsdiqləyir; APK-nın içində `classes.dex` və `assets/www` altındakı bütün oyun faylları var. APK 78 KB-dır.

### APK necə qurulur

```
# bir dəfə: JDK və Android alətləri
# https://api.adoptium.net (JDK 17) və https://dl.google.com/android/repository (build-tools 34, platform 34)
export ANDROID_SDK=/tmp/android
bash tools/build-apk.sh
```

Telefona quraşdırmaq üçün `build/GoldMinerIdle-1.0.apk` faylını telefona köçür və aç. «Naməlum mənbələr» icazəsi lazımdır. USB ilə: `adb install -r build/GoldMinerIdle-1.0.apk`.

### GitHub Actions

`.github/workflows/android.yml` hər `main` push-undan sonra APK-nı buludda qurur.

- Yükləmək: repo → Actions → «Android APK» → son iş → Artifacts → `GoldMinerIdle-APK`.
- İş APK-nı `aapt2` ilə açır, imzanı `apksigner` ilə təsdiqləyir və faylı 30 gün saxlayır.
- Android alətləri birbaşa Google-dan yüklənir; `sdkmanager` və lisenziya addımı lazım deyil.
- Emulyatorda açma addımı sınandı və iş axınından çıxarıldı: GitHub runner-də emulyator `offline` qalır (KVM var, cihaz qalxmır). Telefonda test əl ilə edilir.

### Məlum məhdudiyyətlər

- APK real telefonda və ya emulyatorda açılmadı. Bu mühitdə KVM yoxdur; GitHub runner-də emulyator qalxmır. Yoxlama paketin quruluşu və imzası səviyyəsindədir.
- Brauzerde manifest `.json` faylı bəzi önizləmə proxy-lərində 403 qaytarır; fayl `application/json` kimi düzgün verilir, problem proxy-dədir.
- Səs yoxdur: plan xarici səs faylını qadağan edir, kodla səs hələ yazılmayıb.
- Offline qazanc simulyatorda yoxdur, ona görə real oyun 358.6 saatdan bir az tez bitəcək (±10% içində).

## Balans qeydi (Mərhələ 1 — tarix)

Planın başlanğıc düsturu `HP = 300 * U(w) * 1.6^(l-1)` ilə simulyator Dünya 1-i 0.84 saatda, Dünya 2-ni 0.64 saatda bitirdi (hədəf 10 və 15 saat).

Dəyişikliklər (`js/config.js`):

| Parametr | Plan | İndiki | Səbəb |
|---|---|---|---|
| `ROCK.baseHP` | 300 | 3000 | Qaya HP-si çox tez bitirdi |
| `ROCK.hpGrowth` | 1.6 | 2.4 | Səviyyələr arası artım zəif idi |
| `BALANCE.worldHpMult` | yoxdur | `[1, 4, 5.3, ...]` | Dünyaların hədəf saatı fərqlidir |

Simulyator nəticəsi (aktiv oyun, dt = 2 s):

```
Dünya | Hədəf saat | Simulyator saatı | Sapma %
1 | 10.0 | 6.66 | -33.4%
2 | 15.0 | 17.21 | +14.7%
CƏMİ | 25.0 | 23.87 | -4.5%
```

Cəmi hədəfə yaxındır. Dünya 1 sürətli, Dünya 2 yavaşdır.

Mərhələ 4-də məlum oldu ki, bu rəqəmlər 360 saata çatmırdı. Səbəb: qızıl zərərə bərabər idi, ona görə qaya HP-sini böyütmək həm vaxtı, həm qazancı eyni nisbətdə artırırdı. Simulyator bunu boss təkrar cəhdləri ilə «gizlədirdi»: hər dünyada 300–3500 uğursuz boss cəhdi 355 saatın ~95%-ni tuturdu. Mərhələ 4 `BALANCE.goldRate` və `BALANCE.bossHpMult` ilə bunu düzəltdi. Offline qazanc simulyatorda yoxdur, ona görə real oyun bundan bir az sürətli olacaq.

## Fayl quruluşu (Mərhələ 5)

```
index.html
style.css
manifest.json   - PWA manifesti
sw.js           - offline keş
icons/icon.svg  - tətbiq ikonu (kodla çəkilmiş SVG)
js/bignum.js    - BigNumber
js/config.js    - bütün rəqəmlər, adlar, uğurlar, hadisələr
js/economy.js   - düsturlar, prestij bonusu, goldRate, boss HP payı
js/events.js    - təsadüfi hadisələr
js/game.js      - əsas dövr, boss mexanikaları, uğurlar, prestij
js/save.js      - yaddaş
js/ui.js        - ekranlar, canvas, modallar
js/pwa.js       - service worker qeydiyyatı
js/sim.js       - simulyator
android/        - Android layihəsi (manifest, MainActivity, res)
tools/make-icons.js  - ikon generatoru (PNG)
tools/build-apk.sh   - APK qurma skripti
```

## İşə salma

```
node tools/make-icons.js        # ikonlar (lazım olsa)
python3 -m http.server 3001
```

Sonra brauzerde `http://localhost:3001`.

## Yaddaş

- `localStorage` açarı: `goldminer_idle_save`
- Ehtiyat nüsxə: `goldminer_idle_backup` (saatda bir)
- `save.version` = `CONFIG.VERSION`
