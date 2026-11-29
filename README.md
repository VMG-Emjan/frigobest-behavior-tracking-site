# FrigoBest - Buzdolabı Satış Sitesi + Davranış Takip Sistemi

## Dosyalar

| Dosya | Açıklama |
|-------|----------|
| `index.html` | Ana site |
| `style.css` | Tasarım |
| `tracker.js` | Davranış takip scripti |
| `app.js` | Site UI (filtreler, sepet) |
| `dashboard.html` | Gerçek zamanlı analitik paneli |

## Nasıl Çalıştırılır

1. `index.html` dosyasını tarayıcıda aç (çift tıkla veya Live Server kullan)
2. Sitede gezin, ürünlere tıkla, reklamlara bak
3. Sol alttaki 📊 butonuna tıkla → Dashboard açılır
4. Dashboard'dan JSON indir → `Agent Dosyaları/agents/site-analitik-agent/data/imports/` klasörüne at

## Tracker Neler Toplar

| Veri | localStorage Key | Açıklama |
|------|-----------------|----------|
| Tıklamalar | `fgb_clicks` | Her tıklama: element, koordinat, zaman |
| Reklam | `fgb_ads` | Görüntüleme + tıklama + banner tıklama |
| Bölüm süreleri | `fgb_section_totals` | Her bölümde toplam ms |
| Sekme görünürlük | `fgb_visibility` | Sekme gizlendi/göründü + away süresi |
| Scroll | `fgb_scroll` | Max ve ortalama scroll derinliği |
| Navigasyon | `fgb_nav` | Nav link tıklamaları |
| Performans | `fgb_perf` | Sayfa yükleme süresi |
| Oturum | `fgb_session` | Session ID, user agent, ekran boyutu |

## Tarayıcı Konsolundan Kullanım

```javascript
// Tüm veriyi al
FGBTracker.getAll()

// JSON dosyası indir
FGBTracker.exportJSON()

// Sadece reklam verisini gör
FGBTracker.getAds()

// Tüm veriyi sıfırla
FGBTracker.clearAll()
```

## Agent Döngüsü

```
site-analitik-agent agentinin HEARTBEAT.md dosyasını oku ve bu döngüyü çalıştır.
```
