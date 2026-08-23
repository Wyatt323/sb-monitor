# Icons

`public/icons/` 保存 SB Monitor 的浏览器 favicon、PWA 图标和 Open Graph 图片。

## 目录

```text
public/icons/
├── favicon.ico
├── og-image.png
├── pwa-icon-512x512.png
├── favicons/
│   ├── favicon-16x16.png
│   ├── favicon-32x32.png
│   └── favicon-48x48.png
└── apple-touch-icon/
    ├── apple-touch-icon-57x57.png
    ├── apple-touch-icon-60x60.png
    ├── apple-touch-icon-72x72.png
    ├── apple-touch-icon-76x76.png
    ├── apple-touch-icon-114x114.png
    ├── apple-touch-icon-120x120.png
    ├── apple-touch-icon-144x144.png
    ├── apple-touch-icon-152x152.png
    ├── apple-touch-icon-180x180.png
    └── apple-touch-icon-192x192.png
```

## 用途

| 文件 | 用途 |
|---|---|
| `favicon.ico` | 浏览器标签页图标 |
| `favicons/*.png` | 浏览器不同尺寸图标 |
| `apple-touch-icon/*.png` | iOS 主屏幕图标 |
| `pwa-icon-512x512.png` | PWA 启动图标 |
| `og-image.png` | 社交分享预览图 |

修改图标后运行：

```bash
bun run build
```

不要把临时下载图片、源文件或本地截图提交到该目录。