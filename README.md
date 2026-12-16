# MangaCopy 漫画源

在 [Venera](https://github.com/venera-app/venera) 中浏览、搜索和阅读[拷贝漫画网页版](https://www.copy4000.com/)的作品。当前版本为 **2.1.0**，已在 Windows 上的 [haukuen/Venera](https://github.com/haukuen/venera) 1.17.2 中实测。

## 添加漫画源

在 Venera 中打开 **漫画源 → 漫画源列表**，把下面的地址粘贴到 **仓库地址** 中。

```text
https://cdn.jsdelivr.net/gh/istayheart/my-venera-newsources@main/index.json
```

1. 点击 **刷新**，找到 **MangaCopy**，点击 **添加**。
2. 返回 **分类 → MangaCopy → 主题**，点开「爱情」或「冒险」查看漫画列表。
3. 也可以在 **发现** 中打开「MangaCopy 最新」或「MangaCopy 排行」。

如果 MangaCopy 右侧已显示对勾，说明已经安装，可以直接检查更新。

### 其他安装方式

- **直接添加**：将下方脚本地址粘贴到 **漫画源 → 添加漫画源** 的 URL 输入框，点击右侧对勾。
- **本地导入**：下载 [mangacopy_web.js](https://raw.githubusercontent.com/istayheart/my-venera-newsources/main/mangacopy_web.js)，在 **漫画源 → 使用配置文件** 中选择该文件。

```text
https://cdn.jsdelivr.net/gh/istayheart/my-venera-newsources@main/mangacopy_web.js
```

## 从 2.0.2 升级

在 haukuen/Venera 1.17.2 中，先按上面的步骤填写仓库地址并刷新，再返回 **漫画源** 页面，点击 **检查更新**，确认更新 MangaCopy。完成后，检查已安装的 MangaCopy 旁边是否显示 **2.1.0**。

**刷新** 只会重新加载仓库列表。旧版 2.0.2 自带的更新地址指向旧脚本，升级时请先用 **检查更新** 获取仓库中的新地址。新版沿用源标识 `mangacopy`，无需先删除旧源。

## 功能入口

| 入口 | 可用功能 |
| --- | --- |
| 发现 → MangaCopy 最新 | 按更新时间浏览，支持翻页 |
| 分类 → MangaCopy → 主题或展会 | 按更新时间或热度排序，可组合筛选地区和连载状态 |
| 分类 → MangaCopy → 排行 | 切换男频、女频的日榜、周榜、月榜和总榜。「发现」中的排行默认展示男频日榜 |
| 搜索 → MangaCopy | 搜索全部内容，或限定标题、作者、汉化组 |
| 漫画详情 | 查看简介、更新日期、状态和章节。点击作者查看其他作品，点击题材进入同类列表 |

## 常见问题

**刷新后还是旧版本怎么办？**

jsDelivr 可能暂时缓存了旧索引。可以把仓库地址换成下面的 GitHub 直连地址，再刷新并检查更新。

```text
https://raw.githubusercontent.com/istayheart/my-venera-newsources/main/index.json
```

**找不到标签页，或者分类打开后空白怎么办？**

- 在「发现」或「分类」的标签栏右侧点击 **添加**，查看对应页面是否已启用。英文界面中的发现页名称为 `Latest` 和 `Ranking`。
- 确认使用的是 **MangaCopy**。它可以与名称为「拷贝漫画」的其他源同时安装。
- 先切回「全部地区」「全部状态」并返回第 1 页。原站部分筛选的总页数可能偏大，最后几页可能没有结果。
- 如果仍然空白，请在浏览器中打开[原站分类页](https://www.copy4000.com/comics)检查访问情况。个别作品在原站没有封面时会显示占位图。

本源使用网页公开提供的内容，不提供账号登录或网站书架同步。遇到问题请在[本仓库反馈](https://github.com/istayheart/my-venera-newsources/issues)，附上 Venera 版本、漫画源版本、复现步骤和错误提示。分享日志前请移除 Cookie、令牌和个人信息。

## 开发与测试

当前脚本为 [mangacopy_web.js](./mangacopy_web.js)，仓库索引为 [index.json](./index.json)。带版本号的旧脚本保留用于历史版本。开发接口见 [Venera Comic Source 文档](https://github.com/venera-app/venera/blob/master/doc/comic_source.md)。

普通用户无需安装开发工具。开发时使用 Node.js 22 或更高版本和 pnpm，在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm test
```

默认只运行离线测试。要额外检查原站列表、搜索、详情和图片请求，可在 PowerShell 中运行以下命令。

```powershell
$previousLive = $env:LIVE
try {
    $env:LIVE = '1'
    pnpm test
} finally {
    $env:LIVE = $previousLive
}
```
