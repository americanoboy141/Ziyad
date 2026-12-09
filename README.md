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

### Qalan (növbəti mərhələlər)

- Mərhələ 2: Dünya 3–6, Prestij 1, ilk 60 uğur, təsadüfi hadisələr
- Mərhələ 3: Dünya 7–12, Prestij 2, bütün boss mexanikaları, kolleksiya kitabı, günlük tapşırıqlar, Almaz mağazası, hekayə pəncərələri (12 dünyanın tam mətni artıq `config.js`-dədir)
- Mərhələ 4: tam balans kalibrasiyası (360 saat), performans, README
- Mərhələ 5: Android APK

## Balans qeydi (Mərhələ 1)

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

Cəmi hədəfə yaxındır. Dünya 1 sürətli, Dünya 2 yavaşdır. Mərhələ 4 hər dünyanı ayrıca tənzimləyəcək. Offline qazanc simulyatorda yoxdur, ona görə real oyun bundan bir az sürətli olacaq.

## İşə salma

```
python3 -m http.server 3001
```

Sonra brauzerde `http://localhost:3001`.

## Yaddaş

- `localStorage` açarı: `goldminer_idle_save`
- Ehtiyat nüsxə: `goldminer_idle_backup` (saatda bir)
- `save.version` = `CONFIG.VERSION`
