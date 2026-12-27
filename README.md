# MathQuest 官網

MathQuest（給 6 到 8 歲孩子的加減乘除冒險）的主頁、隱私權政策和支援頁。中文在根目錄，英文在 `en/`。

- 網址：https://ntuetom.github.io/MathQuest/
- GitHub Pages 直接從 `main` 的根目錄發佈，合併進 `main` 就會公開。
- 沒有建置步驟，也不連其他網站：沒有追蹤工具、cookie 或外部字型。
- 1.0.0 的隱私權政策和支援頁在另一個 repo：[MathQuatro](https://github.com/ntuetom/MathQuatro)，不要改掉。

## 在自己的電腦上看

```bash
python3 -m http.server 8000
```

然後打開 http://localhost:8000/ 。

## 2.0.0 上架那天要改的地方

中文和英文都要改：

1. `index.html`、`en/index.html`：兩個「2.0 即將在 App Store 推出」標籤（開頭一個、頁尾一個）換成 App Store 徽章，連到 `https://apps.apple.com/app/id6761652880`。徽章用 Apple 的原始檔，不改顏色、不加動畫。
2. 同樣兩個檔案的 `<head>` 加上 `<meta name="apple-itunes-app" content="app-id=6761652880">`，iPhone 的 Safari 會在最上面顯示下載橫幅。
3. 同樣兩個檔案的 `description` 和 `og:description`：拿掉「即將推出」。
4. `support.html`、`en/support.html` 的「我的 app 裡還有廣告」：拿掉「上架以後」。

上架前不要先換：App Store 上的連結在那之前打開的是 1.0.0，那一版有廣告。

## 圓體字型

`assets/font/` 裡的粉圓只留下標題用到的字。標題、表頭、按鈕上的算式或圖裡的字有增加時，要從原始字型重新切一次，不然新的字會變成系統字型。原始字型是 [justfont 的粉圓](https://github.com/justfont/Huninn)，授權在 `assets/font/OFL.txt`。
